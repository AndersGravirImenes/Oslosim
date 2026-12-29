# exact tunnel mouths for the trains, from the tags on the tracks, and a dip where a street bridge that is too low in the model passes over the rails
import pickle,json,sys,numpy as np
from shapely.geometry import LineString,Point
from shapely import STRtree
import sys as _s;from pathlib import Path as _P;_s.path.insert(0,str(_P(__file__).resolve().parents[1]))
from base import bfile
F=sys.argv[1];d=json.load(open(F));ways=pickle.load(open(bfile('tog.pkl'),'rb'))[2]
W=[(LineString(c),t.get('tunnel') not in(None,'no')) for r,c,t in ways.values() if len(c)>1];T=STRtree([w[0] for w in W])
DIP=[] # now done by under.py
def tun(P,v):
    b=None
    for j in T.query(Point(P),'dwithin',distance=3):
        g=W[j][0];s=g.project(Point(P));a,c=g.interpolate(max(0,s-1)),g.interpolate(min(g.length,s+1));w=np.array([c.x-a.x,c.y-a.y]);w/=np.hypot(*w)+1e-9;k=g.distance(Point(P))+(1-abs(w@v))*6
        if b is None or k<b[0]:b=(k,W[j][1])
    return b and b[1]
for l in d['lines']:
    if l['m']!='r':continue
    n=len(l['p'])//2;c=np.cumsum(np.array(l['p']).reshape(-1,2),axis=0)/10;z=np.array(l['z'] or [0]*n)/10;old=l['u'] or '0'*n
    P=[c[0]];Z=[z[0]];S=[] # S: is the piece after this point in a tunnel
    for i in range(n-1):
        L=np.hypot(*(c[i+1]-c[i]));v=(c[i+1]-c[i])/(L+1e-9);k=max(1,round(L));q=[]
        for a in range(k):
            t=tun(c[i]+(c[i+1]-c[i])*(a+.5)/k,v);q.append((old[i]=='1' and old[i+1]=='1') if t is None else t)
        cur=q[0];S.append(cur)
        for a in range(1,k):
            if q[a]!=cur:cur=q[a];P.append(c[i]+(c[i+1]-c[i])*a/k);Z.append(z[i]+(z[i+1]-z[i])*a/k);S.append(cur)
        P.append(c[i+1]);Z.append(z[i+1])
    # points for the dips
    P2=[P[0]];Z2=[Z[0]];S2=[]
    for i,s in enumerate(S):
        A,B=P[i],P[i+1];L=np.hypot(*(B-A));m=[h for h in DIP if LineString([A,B]).distance(Point(h[:2]))<h[2]+20];k=max(1,int(np.ceil(L/6))) if m and not s else 1
        for a in range(1,k+1):P2.append(A+(B-A)*a/k);Z2.append(Z[i]+(Z[i+1]-Z[i])*a/k);S2.append(s)
    for i,p in enumerate(P2):
        for x,y,h,zz in DIP:
            r=np.hypot(p[0]-x,p[1]-y);w=min(1,max(0,(h+16-r)/16))
            if w>0:Z2[i]=Z2[i]*(1-w)+zz*w
    # u belongs to a point and changes half way to the next one: two points a metre apart mark each mouth
    N=len(P2);p=[];z_=[];u=[];zf=Z2
    for i in range(N):
        a,b=S2[i-1] if i else S2[0],S2[i] if i<N-1 else S2[-1]
        if a==b:p.append(P2[i]);z_.append(zf[i]);u.append(a)
        else:
            for k,(j,t) in enumerate(((i-1,a),(i+1,b))):
                L=np.hypot(*(P2[j]-P2[i]));f=min(.5/L,.4);p.append(P2[i]+(P2[j]-P2[i])*f);z_.append(zf[i]+(zf[j]-zf[i])*f);u.append(t)
    q=np.round(np.array(p)*10).astype(int);dd=np.vstack([q[:1],np.diff(q,axis=0)]);zz=np.round(np.array(z_)*10).astype(int)
    l['p']=[int(v) for v in dd.ravel()];l['z']=[int(v) for v in zz] if np.abs(zz).max()>2 else 0;l['u']=''.join('1' if t else '0' for t in u) if any(u) else 0
json.dump(d,open(F,'w'),ensure_ascii=False,separators=(',',':'));print('written')
