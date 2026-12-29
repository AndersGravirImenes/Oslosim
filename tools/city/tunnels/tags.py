import osmium,math,pickle,collections
import numpy as np
import sys as _s;from pathlib import Path as _P;_s.path.insert(0,str(_P(__file__).resolve().parents[1]))
from base import EXTRACT,OSM_PBF,TMP
exec(open(EXTRACT/'ex1.py').read().split("LB=")[0].replace('import osmium,','import '))
T=[]
class H(osmium.SimpleHandler):
    def way(s,w):
        t={k.k:k.v for k in w.tags}
        if 'highway' in t and t.get('tunnel','no') not in('no','building_passage','culvert') and t['highway'] in('motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','unclassified','residential','service','living_street'):
            try:T.append((w.id,proj(np.array([(n.lon,n.lat) for n in w.nodes])),[n.ref for n in w.nodes],t))
            except Exception:pass
H().apply_file(str(OSM_PBF),locations=True)
pickle.dump(T,open(TMP/'tun.pkl','wb'));L=lambda c:np.hypot(*np.diff(c,axis=0).T).sum()
I=[x for x in T if ((x[1][:,0]>-7000)&(x[1][:,0]<12000)&(x[1][:,1]>-8000)&(x[1][:,1]<8000)).any()]
print(len(I),'ways km',sum(L(x[1]) for x in I)/1000)
for k in('layer','lanes','oneway','width','turn:lanes','change:lanes','lanes:forward','name'):
    c=collections.Counter()
    for x in I:c[x[3].get(k)]+=L(x[1])
    print(k,[(a,round(b)) for a,b in c.most_common(14)])
