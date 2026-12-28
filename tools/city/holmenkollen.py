# Puts the ski jump from the game in kollen/ into the city: the same model, without the rails and small things nobody sees from above.
# Reads kollen/assets/arena.*, writes data/holmenkollen.json (two landmarks like those in extra.json, one for each map square the hill lies in).
# The place was found by laying the ground of the model over Kartverket's ground in the city: half of it fits within 4 cm.
import json,zlib,base64,os,sys,numpy as np
from collections import defaultdict
from shapely.geometry import Polygon,LineString;from shapely.ops import unary_union,linemerge
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
sys.path.insert(0,'/home/claude/city');from base import ground # heights of the city, see tools/city/base.py
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
OX,OY,A,LV=-4684.709,6071.768,-.5307075,373.598;C,S=np.cos(A),np.sin(A) # the edge of the take-off, the way down, metres above the sea
W=lambda u,v:(OX+C*u-S*v,OY+S*u+C*v)
SPLIT=6000;U2=170 # the border between the two squares, and where the lower part has its origin
# mesh: colour, material (as in extra.js), least length and girth of a loose piece that is kept
KEEP=dict(concrete=('#a9a9a4','stone',1.5,.5),skin=('#a4aaad','metal',0,0),steel=('#aab0b3','plain',1.5,.35),dark=('#5a6064','plain',0,0),glass=('#1b242a','glass',0,0),board=('#d9dcdc','plain',0,0),track=('#e9eef2','plain',0,0),lamp=('#cdd3d6','plain',0,0))
meta=json.load(open(R+'kollen/assets/arena.json'));d=np.frombuffer(zlib.decompress(base64.b64decode(''.join(json.load(open(R+'kollen/assets/arena.data.json'))))),np.uint8).astype(np.int32)
def mesh(q):
    n,o,k=q['nv'],q['off'],q['ni'];at=lambda j:d[o+j*n:o+j*n+n];s16=lambda j:((at(j)|at(j+1)<<8)+32768)%65536-32768;s8=lambda j:(at(j)+128)%256-128
    p=np.stack([s16(c*2)*meta['scale']+(q.get('c') or meta['center'])[c] for c in range(3)],1);N=np.stack([s8(8+c)/127 for c in range(3)],1);b=o+n*16
    z=sum(d[b+j*k:b+j*k+k].astype(np.int64)<<(8*j) for j in range(4));t=np.cumsum((z>>1)^-(z&1)).reshape(-1,3)
    return p[:,[0,2,1]]*[1,-1,1],N[:,[0,2,1]]*[1,-1,1],t # u down the hill, v to the left, z up
def big(p,t,len_,girth):
    u,i=np.unique(np.round(p,2),axis=0,return_inverse=True);e=i.ravel()[t];k,l=connected_components(coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,2]])),(len(u),len(u))));tl=l[e[:,0]]
    a=np.linalg.norm(np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]),axis=1)/2;lo=np.full((k,3),1e9);hi=-lo;np.minimum.at(lo,l,u);np.maximum.at(hi,l,u);L=np.linalg.norm(hi-lo,axis=1)
    return t[((L>=len_)&(np.bincount(tl,a,minlength=k)/np.maximum(L,.1)>=girth))[tl]]
def pack(L):
    o=bytearray()
    for v in L:
        while v>127:o.append(v&127|128);v>>=7
        o.append(v)
    return base64.b64encode(bytes(o)).decode()
zz=lambda v:v*2 if v>=0 else -v*2-1
def code(p,N,t,u0): # corners in steps of 2 cm and 1/7 of a normal, each written as the change from the one before
    k=np.hstack([np.round((p-[u0,0,0])*50),np.round(N*7)]).astype(int);k,i=np.unique(k[t.ravel()],axis=0,return_inverse=True);i=i.ravel()
    order=[];seen={}
    for j in i:
        if j not in seen:seen[j]=len(order);order.append(j)
    k=k[order];t=np.array([seen[j] for j in i]);T=t.reshape(-1,3);T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];o=[len(k),len(T)];prev=np.zeros(6,int)
    for q in k:o+=[zz(int(a)) for a in q-prev];prev=q
    b=0
    for j in T.ravel():o.append(zz(int(j)-b));b=int(j)
    return pack(o),len(k),len(T)
