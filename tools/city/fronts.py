# Fronts seen in photos: puts the wall colour and the kind of front from fronts.json into the map tiles.
# Run: python3 tools/city/fronts.py          (--check only says what would change)
# Only two bytes per building are changed, so the tiles keep their length and everything else in them.
# pack3.py makes the tiles from the beginning; run this after it. Running it twice changes nothing more.
import base64,json,re,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];DATA=ROOT/'data';LIST=Path(__file__).with_name('fronts.json')
STYLE={'plain':0,'wood':1,'plaster':2,'office':3,'hall':4,'church':5,'shops':6} # the numbers in gfx.js
DECOR={None:0,'none':1,'simple':2,'rich':3} # how much there is of mouldings, in the upper half of the same byte. Only for plaster and shops; without it the front looks as it always has
code=lambda f:STYLE[f['style']]|DECOR[f.get('decor')]*(f['style'] in('plaster','shops'))<<4

class Reader: # the same as in common.js
    def __init__(s,b):s.b=b;s.i=s.x=s.y=0
    def u(s):
        v=k=0
        while True:
            c=s.b[s.i];s.i+=1;v|=(c&127)<<k;k+=7
            if c<128:return v
    def z(s):v=s.u();return -(v+1)//2 if v&1 else v//2
    def c(s):v=s.b[s.i];s.i+=1;return v
    def p(s):s.x+=s.z();s.y+=s.z()

def buildings(b,ox,oy):
    # every building in a tile: where its style byte is (the wall colour comes two bytes later), and its outline in metres
    r=Reader(b);L=[]
    def ring():
        o=[]
        for _ in range(r.u()):r.p();o.append((r.x/10+ox,r.y/10+oy))
        return o
    for _ in range(r.u()):
        if r.c()==9:r.u()
        for _ in range(r.u()):ring()
    r.x=r.y=0
    for _ in range(r.u()):
        at=r.i;st,roof,wall,rc=r.c(),r.c(),r.c(),r.c();e,m,rh=r.u()/10,r.u()/10,r.u()/10;R=[ring() for _ in range(r.u())]
        if roof==5:
            r.c()
            if r.c():[r.u() for _ in range(6)]
            else:
                for _ in range(r.u()):r.u();r.u();r.u()
                for _ in range(r.u()):
                    r.u()
                    for _ in range(r.u()):
                        for _ in range(r.u()):r.p()
                for _ in range(r.u()):r.p();r.p();r.u();r.u()
            for _ in range(r.u()):r.p();[r.u() for _ in range(4)]
        elif roof==1:
            for _ in range(r.u()):r.p();r.u()
            for _ in range(sum(map(len,R))):
                for _ in range(r.u()>>1):r.u()
        elif roof==2:r.c()
        L.append(dict(at=at,style=st&15,decor=st>>4,roof=roof,wall=wall,rc=rc,h=e+rh,low=m,r=R[0]))
    return L

def inside(r,x,y):
    k=False
    for (ax,ay),(bx,by) in zip(r,r[1:]+r[:1]):
        if (ay>y)!=(by>y) and x<(bx-ax)*(y-ay)/(by-ay)+ax:k=not k
    return k
rgb=lambda h:[int(h[i:i+2],16) for i in(1,3,5)]
def lab(h):
    c=[v/255 for v in rgb(h)];c=[v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4 for v in c]
    x,y,z=((.4124*c[0]+.3576*c[1]+.1805*c[2])/.9505,.2126*c[0]+.7152*c[1]+.0722*c[2],(.0193*c[0]+.1192*c[1]+.9505*c[2])/1.089);f=lambda t:t**(1/3) if t>.008856 else 7.787*t+16/116
    return 116*f(y)-16,500*(f(x)-f(y)),200*(f(y)-f(z))
far=lambda a,b:sum((p-q)**2 for p,q in zip(lab(a),lab(b)))**.5 # how different two colours look; 2 is hard to see, 10 is plain
NEAR=5 # a colour further than this from all in the palette gets a place of its own, as long as there are free ones

def main():
    dry='--check' in sys.argv;meta=json.loads((DATA/'meta.json').read_text('utf8'));X,Y,NX,NY,TS=meta['grid'];pal=[c.lower() for c in meta['pal']]
    bad=[];new=[];n=worst=0;FL=json.loads(LIST.read_text('utf8'))
    if any(min(far(c,f['wall']) for c in pal)>NEAR for f in FL):
        # the free places are grey ones that no building uses, neither for walls nor for the roof
        used=set()
        for F in DATA.glob('b*_*.json'):
            for k,t in json.loads(F.read_text('utf8')):
                for q in buildings(base64.b64decode(t),0,0):used|={q['wall'],q['rc']}
        free=[i for i,c in enumerate(pal) if c=='#808080' and i not in used]
        for f in sorted(FL,key=lambda f:-min(far(c,f['wall']) for c in pal)):
            if free and min(far(c,f['wall']) for c in pal)>NEAR:i=free.pop(0);pal[i]=f['wall'];new.append((i,f['wall']))
        print('new colours',new,'| free places left',len(free))
        if new:
            M=DATA/'meta.json';t=M.read_bytes().decode('utf8');a=t.index('[',t.index('"pal"'));b=t.index(']',a);L=json.loads(t[a:b+1])
            for i,c in new:L[i]=c
            meta_=(t[:a]+json.dumps(L,separators=(',',':') if '","' in t[a:b] else (', ',': '))+t[b+1:]).encode('utf8')
    files={};tiles={}
    def tile(i,j):
        # the bytes of a tile, its buildings, and the text it was read from
        if (i,j) not in tiles:
            F=DATA/f'b{i//3}_{j//3}.json'
            if F not in files:files[F]=F.read_bytes().decode('utf8')
            t=dict(json.loads(files[F]))[f'{i}_{j}'];d=bytearray(base64.b64decode(t));tiles[i,j]=(d,buildings(d,X+i*TS,Y+j*TS),t,F)
        return tiles[i,j]
    for f in FL:
        i,j=int((f['at'][0]-X)//TS),int((f['at'][1]-Y)//TS);k=min(range(len(pal)),key=lambda k:far(pal[k],f['wall']));worst=max(worst,far(pal[k],f['wall']));s=code(f);hit=0
        # a building that reaches over an edge is kept in one tile only, so the ones around are searched too. Parts high above the street are left alone
        for a in range(max(0,i-1),min(NX,i+2)):
            for b in range(max(0,j-1),min(NY,j+2)):
                d,B,_,_=tile(a,b)
                for q in B:
                    if q['low']<2.5 and inside(q['r'],*f['at']):
                        hit=1
                        if (d[q['at']],d[q['at']+2])!=(s,k):n+=1;d[q['at']]=s;d[q['at']+2]=k
        if not hit:bad.append(f['name'])
    if bad:sys.exit('nothing written, no building at: '+', '.join(bad))
    for d,_,t,F in tiles.values():files[F]=files[F].replace(t,base64.b64encode(d).decode())
    if not dry:
        for F,t in files.items():
            if t.encode('utf8')!=F.read_bytes():F.write_bytes(t.encode('utf8'))
        if new:M.write_bytes(meta_)
    print('buildings changed' if not dry else 'buildings to change',n,'| furthest from the palette',round(worst,1))
if __name__=='__main__':main()
