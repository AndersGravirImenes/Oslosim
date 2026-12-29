# car tunnels: which level each piece lies on, and which pieces lie over or beside each other without being joined
# reads the OpenStreetMap tags (tun.pkl from tags.py) and the streets of the game (te.json from streets.js), writes data/tunnels.json
import json,pickle,heapq,collections,sys,numpy as np
from pathlib import Path as _P;sys.path.insert(0,str(_P(__file__).resolve().parents[1]))
from base import TMP,DATA
from shapely.geometry import LineString,Point
from shapely import STRtree
W=[(LineString(c),float(t.get('layer') or -1),t.get('name','')) for i,c,r,t in pickle.load(open(TMP/'tun.pkl','rb'))];WT=STRtree([w[0] for w in W])
E={e['i']:e for e in json.load(open(TMP/'te.json'))};T=[e for e in E.values() if e['p']]
for e in T:
    p=np.array(e['p']).reshape(-1,3)[:,:2];e['g']=g=LineString(p);v=collections.Counter()
    for f in(.1,.3,.5,.7,.9):
        q=g.interpolate(f,normalized=True);a,b=g.interpolate(max(0,g.length*f-1)),g.interpolate(min(g.length,g.length*f+1));d=np.array([b.x-a.x,b.y-a.y]);d/=np.hypot(*d)+1e-9;best=None
        for j in WT.query(q,'dwithin',distance=3):
            h=W[j][0];s=h.project(q);a,b=h.interpolate(max(0,s-1)),h.interpolate(min(h.length,s+1));w=np.array([b.x-a.x,b.y-a.y]);w/=np.hypot(*w)+1e-9;k=h.distance(q)+(1-abs(w@d))*6
            if best is None or k<best[0]:best=(k,W[j][1])
        if best:v[best[1]]+=1
    e['y']=int(min(v.most_common(1)[0][0],-1)) if v else -1
adj=collections.defaultdict(list)
for e in E.values():adj[e['a']].append(e);adj[e['b']].append(e)
def reach(e,s,lim):
    D={};q=[(s,e['a']),(e['L']-s,e['b'])];heapq.heapify(q)
    while q:
        d,n=heapq.heappop(q)
        if n in D or d>lim:continue
        D[n]=d
        for f in adj[n]:
            m=f['b'] if f['a']==n else f['a']
            if m not in D:heapq.heappush(q,(d+f['L'],m))
    return D
G=STRtree([e['g'] for e in T]);X=[];C=[]
for i,e in enumerate(T):
    for j in G.query(e['g'],'dwithin',distance=22):
        f=T[j]
        if j<=i or {e['a'],e['b']}&{f['a'],f['b']}:
            if j<=i:continue
        # where they are closest inside each other's width
        r=(e['w']+f['w'])/2-.4;hit=False;cross=e['g'].crosses(f['g'])
        for s in np.arange(0,e['L']+.1,6):
            P=e['g'].interpolate(min(s,e['g'].length));d=f['g'].distance(P)
            if d>r:continue
            t=f['g'].project(P);D=reach(e,min(s,e['L']),260);b=min(D.get(f['a'],1e9)+t,D.get(f['b'],1e9)+f['L']-t)
            if (cross and b>3*d+45) or b>400:hit=True;break # a ramp that joins close by is not apart
        if hit:X.append([e['i'],f['i']]);C.append((round(P.x),round(P.y),e['n'][:34],e['y'],f['n'][:34],f['y'],cross,round(min(b,9999))))
print(len(T),'pieces',collections.Counter(e['y'] for e in T),'apart',len(X))
for c in C:print(c)
json.dump({'level':{str(e['i']):e['y'] for e in T if e['y']!=-1},'apart':X},open(sys.argv[1] if len(sys.argv)>1 else DATA/'tunnels.json','w'),separators=(',',':'))