parts=[[],[]];foot=[];walls=[];n=[0,0]
for q in meta['meshes']:
    if q['name'] not in KEEP:continue
    c,m,ln,g=KEEP[q['name']];p,N,t=mesh(q)
    if q['name']=='concrete':p[(p[:,0]>45)&(p[:,0]<135)&(np.abs(p[:,1])<48),2]+=.35 # the ground in the city is smoother than the steps, and would come up through them
    t=big(p,t,ln,g);w=p[t];mid=w.mean(1);Y=W(mid[:,0],mid[:,1])[1]
    for s in(0,1):
        k=t[(Y>=SPLIT) if s==0 else (Y<SPLIT)]
        if len(k):x,a,b=code(p,N,k,U2*s);parts[s].append({'t':'mesh','c':c,'m':m,'d':x});n[0]+=a;n[1]+=b
    if q['name'] in('concrete','skin','glass','board','track','dark'):foot+=[g.buffer(.05) for g in(Polygon(a[:,:2]) for a in w) if g.area>.02]
    # what a walker bumps into: the walls cut 1.2 m above the ground
    if q['name'] in('concrete','skin','glass'):
        x,y=W(mid[:,0],mid[:,1]);h=w[:,:,2]+LV-ground(x,y)[:,None]-1.2;e=np.cross(w[:,1]-w[:,0],w[:,2]-w[:,0]);steep=np.abs(e[:,2])<.7*np.linalg.norm(e,axis=1)
        for a,b in zip(w[steep&(h.min(1)<0)&(h.max(1)>0)],h[steep&(h.min(1)<0)&(h.max(1)>0)]):
            r=[a[i]+(a[j]-a[i])*b[i]/(b[i]-b[j]) for i,j in((0,1),(1,2),(2,0)) if (b[i]<0)!=(b[j]<0)]
            if len(r)==2 and np.hypot(*(r[1]-r[0])[:2])>.02:walls.append(LineString([r[0][:2],r[1][:2]]))
F=unary_union(foot).buffer(1.5).buffer(-1.5);G=[g for g in getattr(F,'geoms',[F]) if g.area>5]
B=unary_union([w.buffer(.15,cap_style=2) for w in walls]).buffer(.35).buffer(-.35);solid=[]
for g in getattr(B,'geoms',[B]):
    if g.length<3:continue
    for r in[g.exterior,*g.interiors]:
        r=list(r.simplify(.25).coords)
        if Polygon(r).area>.4 or len(r)>5:solid.append([[round(a,1),round(b,1)] for a,b in r])
# the building under the take-off is closed all round
p,N,t=mesh(next(q for q in meta['meshes'] if q['name']=='concrete'));w=p[t];w=w[w[:,:,0].max(1)<.5];g=unary_union([a.buffer(.05) for a in(Polygon(b[:,:2]) for b in w) if a.area>.02]).buffer(1).buffer(-1)
g=max(getattr(g,'geoms',[g]),key=lambda a:a.area);solid.append([[round(a,1),round(b,1)] for a,b in g.exterior.simplify(.3).coords]);print('house under the take-off',g.bounds,round(g.area))
def cut(L,s): # lines and roofs of one square, about its own origin
    return [[[round(u-U2*s,1),v] for u,v in l] for l in L]
def side(l):return int(W(*np.mean(l,0))[1]<SPLIT)
for s in(0,1):
    parts[s].append({'t':'walls','paths':cut([l for l in solid if side(l)==s],s)})
    box=Polygon([(-300,-300),(-300,300),(400,300),(400,-300)]);line=[(u,(SPLIT-OY-S*u)/C) for u in(-300,400)];half=Polygon([*line,(400,300),(-300,300)] if s==0 else [*line,(400,-300),(-300,-300)])
    under=[g for f in G for g in getattr(f.intersection(half),'geoms',[f.intersection(half)]) if g.geom_type=='Polygon' and g.area>5]
    parts[s].append({'t':'under','rings':cut([[[round(a,1),round(b,1)] for a,b in r.simplify(.4).coords] for g in under for r in[g.exterior,*[i for i in g.interiors if Polygon(i).area>20]]],s)})
lot=unary_union(G).buffer(6).buffer(-3.5);lot=max(getattr(lot,'geoms',[lot]),key=lambda g:g.area).exterior.simplify(1)
HIDE=[(-4715.3,6080.6),(-4690.5,6075.7),(-4537.3,5942.0),(-4617.5,6001.6),(-4491.8,5991.8),(-4591.1,6048.1),(-4605.6,6069.8),(-4639.5,6003.1),(-4530.9,6028.8),(-4649.4,6071.5),(-4667.4,6041.4)]
out=[]
for s,(name,hide) in enumerate([('Holmenkollbakken',HIDE),('Holmenkollbakken, sletta',[])]):
    out.append({'name':name,'origin':[round(float(a),3) for a in W(U2*s,0)],'u':[round(float(C),6),round(float(S),6)],'level':LV,'hide':hide,'lot':[[round(a-U2*s,1),round(b,1)] for a,b in list(lot.coords)[:-1]],
      'glow':[[-92,0,28,1.2,1.25,1.4],[-40,0,26,.9,1.05,1.35],[10,0,26,.7,1.05,1.35],[70,0,34,.9,1,1.1]] if s==0 else [[-50,0,40,1,1,1],[10,0,40,1,1,1],[60,0,34,.8,.85,.9]],'parts':parts[s]})
json.dump(out,open(R+'data/holmenkollen.json','w'),separators=(',',':'));print('corners',n[0],'triangles',n[1],'walls',len(solid),sum(map(len,solid)),'bytes',os.path.getsize(R+'data/holmenkollen.json'),[p['t'] for p in parts[1]])
