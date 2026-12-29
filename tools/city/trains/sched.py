# a repeating timetable in which no two trains are on the same piece of track at once
import pickle,json,math,random,numpy as np
from scipy.spatial import cKDTree
import sys as _s;from pathlib import Path as _P;_s.path.insert(0,str(_P(__file__).resolve().parents[1]))
from base import BUILD,bfile
_,_,_,_,sta,_=pickle.load(open(bfile('tog.pkl'),'rb'));LN=pickle.load(open(bfile('lines.pkl'),'rb'))
a=.8;DW=16;C=1440;CUT={'F4':8,'F5':8,'F6':8};GAP=17.9
MULT={'L1':4,'L2':4,'FLY1':4,'FLY2':2,'R12':2,'R13':2,'R14':2,'RE10':2,'RE11':2,'F4':1,'F5':1,'R21':2,'R22':2,'R23':2,'RE20':2,'F6':1,'RE30':1,'R31':1}
for l in LN:
    x,y=l['c'].T;l['cs']=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(y)))]
    for s in l['st']:
        if s[1]=='':
            p=np.array([np.interp(s[0],l['cs'],x),np.interp(s[0],l['cs'],y)]);s[1]=min(sta,key=lambda e:math.dist(e[0],p) if e[1].get('station')!='subway' else 1e9)[1]['name']
    if l['to']=='Oslo':l['to']='Oslo S'
def seg(D,v,b0,b1):
    n=b0+b1;v=min(v,math.sqrt(2*a*D/n)) if n else v;return v,D/v+n*v/(2*a)
def timing(l,hold):
    st=l['st'];A=[0];l['vv']=[]
    for k in range(len(st)-1):
        D=st[k+1][0]-st[k][0];v,T=seg(D,l['V'][k],st[k][1] is not None,st[k+1][1] is not None);l['vv'].append(v);A.append(A[-1]+hold[k]+T)
    l['A']=A;l['hold']=hold
def tof(l,s):
    # time the front reaches s, and leaves it (after a stop)
    st=l['st'];k=min(len(st)-2,max(0,int(np.searchsorted([q[0] for q in st],s,'right'))-1));t0=l['A'][k]+l['hold'][k];v=l['vv'][k];d=s-st[k][0];D=st[k+1][0]-st[k][0];b0=st[k][1] is not None;b1=st[k+1][1] is not None
    r=v*v/(2*a);
    if b0 and d<r:return t0+math.sqrt(max(0,2*d/a))
    t=t0+(v/a if b0 else 0)+(d-(r if b0 else 0))/v
    if b1 and D-d<r:return l['A'][k+1]-math.sqrt(max(0,2*(D-d)/a))
    return t
def hold0(l):
    return [0 if n is None else (30 if n=='Oslo S' and 0<i<len(l['st'])-1 else 45 if n=='Oslo S' else DW) for i,(s,n) in enumerate(l['st'])]
ST=12
def occ(l):
    n=int(l['cs'][-1]//ST);S=np.arange(n+1)*ST;x=np.interp(S,l['cs'],l['c'][:,0]);y=np.interp(S,l['cs'],l['c'][:,1]);z=np.interp(S,l['cs'],l['z']);u=np.array(l['u'])[np.searchsorted(l['cs'],S,'left').clip(0,len(l['u'])-1)]
    Lt=CUT.get(l['r'],6)*GAP;end=l['A'][-1]+l['hold'][-1];e=np.array([tof(l,s) for s in S]);q=[]
    for s in S:
        w=s+Lt
        q.append(end if w>=l['cs'][-1]-.5 else tof(l,w)+0)
    # standing at a stop with the tail over s: leave time includes the stop
    for k,(s0,n) in enumerate(l['st']):
        if n is None or k==len(l['st'])-1:continue
        for i,s in enumerate(S):
            if s<=s0+.1 and s+Lt>=s0-.1:q[i]=max(q[i],l['A'][k]+l['hold'][k]+(0 if s+Lt<=s0 else 0))
    # a train appears with its whole length
    e[S<l['st'][0][0]+Lt*0+.1]=0
    if l['st'][0][1] is not None:pass
    l['P']=np.column_stack([x,y]);l['zz']=z;l['uu']=u;l['e']=e;l['q']=np.array(q);l['tree']=cKDTree(l['P'])
MG=5
def forb(i,j,per):
    A,B=LN[i],LN[j];F=np.zeros(per,bool);pr=A['tree'].query_ball_tree(B['tree'],7.0)
    for p,L in enumerate(pr):
        for q in L:
            if A['uu'][p]!=B['uu'][q] or abs(A['zz'][p]-B['zz'][q])>3.5:continue
            # distance from this point to the other track, not to its sample point
            v=B['P'][min(q+1,len(B['P'])-1)]-B['P'][max(0,q-1)];v=v/(np.hypot(*v)+1e-9);d=A['P'][p]-B['P'][q]
            if abs(d[0]*v[1]-d[1]*v[0])>3.45 or abs(d@v)>ST/2+1:continue
            lo=A['e'][p]-B['q'][q]-MG;hi=A['q'][p]-B['e'][q]+MG;k=np.arange(math.floor(lo),math.ceil(hi)+1)
            if len(k)>=per:F[:]=True
            else:F[k%per]=True
    return F
def run(verbose=1):
    for l in LN:
        if 'A' not in l:timing(l,hold0(l))
        occ(l)
    n=len(LN);F={}
    for i in range(n):
        for j in range(i+1,n):
            f=forb(i,j,C)
            if f.any():F[i,j]=f
    return F
if __name__=='__main__':
    F=run();n=len(LN);H=[C//MULT[l['r']] for l in LN]
    # fold on the shorter of the repeats
    G={}
    for (i,j),f in F.items():
        g=math.gcd(H[i],H[j]);ff=f.reshape(-1,g).any(0);G.setdefault(i,[]).append((j,ff,g,1));G.setdefault(j,[]).append((i,ff,g,-1))
        if ff.all():print('never possible',LN[i]['r'],LN[i]['to'],'x',LN[j]['r'],LN[j]['to'])
    def cost(i,ph,P):
        c=0
        for j,ff,g,s in G.get(i,[]):
            if P[j] is None:continue
            c+=ff[((P[j]-ph)*s)%g]
        return c
    best=None
    for tr in range(60):
        random.seed(tr);P=[None]*n;od=sorted(range(n),key=lambda i:(-sum(f.mean() for _,f,_,_ in G.get(i,[]))+random.random()*1.5))
        for i in od:
            c=[(cost(i,p,P),random.random(),p) for p in range(0,H[i],2)];P[i]=min(c)[2]
        tot=lambda:sum(cost(i,P[i],P) for i in range(n))/2
        t=tot()
        for it in range(400):
            bad=[i for i in range(n) if cost(i,P[i],P)]
            if not bad:break
            i=random.choice(bad);o=P[i];P[i]=None;P[i]=min((cost(i,p,P)+random.random()*.6,p) for p in range(0,H[i],2))[1]
            t=min(t,tot())
        t=tot()
        if best is None or t<best[0]:best=(t,P[:]);print('try',tr,'conflicts',t,flush=True)
        if t==0:break
    t,P=best;print([ (LN[i]['r'],LN[i]['to'],LN[j]['r'],LN[j]['to']) for (i,j),f in F.items() if f.reshape(-1,math.gcd(H[i],H[j])).any(0)[(P[j]-P[i])%math.gcd(H[i],H[j])]])
    for l,p,h in zip(LN,P,H):l['ph']=p;l['H']=h
    pickle.dump(LN,open(BUILD/'sched.pkl','wb'))
