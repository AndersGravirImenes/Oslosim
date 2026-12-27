# Puts the hospitals and addresses together, then measures the driving distance both ways for each of them
import json,math
D=json.load(open('/home/claude/city/amb/doors.json'))
# places to leave out, as [x, y, metres]
import os;K=json.load(open('amb/skip.json')) if os.path.exists('amb/skip.json') else []
D=[d for d in D if all(math.hypot(d[0]-k[0],d[1]-k[1])>k[2] for k in K)]
H=[[-740,2947,'Ullevål','Ullevål hospital'],[-1918,4306,'Rikshospitalet','Rikshospitalet'],[2355,3231,'Aker','Aker hospital and Legevakten'],[-168,2611,'Lovisenberg','Lovisenberg hospital'],[-2533,2957,'Diakonhjemmet','Diakonhjemmet hospital']]
json.dump({'h':H,'d':D},open('/home/claude/site3/data/ambulance.json','w'),ensure_ascii=False,separators=(',',':'));print(len(D))

from drive import *;from playwright.sync_api import sync_playwright
import statistics as st,math
D=json.load(open('/home/claude/site3/data/ambulance.json'));D['d']=[d[:4] for d in D['d']]
CAND={0:[[-740,2947],[-702,2905],[-664,3019]],1:[[-1918,4306],[-1865,4316],[-1890,4323]],2:[[2355,3231],[2377,3221],[2326,3222],[2399,3210],[2268,3251],[2334,3183],[2330,3306]],3:[[-168,2611],[-154,2643],[-145,2659]],4:[[-2533,2957],[-2541,2947],[-2591,2974]]}
JS="""([L,h])=>{const C=OSLO.city,R=C.R,ok=e=>e.k<=7&&!(e.f&64),n=R.nx.length,cost=e=>e.L*(e.k===7?1.6:1);
const run=(rev)=>{const g=new Float64Array(n).fill(1e9),H=[],push=(f,v)=>{let i=H.length;H.push([f,v]);while(i){const p=(i-1)>>1;if(H[p][0]<=f)break;H[i]=H[p];i=p}H[i]=[f,v]},pop=()=>{const t=H[0],l=H.pop();if(H.length){let i=0;for(;;){let c=i*2+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=l[0])break;H[i]=H[c];i=c}H[i]=l}return t};
 const a=C.near(h[0],h[1],80,ok),one=a.e.f&1,s=(v,d)=>{if(d<g[v]){g[v]=d;push(d,v)}};if(!one||rev)s(a.e.a,a.s);if(!one||!rev)s(a.e.b,a.e.L-a.s);
 while(H.length){const[d,v]=pop();if(d>g[v])continue;for(const e of C.adj[v]){if(!ok(e))continue;const m=e.a===v?e.b:e.a;if(e.f&1&&(rev?e.b!==v:e.a!==v))continue;const q=d+cost(e);if(q<g[m]){g[m]=q;push(q,m)}}}return g};
const to=run(true),fr=run(false);return L.map(p=>{const q=C.near(p[0],p[1],25,e=>ok(e)&&C.open(e))||C.near(p[0],p[1],60,ok),e=q.e,o=e.f&1;const t=Math.min(to[e.b]+e.L-q.s,o?1e9:to[e.a]+q.s),f=Math.min(fr[e.a]+q.s,o?1e9:fr[e.b]+e.L-q.s);return[Math.round(t),Math.round(f)]})}"""
with sync_playwright() as p:
    b,pg,L=begin(p,500,400);out=[]
    for h,cs in CAND.items():
        for c in cs:
            r=pg.evaluate(JS,[D['d'],c]);z=[(x,math.hypot(d[0]-c[0],d[1]-c[1])) for x,d in zip(r,D['d'])];nr=[(x,m) for x,m in z if 300<m<1800]
            print(h,c,'to',round(st.median(x[0]/m for x,m in nr),2),'from',round(st.median(x[1]/m for x,m in nr),2),'bad',sum(x[0]>1e8 or x[1]>1e8 for x in r),'len to',round(st.mean(min(x[0],9e3) for x,m in nr)),round(st.mean(min(x[1],9e3) for x,m in nr)),flush=True)
            if c==cs[0]:out.append(r)
    json.dump(out,open('dist.json','w'));b.close()

import json,math
X=json.load(open('/home/claude/city/amb/dist.json'));A=json.load(open('/home/claude/site3/data/ambulance.json'));o=[]
for i,d in enumerate(A['d']):
    r=[X[h][i] for h in range(5)]
    if max(max(q) for q in r)>1e8 or min(q[0] for q in r)>3500:continue
    o.append(d+[[round(q[0]/10) for q in r],[round(q[1]/10) for q in r]])
A['d']=o;json.dump(A,open('/home/claude/site3/data/ambulance.json','w'),ensure_ascii=False,separators=(',',':'));print(len(o))
import statistics as s
print([sum(1 for d in o if min(d[4])==d[4][h]) for h in range(5)],[sum(1 for d in o if d[5][h]<130) for h in range(5)])
