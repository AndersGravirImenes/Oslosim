# writes the trains into data/transit.json
import pickle,json,os,numpy as np
LN=pickle.load(open('sched.pkl','rb'));F='/home/claude/site3/data/transit.json';t=json.load(open(F));t['lines']=[l for l in t['lines'] if l['m']!='r']
COL={'FLY1':[.42,.43,.45],'FLY2':[.42,.43,.45],'F5':[.03,.06,.16],'F6':[.05,.055,.065]}
for l in LN:
    q=np.round(l['c']*10).astype(int);z=np.round(np.array(l['z'])*10).astype(int);d=np.vstack([q[:1],np.diff(q,axis=0)])
    t['lines'].append(dict(m='r',r=l['r'],to=l['to'],p=[int(v) for v in d.ravel()],z=[int(v) for v in z] if z.max()>2 else 0,u=''.join(map(str,l['u'])) if max(l['u']) else 0,st=[[round(float(s),1),n or ''] for s,n in l['st']],ph=l['ph'],H=l['H'],v=[round(float(v),2) for v in l['vv']],d=[round(float(h)) for h in l['hold']],n={'F4':8,'F5':8,'F6':8}.get(l['r'],6),c=COL.get(l['r'],[.02,.16,.11])))
t['sta']=json.load(open('sta.json')) if os.path.exists('sta.json') else {}
json.dump(t,open(F,'w'),ensure_ascii=False,separators=(',',':'));print(len(t['lines']),os.path.getsize(F),{k:len(v) for k,v in t['sta'].items()})
