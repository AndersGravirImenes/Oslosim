# Bridges where the height model still had the old bank lying under them, so that the lower road climbed over the upper one.
# The ground is dug out along the lower road, and whatever crosses it stays at its height, now as a bridge.
# python3 dig.py <game dir to read> <game dir to write>      changes data/h*.webp, roads.json, transit.json and b*.json (footbridges, platforms, roofs)
# It may be run on data where the bridges are already made: then nothing more happens to them.
import json,base64,sys,subprocess,os,numpy as np
from PIL import Image
from shapely.geometry import LineString,Polygon,Point
from shapely.ops import unary_union
from shapely import contains_xy
sys.path.insert(0,str(__import__('pathlib').Path(__file__).resolve().parents[1]));from base import TMP
S,O=[os.path.abspath(p)+'/data/' for p in sys.argv[1:3]];M=json.load(open(S+'meta.json'));X0,Y0,NX,NY,T=M['grid'];SP=T/512
class Rd:
    def __init__(s,b):s.b=b;s.i=s.x=s.y=0
    def u(s):
        v=0;k=1
        while True:
            c=s.b[s.i];s.i+=1;v+=(c&127)*k;k*=128
            if c<128:return v
    def z(s):v=s.u();return -(v+1)//2 if v&1 else v//2
    def c(s):s.i+=1;return s.b[s.i-1]
    def p(s):s.x+=s.z();s.y+=s.z();return s.x,s.y
class Wr:
    def __init__(s,x=0,y=0):s.b=bytearray();s.x=x;s.y=y
    def u(s,v):
        v=int(v);assert v>=0
        while v>127:s.b.append(v&127|128);v>>=7
        s.b.append(v)
    def z(s,v):s.u(v*2 if v>=0 else -v*2-1)
    def c(s,v):s.b.append(int(v))
    def p(s,x,y):s.z(x-s.x);s.z(y-s.y);s.x,s.y=x,y
def read(t):
    r=Rd(base64.b64decode(json.loads(t)[0]));N=[]
    for _ in range(r.u()):N.append((*r.p(),r.c()))
    ne=r.u();r.x=r.y=0;E=[]
    for i in range(ne):
        e=dict(i=i,a=r.u(),b=r.u(),k=r.c(),w=r.u(),s=r.u(),l=r.c(),n=r.u(),v=r.c(),f=r.u());n=r.u();e['p']=[list(r.p()) for _ in range(n)];e['up']=r.c();e['z']=[r.u() for _ in range(n)] if e['up'] else [0]*n;e['cr']=[r.u() for _ in range(r.u())];E.append(e)
    assert r.i==len(r.b);return N,E
def write(N,E):
    w=Wr();w.u(len(N))
    for x,y,c in N:w.p(x,y);w.c(c)
    w.u(len(E));w.x=w.y=0
    for e in E:
        w.u(e['a']);w.u(e['b']);w.c(e['k']);w.u(e['w']);w.u(e['s']);w.c(e['l']);w.u(e['n']);w.c(e['v']);w.u(e['f']);w.u(len(e['p']))
        for x,y in e['p']:w.p(x,y)
        w.c(e['up'])
        if e['up']:
            for z in e['z']:w.u(z)
        w.u(len(e['cr']))
        for c in e['cr']:w.u(c)
    return json.dumps([base64.b64encode(bytes(w.b)).decode()])
txt=open(S+'roads.json').read();N,E=read(txt);assert json.loads(write(N,E))==json.loads(txt)
# ---- heights
IM={}
def pic(I,J):
    if (I,J) not in IM:IM[I,J]=np.array(Image.open(S+f'h{I}_{J}.webp').convert('RGB'))
    return IM[I,J]
