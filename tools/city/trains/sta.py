# where one enters and leaves each train station: known entrances, else the nearest walkable street or path on both sides
import sys,json,pickle,math,time,collections
from pathlib import Path as _P;sys.path.insert(0,str(_P(__file__).resolve().parents[1]))
from base import DATA,BUILD,bfile
from rt import *
_,_,_,ent,_,_=pickle.load(open(bfile('tog.pkl'),'rb'));T=json.load(open(DATA/'transit.json'))
with sync_playwright() as p:
    b,pg,L=start(p,700,500);pg.evaluate("()=>{OSLO_RACE.setName('T');OSLO.begin();OSLO_RACE.S.mode='free';OSLO.st.hold=true}")
    S=pg.evaluate("()=>{const o={};for(const l of OSLO.bus.L)if(l.m==='r')for(const s of l.st)if(s.n){const L=l.M.gap*l.M.cars;(o[s.n]=o[s.n]||[]).push([0,.5,1].map(f=>{const q=l.at(Math.max(0,s.s-L*f));return[q.x,q.y,q.u?1:0]}))}return o}")
    out={}
    for n,Q in S.items():
        mid=[q[1] for q in Q];cx=sum(m[0] for m in mid)/len(mid);cy=sum(m[1] for m in mid)/len(mid);un=sum(m[2] for m in mid)/len(mid)>.5
        pg.evaluate(f"()=>{{OSLO.pl.x={cx};OSLO.pl.y={cy};OSLO.st.free={{x:{cx},y:{cy}}};OSLO.st.zoom=8}}")
        for _ in range(200):
            if pg.evaluate(f"()=>{{OSLO.tick(.01);return[-250,0,250].every(a=>[-250,0,250].every(b=>OSLO.world.ready({cx}+a,{cy}+b)))}}"):break
            time.sleep(.05)
        E=[list(e[0]) for e in ent if math.dist(e[0],(cx,cy))<300 and (e[1].get('railway')=='train_station_entrance' or un and n=='Nationaltheatret')]
        r=pg.evaluate("""([Q,E])=>{const O=OSLO,W=O.world,C=O.city,free=(x,y)=>{let w=false;W.walls(x,y,.7,()=>w=true);const m=W.mat(x,y);return!w&&!W.roof(x,y)&&m!==9};const out=[];
          for(const e of E){let g=null;for(let r=0;r<48&&!g;r+=1.5)for(let a=0;a<6.28&&!g;a+=.5){const x=e[0]+Math.cos(a)*r,y=e[1]+Math.sin(a)*r;if(free(x,y)&&free(x+1,y)&&free(x-1,y)&&free(x,y+1))g=[x,y]}if(g&&!out.some(o=>Math.hypot(o[0]-g[0],o[1]-g[1])<30))out.push(g)}
          const c=[];for(const q of Q)for(const p of[q[0],q[1],q[2]]){const a=Math.atan2(q[0][1]-q[2][1],q[0][0]-q[2][0]);for(const s of[-1,1])for(let d=3;d<150;d+=2.5){const x=p[0]-Math.sin(a)*s*d,y=p[1]+Math.cos(a)*s*d,n=C.near(x,y,2,e=>e.k>=2&&e.k<=8&&!(e.f&12));if(n&&n.d<2&&free(x,y)&&!C.near(x,y,4,e=>e.k===12)){c.push([d,x,y,s,n.e.k]);break}}}
          c.sort((a,b)=>a[0]-b[0]);const k=[...c];for(const s of[-1,1]){for(const q of k)if(q[3]===s&&out.length<6&&!out.some(o=>Math.hypot(o[0]-q[1],o[1]-q[2])<55)){out.push([q[1],q[2]])}}
          return[out.map(o=>o.map(v=>Math.round(v*10)/10)),c.length?Math.round(c[0][0]):null]}""",[Q,E])
        out[n]=r[0][:6 if n in('Oslo S','Nationaltheatret') else 4];print(n,'under' if un else '','platforms',len(Q),(round(cx),round(cy)),r,flush=True)
    b.close();json.dump(out,open(BUILD/'sta.json','w'),ensure_ascii=False)
