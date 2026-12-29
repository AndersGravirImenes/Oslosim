# train routes, their tracks and station entrances from the OpenStreetMap extract
import osmium,pickle,collections,numpy as np
import sys as _s;from pathlib import Path as _P;_s.path.insert(0,str(_P(__file__).resolve().parents[1]))
from base import EXTRACT,OSM_PBF,BUILD
exec(open(EXTRACT/'ex1.py').read().split("LB=")[0].replace('import osmium,','import '))
F=str(OSM_PBF);rel=[];need=set();wn=set()
class R(osmium.SimpleHandler):
    def relation(s,r):
        t={k.k:k.v for k in r.tags}
        if t.get('type')=='route' and t.get('route')=='train':
            rel.append((r.id,t,[(m.type,m.ref,m.role) for m in r.members]))
            for m in r.members:(need if m.type=='n' else wn).add(m.ref)
R().apply_file(F);nodes={};ways={};ent=[];sta=[];plat=[]
class H(osmium.SimpleHandler):
    def node(s,n):
        t={k.k:k.v for k in n.tags};q=(n.location.lon,n.location.lat)
        if n.id in need:nodes[n.id]=(q,t)
        if t.get('railway') in('train_station_entrance','subway_entrance') or t.get('entrance') and t.get('name','') .lower().find('stasjon')>=0:ent.append((q,t))
        if t.get('railway') in('station','halt') and t.get('station')!='subway':sta.append((q,t))
    def way(s,w):
        t={k.k:k.v for k in w.tags}
        try:
            c=[(n.lon,n.lat) for n in w.nodes]
        except Exception:return
        if w.id in wn and 'railway' in t and t['railway']!='platform':ways[w.id]=([n.ref for n in w.nodes],c,t)
        if t.get('railway')=='platform' and t.get('subway')!='yes' and t.get('tram')!='yes':plat.append((c,t))
H().apply_file(F,locations=True);P=lambda c:proj(np.array(c))
pickle.dump((rel,{k:(tuple(P([v[0]])[0]),v[1]) for k,v in nodes.items()},{k:(v[0],P(v[1]),v[2]) for k,v in ways.items()},[(tuple(P([e[0]])[0]),e[1]) for e in ent],[(tuple(P([e[0]])[0]),e[1]) for e in sta],[(P(c),t) for c,t in plat]),open(BUILD/'tog.pkl','wb'))
I=lambda p:-7000<p[0]<12000 and -8000<p[1]<8000
for q,t in sorted(((P([e[0]])[0],e[1]) for e in sta),key=lambda e:e[1].get('name','')):
    if I(q):print(t.get('name'),q.round(),t.get('railway'))
for q,t in ((P([e[0]])[0],e[1]) for e in ent):
    if I(q) and t.get('railway')!='subway_entrance':print('ENT',t.get('name'),t.get('railway'),q.round())
print(len(ways),len(plat),collections.Counter(w[2].get('maxspeed') for w in ways.values()).most_common(12))
