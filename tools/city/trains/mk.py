# builds the train lines: shape, height, tunnels, stops and speeds
import pickle,json,math,re,collections,numpy as np,shapely,shapely.ops
from shapely import STRtree,LineString,Point
import sys as _s;from pathlib import Path as _P;_s.path.insert(0,str(_P(__file__).resolve().parents[1]))
from base import EXTRACT,BUILD,bfile
rel,nd,ways,ent,sta,plat=pickle.load(open(bfile('tog.pkl'),'rb'))
src=open(EXTRACT/'pt2.py').read();exec('def assemble'+src.split('def assemble')[1].split('kidx=')[0])
PICK=[('L1',2571327,2571329),('L2',2568856,2568857),('FLY1',3124686,3124687),('FLY2',5742127,5742128),('R12',3126472,3126473),('R13',3123396,3123397),('R14',3178904,3178905),('RE10',3604219,3604220),('RE11',4247281,4247282),('F4',9531102,9531101),('F5',9526738,9526737),
('R21',3061372,2584423),('R22',3067034,3067035),('R23',14987160,14987161),('RE20',2438823,3121884),('F6',8854645,8854197),('RE30',3806041,3806042),('R31',3793872,3793873)]
RD=json.load(open(bfile('rail.json')));ed=[(f,np.array(p).reshape(-1,3)) for f,w,p in RD];T=STRtree([LineString(p[:,:2]) for f,p in ed]);CS=[np.r_[0,np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T))] for f,p in ed]
X0,Y0,X1,Y1=-7000,-8000,12000,8000;EXT=1200;BY={r[0]:r for r in rel}
def info(q,d):
    P=Point(q);ix=T.query(P,'dwithin',distance=4)
    if not len(ix):return None
    def sc(j):
        g=T.geometries[j];s=g.project(P);a,b=g.interpolate(max(0,s-1)),g.interpolate(min(g.length,s+1));v=np.array([b.x-a.x,b.y-a.y]);v/=np.hypot(*v)+1e-9;return g.distance(P)+(1-abs(v@d))*6
    j=min(ix,key=sc);f,p=ed[j];s=T.geometries[j].project(P);return float(np.interp(s,CS[j],p[:,2])),1 if f&4 else 0
def build(ref,rid):
    r=BY[rid];t=r[1];p,gp=assemble(r[2]);S=[m[1] for m in r[2] if m[0]=='n' and m[2].startswith('stop') and m[1] in nd]
    # speed limit on every piece, from the ways
    wt=STRtree(W_:=[LineString(ways[m[1]][1]) for m in r[2] if m[0]=='w' and m[1] in ways and len(ways[m[1]][1])>1]);wv=[ways[m[1]][2].get('maxspeed') for m in r[2] if m[0]=='w' and m[1] in ways and len(ways[m[1]][1])>1]
    ls=LineString(p);L0=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];s=0;st=[]
    for n in S:
        q=np.array(nd[n][0]);best=None
        if not(X0-9000<q[0]<X1+9000 and Y0-9000<q[1]<Y1+9000):continue
        d=np.hypot(*(p-q).T);cand=[i for i in np.argsort(d)[:6] if L0[i]>=s-1]
        if not cand:continue
        lo,hi=max(s,L0[min(cand)]-400),L0[max(cand)]+400;g=shapely.ops.substring(ls,lo,min(hi,ls.length));a=lo+g.project(Point(q));e=g.distance(Point(q))
        if e<30:st.append([a,nd[n][1].get('name','')]);s=a+20
    ins=[k for k,(a,_) in enumerate(st) if (lambda P:X0+60<P.x<X1-60 and Y0+60<P.y<Y1-60)(ls.interpolate(a))];q=st[ins[0]:ins[-1]+1];A,B=q[0][0],q[-1][0];pre=ins[0]>0 or A>300;post=ins[-1]<len(st)-1 or ls.length-B>300
    # run on past the edge of the map
    def edge(a,dr):
        while 0<a<ls.length:
            P=ls.interpolate(a)
            if not(X0<P.x<X1 and Y0<P.y<Y1):return min(max(a+dr*EXT,0),ls.length)
            a+=dr*20
        return min(max(a,0),ls.length)
    a0=edge(A,-1) if pre else A;b0=edge(B,1) if post else B
    sub=shapely.simplify(shapely.ops.substring(ls,a0,b0),.12);c=np.array(sub.coords);o=[c[0]]
    for u,v in zip(c[:-1],c[1:]):
        n=max(1,math.ceil(math.dist(u,v)/40));o+=[u+(v-u)*k/n for k in range(1,n+1)]
    c=np.array(o);D=np.gradient(c,axis=0);D/=np.hypot(*D.T)[:,None];I=[info(q_,d_) for q_,d_ in zip(c,D)];inn=[X0<q_[0]<X1 and Y0<q_[1]<Y1 for q_ in c];miss=sum(1 for i,k in zip(I,inn) if k and i is None)
    z=[];u=[];lz=(0,0)
    for i in I:
        if i:lz=i
        z.append(lz[0]);u.append(lz[1])
    # stops, with a run-through point at each open end
    Ls=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))];k=Ls[-1]/(b0-a0);S2=[[(a-a0)*k,n] for a,n in q]
    if pre:S2.insert(0,[0,None])
    if post:S2.append([Ls[-1],None])
    def vm(s0,s1):
        h=0;w=0
        for s_ in np.arange(s0+15,s1,30):
            P=ls.interpolate(a0+s_/k);j=wt.nearest(P);v=wv[j];v=float(v) if v and v.isdigit() else 80;h+=1/v;w+=1
        return min(160,w/h) if w else 60
    V=[round(vm(S2[i][0],S2[i+1][0])/3.6,1) for i in range(len(S2)-1)]
    to=st[-1][1] if False else (t.get('to') or '').replace('Oslo Lufthavn','Oslo Airport')
    return dict(m='r',r=ref,to=to,fr=t.get('from'),c=c,z=z,u=u,st=S2,V=V,gap=gp,miss=miss,L=Ls[-1])
if __name__=='__main__':
    out=[]
    for ref,a,b in PICK:
        for x in(a,b):
            l=build(ref,x);out.append(l);print(ref,'->',l['to'],'km',round(l['L']/1000,1),'gaps',l['gap'],'off track',l['miss'],'tunnel %',round(100*np.mean(l['u'])),'z max',round(max(l['z']),1),[(n or '|') for s,n in l['st']],[round(v*3.6) for v in l['V']],'jump',round(max(np.hypot(*np.diff(l['c'],axis=0).T))))
    pickle.dump(out,open(BUILD/'lines.pkl','wb'))
