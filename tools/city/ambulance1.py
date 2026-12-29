# Call addresses for the Ambulance game: beside a street that cars can use, checked in the running game
from base import BUILD,DATA
from rt import *
import pickle,random,re,math
random.seed(11);A,S=pickle.load(open(BUILD/'addr.pkl','rb'))
HO=[(-740,2947),(-1918,4306),(2355,3231),(-168,2611),(-2533,2957)]
m=json.load(open(DATA/'meta.json'));X0,Y0,NX,NY,T=m['grid']
A=[(float(a[0]),float(a[1]),a[2],a[3]) for a in A if re.match(r'^\d+ ?[A-Za-z]?$',a[3])]
A=[a for a in A if min(math.hypot(a[0]-h[0],a[1]-h[1]) for h in HO)<3000 and X0+60<a[0]<X0+NX*T-60 and Y0+60<a[1]<Y0+NY*T-60]
random.shuffle(A)
q={};D=[]
for a in A:
    k=(int(a[0]//200),int(a[1]//200));q[k]=q.get(k,0)+1
    if q[k]<=5:D.append(a)
print('candidates',len(D),flush=True)
PRE="""()=>{const C=OSLO.city,R=C.R,ok=e=>e.k<=7&&!(e.f&64),up=new Int32Array(R.nx.length).map((_,i)=>i),f=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};for(const e of R.E)if(ok(e))up[f(e.a)]=f(e.b);
const s=C.near(2355,3231,40,ok);window.reach=e=>f(e.a)===f(s.e.a);return %s.map(([x,y])=>{const n=C.near(x,y,30,ok);return n?[n.d,reach(n.e),OSLO.meta.names[n.e.n],n.e.k]:null})}"""%json.dumps(HO)
JS="""L=>{const O=OSLO,W=O.world,C=O.city,N=O.meta.names,no={};const out=[],bad=s=>{no[s]=(no[s]||0)+1};
for(const a of L){const ok=e=>e.k>=2&&e.k<=6&&!(e.f&76)&&e.L>6&&C.open(e)&&e.v>=20,n=C.near(a[0],a[1],45,e=>ok(e)&&N[e.n]===a[2]);if(!n){bad('street');continue}if(!reach(n.e)){bad('cut off');continue}
 const q=C.at(n.e,n.s),side=(a[0]-q.x)*q.dy-(a[1]-q.y)*q.dx>0?1:-1,h=n.e.w/2+Math.max(.7,n.e.s*.55);let hit=null;if(q.z>.3){bad('bridge');continue}
 const lo=n.e.w/2-1.3,cx=q.x+q.dy*lo*side,cy=q.y-q.dx*lo*side;let w0=false;W.walls(cx,cy,1.2,()=>w0=true);if(w0||W.roof(cx,cy)){bad('lane');continue}
 for(const o of[h,h-.8,h+.8,h-1.8]){const x=q.x+q.dy*o*side,y=q.y-q.dx*o*side;if(!W.tile(x,y))continue;let w=false;W.walls(x,y,.9,()=>w=true);const m=W.mat(x,y);if(w||W.roof(x,y)||m===9||m===206||m===200)continue;hit=[x,y];break}
 if(!hit){bad('blocked');continue}out.push([Math.round(hit[0]*10)/10,Math.round(hit[1]*10)/10,a[2],a[3].replace(' ','')])}
return[out,no]}"""
R=[];T0=time.time();import collections;no=collections.Counter()
with sync_playwright() as p:
    b,pg,L=start(p,700,500);print(pg.evaluate(PRE));pg.evaluate("()=>{OSLO.begin();OSLO_RACE.S.mode='free';OSLO.st.hold=true}")
    G=collections.defaultdict(list)
    for a in D:G[(int(a[0]//1000),int(a[1]//1000))].append(a)
    for tx,ty in sorted(G,key=lambda k:(k[0],k[1] if k[0]%2 else -k[1])):
        X,Y=tx*1000+500,ty*1000+500
        pg.evaluate(f"()=>{{OSLO.pl.x={X};OSLO.pl.y={Y};OSLO.st.free={{x:{X},y:{Y}}};OSLO.st.zoom=16}}")
        for _ in range(240):
            if pg.evaluate(f"()=>{{OSLO.tick(.01);return[-499,0,499].every(a=>[-499,0,499].every(b=>OSLO.world.ready({X}+a,{Y}+b)))}}"):break
            time.sleep(.05)
        o,n=pg.evaluate(JS,G[(tx,ty)]);R+=o;no.update(n);print(round(time.time()-T0),tx,ty,len(G[(tx,ty)]),len(o),flush=True)
        (BUILD/'amb').mkdir(exist_ok=True);json.dump(R,open(BUILD/'amb'/'doors.json','w'),ensure_ascii=False)
    b.close()
print('done',len(R),dict(no),L[:3])