def node(i,j,new=False):
    I,J=min(i//1536,(NX-1)//3),min(j//1536,(NY-1)//3);a=(NEW if new and (I,J) in NEW else {}).get((I,J)) if new else None;a=pic(I,J) if a is None else a;v=a[j-J*1536,i-I*1536];return (int(v[0])*256+int(v[1]))/25-20
NEW={}
def G(x,y,new=False):
    a=(x-X0)/SP;b=(y-Y0)/SP;i=int(a);j=int(b);u=a-i;v=b-j;f=lambda p,q:node(p,q,new)
    return (f(i,j)*(1-u)+f(i+1,j)*u)*(1-v)+(f(i,j+1)*(1-u)+f(i+1,j+1)*u)*v
pts=lambda i:[(x/10,y/10) for x,y in E[i]['p']]
def chain(*ids):
    P=[]
    for i in ids:
        q=pts(i)
        if P and np.hypot(P[-1][0]-q[0][0],P[-1][1]-q[0][1])>.2:q=q[::-1]
        P+=q if not P else q[1:]
    return LineString(P)
def rect(c,d,u0,u1,v0,v1):
    d=np.array(d)/np.hypot(*d);n=np.array([d[1],-d[0]]);c=np.array(c);return Polygon([tuple(c+n*u+d*v) for u,v in((u0,v0),(u1,v0),(u1,v1),(u0,v1))])
# each place: the lower roads (middle line, how far out to each side, from and to in metres, height there), and heights of a deck that were measured wrong
A,B=chain(14304),chain(14305);C=chain(9603,9604,9605,9606)
PLACES=[
  dict(n='Drammensveien under the railway at Skøyen',low={6799,12061,38990,7190,19639,44400,7358,38776,38777,19636},area=[rect((-3954.5,1366),(-.49,-.87),-28.3,28.3,-36,34)],z=lambda x,y:2.6,
       deck={62846:7.75,68554:7.65,43539:7.65},      # the air scan hit a mast or a train here: the track is not higher than this
       plat=[((-3954.5,1366),(-.49,-.87),-31,-8.05,31,-7.3,10.9),((-3954.5,1366),(-.49,-.87),-31,11.1,31,11.8,10.4)]), # the platforms lie on the bridge too
  dict(n='Ring 3 under Holmenveien and Risbakken',low={14304,14305},area=[(A,5.5,46,116,86.45,86.5),(B,5.5,14,98,87.0,86.85)],raise_={(22760,1):49}),    # level with Risbakken where they meet: that point is so many tenths over the road below
  dict(n='Gjerdrums vei under Ring 3',low={9603,9604,9605,9606},area=[(C,7.4,34,83,115.85,115.65)])]
def cut(l,a,b):
    from shapely.ops import substring
    return substring(l,a,b)
for P in PLACES:
    R=[q if isinstance(q,Polygon) else cut(q[0],q[2],q[3]).buffer(q[1],cap_style=2,join_style=2) for q in P['area']];reg=unary_union(R);P['reg']=reg;L=[q for q in P['area'] if not isinstance(q,Polygon)]
    def aim(x,y):
        if not L:return P['z'](x,y)
        w=t=0
        for l,_,a,b,za,zb in L:
            q=Point(x,y);d=l.distance(q)+.3;s=l.project(q);k=1/d**3;w+=k;t+=k*(za+(zb-za)*min(1,max(0,(s-a)/(b-a))))
        return t/w
    x0,y0,x1,y1=reg.bounds;n=0;deep=0
    for j in range(int((y0-Y0)/SP)-3,int((y1-Y0)/SP)+5):
        for i in range(int((x0-X0)/SP)-3,int((x1-X0)/SP)+5):
            x,y=X0+i*SP,Y0+j*SP;h=node(i,j);t=h
            if reg.contains(Point(x,y)):t=min(h,aim(x,y))
            fine=reg.distance(Point(x,y))<5
            for I in range((NX+2)//3):
                for J in range((NY+2)//3):
                    c,r=i-I*1536,j-J*1536
                    if 0<=c<=1536 and 0<=r<=1536 and os.path.exists(S+f'h{I}_{J}.webp') and r<pic(I,J).shape[0] and c<pic(I,J).shape[1]:
                        if (I,J) not in NEW:NEW[I,J]=pic(I,J).copy()
                        if t<h-.02:v=int(round((t+20)*25));NEW[I,J][r,c,0]=v>>8;NEW[I,J][r,c,1]=v&255
                        if fine:NEW[I,J][r,c,2]=255
            if t<h-.02:n+=1;deep=max(deep,h-t)
    print(P['n'],': ground lowered at',n,'nodes, at most',round(deep,1),'m')
# ---- a line that crosses the pit keeps its height. Points are added at the rim and inside. P: [[x,y]] in tenths, z: over the ground in tenths
def carry(P,z,reg,deck=None):
    out=[];key=[];rim=reg.buffer(2.6);n=len(P);A=lambda i:min(G(P[i][0]/10,P[i][1]/10)+z[i]/10,deck or 1e9)
    for i in range(n):
        x,y=P[i];ins=rim.contains(Point(x/10,y/10));out.append([x,y,A(i) if ins or deck and z[i] else None,z[i]]);key.append(i)
        if i==n-1:break
        X,Y=P[i+1];l=np.hypot(X-x,Y-y)/10;seg=LineString([(x/10,y/10),(X/10,Y/10)])
        if not seg.intersects(rim):continue
        q=seg.intersection(rim);a,b=[seg.project(Point(c)) for c in(q.coords[0],q.coords[-1])];S_=[a]+[a+(b-a)*k/max(1,round((b-a)/7)) for k in range(1,max(1,round((b-a)/7)))]+[b]
        for s in S_:
            if s<.6 or s>l-.6:continue
            t=s/l;out.append([round(x+(X-x)*t),round(y+(Y-y)*t),A(i)*(1-t)+A(i+1)*t,None]);key.append(None)
    R=[]
    for x,y,a,zo in out:
        if a is None:R.append((x,y,zo));continue
        g=G(x/10,y/10,True);R.append((x,y,max(1,round((a-g)*10))))
    return R,key
P0={e['i']:pts(e['i']) for e in E};pts0=P0.get;up=0
for P in PLACES:
    reg=P['reg']
    for e in E:
        if e['f']&4 or e['i'] in P['low'] or len(e['p'])<2:continue
        l=LineString(pts(e['i']))
        if not l.intersects(reg.buffer(2.6)) and e['i'] not in P.get('deck',{}):continue
        R,key=carry(e['p'],e['z'],reg,P.get('deck',{}).get(e['i']))
        if max(c for *_,c in R)<8 and e['i'] not in P.get('deck',{}):continue     # lies beside the pit, on ground that did not change
        e['cr']=[key.index(c) for c in e['cr']];e['p']=[[a,b] for a,b,_ in R];e['z']=[c for *_,c in R];e['up']=1;up+=1
        for (i,k),dz in P.get('raise_',{}).items():
            if i==e['i']:e['z'][k]=dz
        if l.intersection(reg).length>2:e['f']|=2
        print('  bridge',e['i'],'k',e['k'],M['names'][e['n']],'z',[c/10 for c in e['z']])
open(O+'roads.json','w').write(write(N,E))
# ---- trams, trains and buses that cross on the upper level
t=json.load(open(S+'transit.json'));nl=0
for l in t['lines']:
    p=np.cumsum(np.array(l['p']).reshape(-1,2),axis=0).tolist();z=l.get('z') or [0]*len(p);u=l.get('u') or '';done=False
    for P in PLACES:
        L_=LineString([(a/10,b/10) for a,b in p])
        if not L_.intersects(P['reg']):continue
        q=L_.intersection(P['reg']);q=max(getattr(q,'geoms',[q]),key=lambda g:g.length)
        if q.length<4:continue
        d=np.array(q.coords[-1])-np.array(q.coords[0]);d/=np.hypot(*d);c=q.interpolate(.5,normalized=True);best=None
        for e in E:
            if e['f']&4:continue
            g=LineString(pts(e['i']));w=g.distance(c)
            if w>12 or (e['k']>10)!=(l['m'] in 'rTt'):continue
            s=g.project(c);a,b=g.interpolate(max(0,s-1)),g.interpolate(min(g.length,s+1));v=np.array([b.x-a.x,b.y-a.y]);v/=np.hypot(*v)+1e-9;w+=9*(1-abs(v@d))
            if best is None or w<best[0]:best=(w,e['i'])
        if best is None or best[1] in P['low']:print('  under:',l['m'],l['r'],l['to'],best);continue
        # where the air scan was wrong, take the height from the track itself
        D_=[(LineString(pts0(i)),h) for i,h in P.get('deck',{}).items()] if l['m']=='r' else []
        for i,(x,y) in enumerate(p):
            for g,h in D_:
                if z[i] and g.distance(Point(x/10,y/10))<1.5:z[i]=max(0,min(z[i],round((h-G(x/10,y/10))*10)))
        R,key=carry(p,z,P['reg'])
        if max(c for x,y,c in R if P['reg'].contains(Point(x/10,y/10)))<8:continue
        if u:u=''.join(u[k] if k is not None else '0' for k in key)
        p=[[a,b] for a,b,_ in R];z=[c for *_,c in R];done=True;nl+=1;print('  over:',l['m'],l['r'],l['to'],'by',best[1],[c/10 for x,y,c in R if P['reg'].buffer(6).contains(Point(x/10,y/10))])
    if done:
        q=np.array(p);l['p']=np.r_[q[:1],np.diff(q,axis=0)].astype(int).ravel().tolist();l['z']=[int(v) for v in z]
        if u:l['u']=u
old=open(S+'transit.json').read();open(O+'transit.json','w').write(json.dumps(t,ensure_ascii=False,separators=(',',':') if '", "' not in old[:4000] and ', ' not in old[:300] else (', ',': ')))
# ---- footbridges, platforms on the bridge, and buildings and roofs over the pit
sq=sorted({f"{int((x-X0)//T)}_{int((y-Y0)//T)}" for P in PLACES for x,y in P['reg'].buffer(45).envelope.exterior.coords});here=os.path.dirname(os.path.abspath(__file__));ft=str(TMP/'feet.json');subprocess.run(['node',os.path.join(here,'feet.js'),S+'..',ft,*sq],check=True);F=json.load(open(ft))
DONE=set();num=lambda v:(lambda w:(w.u(v),bytes(w.b))[1])(Wr())
for k,rec in F.items():
    i,j=map(int,k.split('_'));f=f'b{i//3}_{j//3}.json';raw=open(O+f if (O+f) in DONE else S+f).read();tl=json.loads(raw);n=[a for a,_ in tl].index(k);b=bytearray(base64.b64decode(tl[n][1]));ox,oy=X0+i*T,Y0+j*T;ch=[]   # changes: from, to, new bytes
    for r in rec['paths']:
        P=[r['p'][q:q+3] for q in range(0,len(r['p']),3)]
        if not r['fl']&2 or not any(LineString([p[:2] for p in P]).intersects(q['reg']) for q in PLACES):continue
        w=Wr(r['x0'],r['y0']);w.c(r['ty']);w.u(round(r['w']*10));w.c(r['fl']);w.u(len(P));zz=[]
        for x,y,z in P:
            w.p(round((x-ox)*10),round((y-oy)*10));v=max(0,round((G(x,y)+z-G(x,y,True))*10));w.u(v);zz.append(v/10)
        ch.append((r['i0'],r['i1'],bytes(w.b)));print('  footbridge in',k,zz)
    add=[]
    for q in PLACES if not any(r['fl']&4 for r in rec['paths']) else []:  # not twice
        for c,d,u0,v0,u1,v1,wd in q.get('plat',[]):
            d=np.array(d)/np.hypot(*d);m=np.array([d[1],-d[0]]);A=np.array(c)+m*u0+d*v0;B_=np.array(c)+m*u1+d*v1
            if not(ox<=(A+B_)[0]/2<ox+T and oy<=(A+B_)[1]/2<oy+T):continue
            R,_=carry([[round(a*10) for a in A],[round(a*10) for a in B_]],[1,1],q['reg']);h=np.median([G(x/10,y/10) for x,y,_ in R])+.1
            add.append((wd,[(x,y,max(1,round((h-G(x/10,y/10,True))*10))) for x,y,_ in R]));print('  platform in',k,'height',round(h,2),[z/10 for *_,z in add[-1][1]])
    if add:
        e=rec['end'];w=Wr(e['x'],e['y'])
        for wd,R in add:
            w.c(0);w.u(round(wd*10));w.c(7);w.u(len(R))
            for x,y,z in R:w.p(round(x-ox*10),round(y-oy*10));w.u(z)
        ch+=[(e['n0'],e['n1'],num(len(rec['paths'])+len(add))),(e['i'],e['i'],bytes(w.b))]
    for r in rec['houses']:
        q=[r['p'][a:a+2] for a in range(0,len(r['p']),2)];o=[G(*p) for p in q];m=[G(*p,True) for p in q];a=sum(o)/len(o);c=sum(m)/len(m)
        if a-c<.05:continue
        if r['roof']==5:                        # its roof has true heights: only the underside must stay at the deck
            t=max(3,round((a+r['mh']-c)*10));assert t>=25;ch.append((r['m0'],r['m1'],num(t)));print('  building in',k,'now starts',t/10,'over the mean ground')
        else:t=round((r['e']+a-c)*10);ch.append((r['e0'],r['m0'],num(t)));print('  roof in',k,'from',r['e'],'to',t/10)
    if ch:
        for i0,i1,v in sorted(ch,reverse=True):b[i0:i1]=v
        tl[n][1]=base64.b64encode(bytes(b)).decode();open(O+f,'w').write('[\n'+',\n'.join(json.dumps(q) for q in tl)+'\n]' if raw.startswith('[\n') else json.dumps(tl));DONE.add(O+f)
for (I,J),a in NEW.items():Image.fromarray(a).save(O+f'h{I}_{J}.webp',lossless=True,quality=80,method=5,exact=True);print(f'h{I}_{J}',os.path.getsize(O+f'h{I}_{J}.webp'))
