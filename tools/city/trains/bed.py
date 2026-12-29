# a level track bed for trains and metro. The ground in the model rises over the rails where a street crosses above them,
# and a train that follows the ground would climb over the street. Here it keeps its own height and goes under. Changes data/transit.json
import json,sys,numpy as np
from PIL import Image
from scipy.ndimage import minimum_filter1d,maximum_filter1d
F=sys.argv[1];D=F.rsplit('transit.json',1)[0];X0,Y0,NX,NY,TS=json.load(open(D+'meta.json'))['grid'];C={}
def ground(x,y):
    a,b=int((x-X0)//3000),int((y-Y0)//3000)
    if (a,b) not in C:
        try:I=np.array(Image.open(D+f'h{a}_{b}.webp').convert('RGB')).astype(int);C[a,b]=((I[...,0]<<8)+I[...,1])/25-20
        except FileNotFoundError:C[a,b]=None
    H=C[a,b]
    if H is None:return None
    u,v=(x-X0-a*3000)*.512,(y-Y0-b*3000)*.512;i,j=min(int(u),H.shape[1]-2),min(int(v),H.shape[0]-2);u-=i;v-=j
    return (H[j,i]*(1-u)+H[j,i+1]*u)*(1-v)+(H[j+1,i]*(1-u)+H[j+1,i+1]*u)*v
import sys as _s;from pathlib import Path as _P;_s.path.insert(0,str(_P(__file__).resolve().parents[1]))
from base import TMP
O=np.array([q for g in json.load(open(sys.argv[2] if len(sys.argv)>2 else TMP/'over.json')) for q in g['p']],float) # where a street or path goes over the rails on the map, from over.py
d=json.load(open(F));ST=4.;seen={}
for l in d['lines']:
    if l['m'] not in('r','T'):continue
    n=len(l['p'])//2;c=np.cumsum(np.array(l['p']).reshape(-1,2),axis=0)/10;z=np.array(l['z'] or [0]*n)/10;u=l['u'] or '0'*n;s=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]
    t=np.arange(0,s[-1],ST);X,Y=np.interp(t,s,c[:,0]),np.interp(t,s,c[:,1]);Z=np.interp(t,s,z);G=[ground(a,b) if X0<a<X0+NX*TS and Y0<b<Y0+NY*TS else None for a,b in zip(X,Y)]
    k=np.clip(np.searchsorted(s,t),1,n-1);k=np.where(t-s[k-1]<s[k]-t,k-1,k);U=np.array([u[i]=='1' for i in k]);ok=np.array([g is not None for g in G])&~U
    A=np.array([g if g is not None else np.nan for g in G])+Z # height of the rails now
    B=np.where(ok,A,np.nan);f=np.where(np.isnan(B),1e9,B);W=int(150/ST)|1;lo=minimum_filter1d(f,W,mode='nearest');g=np.where(lo>1e8,-1e9,lo);bed=maximum_filter1d(g,W,mode='nearest')
    bump=np.where(ok&(bed>-1e8)&(Z<.3),A-bed,0);H=np.zeros(len(t));i=0;info=[]
    while i<len(t):
        if bump[i]<=.8:i+=1;continue
        j=i
        while j<len(t) and bump[j]>.8:j+=1
        if bump[i:j].max()>1.4 and (j-i)*ST<130 and min(np.hypot(O[:,0]-X[m],O[:,1]-Y[m]).min() for m in range(i,j))<12: # a street across. Anything longer is a real slope
            q=np.arange(max(0,i-4),min(len(t),j+4));r=np.clip(np.minimum(q-(i-4),(j+3)-q)/4,0,1);H[q]=np.minimum(H[q],-np.maximum(bump[q],5.4)*r);m=(i+j)//2;info.append((round(X[m]),round(Y[m]),round((j-i)*ST),round(float(bump[i:j].max()),1)))
        i=j
    for a,b,L,h in info:seen.setdefault((l['m'],round(a/40),round(b/40)),(a,b,L,h,l['r']))
    if not info:continue
    H[~ok]=0;need=H<-.05;need|=np.r_[need[1:],False]|np.r_[False,need[:-1]];extra=t[need];ns=sorted(set(np.round(s,2))|{round(float(e),2) for e in extra if np.abs(s-e).min()>.6})
    ns=np.array(ns);k=np.clip(np.searchsorted(s,ns),1,n-1);k=np.where(ns-s[k-1]<=s[k]-ns,k-1,k);nu=''.join(u[i] for i in k);x,y=np.interp(ns,s,c[:,0]),np.interp(ns,s,c[:,1]);zz=np.interp(ns,s,z)+np.interp(ns,t,H)
    q=np.round(np.c_[x,y]*10).astype(int);dd=np.vstack([q[:1],np.diff(q,axis=0)]);l['p']=[int(v) for v in dd.ravel()];l['z']=[int(v) for v in np.round(zz*10)];l['u']=nu if '1' in nu else 0
json.dump(d,open(F,'w'),ensure_ascii=False,separators=(',',':'))
print(len(seen));print(*[(k[0],)+v for k,v in sorted(seen.items())],sep='\n')
