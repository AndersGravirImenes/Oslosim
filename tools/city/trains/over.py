# every crossing between an open train track and a street or path: who is on top on the map, and who is on top in the model
import json,subprocess,numpy as np,collections,osmium,pickle,sys
from shapely.geometry import LineString,Point
from shapely import STRtree
sys.path.insert(0,'/home/claude/city/tog')
exec(open('/home/claude/build/ex1.py').read().split("LB=")[0].replace('import osmium,','import '))
import os
if not os.path.exists('/tmp/hw.pkl'):
    H=[]
    class R(osmium.SimpleHandler):
        def way(s,w):
            t={k.k:k.v for k in w.tags}
            if 'highway' in t or t.get('railway') in('rail','light_rail','tram','subway'):
                try:c=[(n.lon,n.lat) for n in w.nodes]
                except Exception:return
                if len(c)>1 and (t.get('bridge') or t.get('tunnel') or t.get('layer') or t.get('railway') in('rail','subway','light_rail')):H.append((w.id,proj(np.array(c)),{k:t[k] for k in('highway','railway','bridge','tunnel','layer','name') if k in t}))
    R().apply_file('/home/claude/osm/Oslo.osm.pbf',locations=True);pickle.dump(H,open('/tmp/hw.pkl','wb'))
H=pickle.load(open('/tmp/hw.pkl','rb'));lay=lambda t:float(t.get('layer') or (1 if t.get('bridge','no')!='no' else -1 if t.get('tunnel','no')!='no' else 0))
rail=[(LineString(c),lay(t),t) for i,c,t in H if t.get('railway') in('rail','subway','light_rail')];RT=STRtree([r[0] for r in rail]);hw=[(LineString(c),lay(t),t) for i,c,t in H if 'highway' in t];HT=STRtree([h[0] for h in hw])
d=json.load(open('/tmp/base_transit.json'));C={}
for l in d['lines']:
    if l['m'] not in('r','T'):continue
    n=len(l['p'])//2;c=np.cumsum(np.array(l['p']).reshape(-1,2)/10,axis=0);u=l['u'] or '0'*n
    for i in range(n-1):
        if u[i]=='1' or u[i+1]=='1':continue
        g=LineString(c[i:i+2])
        for j in HT.query(g,'crosses'):
            q=g.intersection(hw[j][0])
            if q.geom_type!='Point' or not(-7000<q.x<12000 and -8000<q.y<8000):continue
            m=min(RT.query(q,'dwithin',distance=4),key=lambda k:rail[k][0].distance(q),default=None);rl=rail[m][1] if m is not None else 0
            if m is not None and rail[m][2].get('bridge','no')!='no' and hw[j][2].get('bridge','no')=='no':continue
            if hw[j][1]>rl:C.setdefault((round(q.x),round(q.y)),(hw[j][2].get('name') or hw[j][2]['highway'],hw[j][1],rl,set()))[3].add(l['m']+str(l['r']))
# join what is close
P=sorted(C.items());G=[]
for (x,y),v in P:
    for g in G:
        if any(np.hypot(x-a,y-b)<26 for a,b in g['p']):g['p'].append((x,y));g['n'].add(v[0]);g['l']|=v[3];break
    else:G.append(dict(p=[(x,y)],n={v[0]},l=set(v[3])))
json.dump([dict(p=g['p'],n=sorted(g['n']),l=sorted(g['l'])) for g in G],open('/tmp/over.json','w'));print(len(P),'crossings under a bridge,',len(G),'places')
for g in G:print(np.round(np.mean(g['p'],0)),len(g['p']),sorted(g['n'])[:3],sorted(g['l'])[:4])
