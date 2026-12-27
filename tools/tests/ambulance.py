# An autopilot drives whole ambulance shifts: python3 ambulance.py <top speed in m/s>
import sys,json,time
sys.path.insert(0,'/home/claude/city')
from rt import start as _s,load,snap
ROUTER="()=>{"+open('/home/claude/build/router.js').read().replace('e.k===7?9:1','e.k===7?1.5:1')+"\nself.Router=Router;}"
AUTO=r"""()=>{const O=OSLO,R=OSLO_RACE,S=R.S,pl=O.pl,H=Math.hypot,G=R.Am.G,road=new Router(O.city);window.K=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}));const wr=a=>Math.atan2(Math.sin(a),Math.cos(a));
window.A={rt:null,log:[],to:null,un:0,st:0,vm:15,hosp:-1,pass:0,ev:[]};const T0={body:100};const k0=pl.tough;pl.tough=(j,w)=>{if(j>1.6&&S.t-(A.lh||0)>.6){A.lh=S.t;let b=null,d=9;for(const c of O.city.traffic.concat(O.city.idle)){const q=H(c.x-pl.x,c.y-pl.y);if(q<d){d=q;b=c}}A.ev.push(['HIT',+j.toFixed(1),w,b&&{T:!!b.T,v:+(b.v||0).toFixed(1),da:+wr(b.a-pl.a).toFixed(2),ahead:+((b.x-pl.x)*Math.cos(pl.a)+(b.y-pl.y)*Math.sin(pl.a)).toFixed(1),why:b.why,turn:b.turn,stop:b.stop<99?+b.stop.toFixed(1):0,box:b.box},'me',+H(pl.vx,pl.vy).toFixed(1),A.un>0?'reversing':''])}k0(j,w)};
const along=(r,x,y)=>{let b=1e9,s=0;for(let k=1;k<r.p.length;k++){const[ax,ay]=r.p[k-1],dx=r.p[k][0]-ax,dy=r.p[k][1]-ay,l=dx*dx+dy*dy||1e-9,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/l)),d=H(x-ax-dx*t,y-ay-dy*t);if(d<b){b=d;s=r.c[k-1]+Math.sqrt(l)*t}}return{d:b,s}};
const at=(r,s)=>{let k=1;while(k<r.c.length-1&&r.c[k]<s)k++;const l=(r.c[k]-r.c[k-1])||1,t=Math.max(0,Math.min(1,(s-r.c[k-1])/l)),a=r.p[k-1],b=r.p[k];return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[1]-a[1],b[0]-a[0])]};
window.goal=()=>{if(G.pat){const h=R.Am.H;return A.hosp>=0?h[A.hosp]:h.reduce((a,b)=>H(a.x-pl.x,a.y-pl.y)<H(b.x-pl.x,b.y-pl.y)?a:b)}if(A.to&&G.calls.some(c=>c.p===A.to))return A.to;const L=G.calls.map(c=>[c,0,H(c.p.x-pl.x,c.p.y-pl.y)*1.6+Math.min(...c.p.to)*10]).sort((a,b)=>a[2]-b[2]);return A.to=(L[0]||[{p:null}])[0].p};
window.go3=n=>{for(let i=0;i<n&&S.mode==='amb';i++){const g=goal();if(!g){O.tick(.033);continue}
  if(A.g!==g||A.off>16){A.g=g;A.rt=road.find(pl.x,pl.y,g.x,g.y,true);const c=[0];for(let k=1;k<A.rt.p.length;k++)c.push(c[k-1]+H(A.rt.p[k][0]-A.rt.p[k-1][0],A.rt.p[k][1]-A.rt.p[k-1][1]));A.rt.c=c}
  const r=A.rt,q=along(r,pl.x,pl.y),v=H(pl.vx,pl.vy),L=r.c[r.c.length-1];A.off=q.d;const near=H(g.x-pl.x,g.y-pl.y);
  let vt=A.vm;if(near<(G.pat?14:11))vt=0;else if(near<70)vt=Math.min(vt,Math.sqrt(2*4.5*Math.max(.3,near-8))); 
  for(let d=2;d<40;d+=2){const b=Math.abs(wr(at(r,q.s+d+3)[2]-at(r,q.s+d-3)[2]));if(b>.25){const vb=5.6/Math.max(.35,b*.75);vt=Math.min(vt,Math.sqrt(vb*vb+2*4*Math.max(0,d-3)))}}
  // choose a side with room
  const Bs=[];const ad=(b,m)=>{if(Math.abs(b.x-pl.x)<50&&Math.abs(b.y-pl.y)<50&&!!b.tun===!!pl.tun&&Math.abs((b.z||0)-pl.z)<2)Bs.push([b.x,b.y,b.a,CAR[b.ty].l/2,CAR[b.ty].w,b.vx||0,b.vy||0])};for(const b of O.city.traffic)ad(b);for(const b of O.city.idle)if(b.ty<8)ad(b);for(const o of O.city.svc)for(const m of o.mods)ad(m);O.world.parked(pl.x,pl.y,34,(t,i,b)=>ad(b));for(const p of O.city.peds)if(H(p.x-pl.x,p.y-pl.y)<34)Bs.push([p.x,p.y,0,.5,.5,p.vx,p.vy]);
  let best=-1e9,bo=1.3,bc=99;const e=pl.road,hw=Math.max(1.2,(e?e.w/2:3)-1.0);for(const o of[1.3,0,-1.3,-2.6,2.6,-4,4]){if(Math.abs(o)>hw+.3)continue;let c=34;for(let d=2.5;d<34&&c>=34;d+=1.2){const p=at(r,q.s+d),x=p[0]+Math.sin(p[2])*o,y=p[1]-Math.cos(p[2])*o,t=d/Math.max(v,4);for(const b of Bs){const X=x-b[0]-b[5]*t*.8,Y=y-b[1]-b[6]*t*.8,ca=Math.cos(b[2]),sa=Math.sin(b[2]);if(Math.max(0,Math.abs(X*ca+Y*sa)-b[3])**2+Math.max(0,Math.abs(-X*sa+Y*ca)-b[4])**2<1.28**2){c=d;break}}}const w=c-Math.abs(o-1.0)*1.3-Math.abs(o-(A.o??1.3))*1.5;if(w>best){best=w;bo=o;bc=c}}
  A.o=bo;A.oo=(A.oo??1.3)+Math.max(-.11,Math.min(.11,bo-(A.oo??1.3)));if(bc<34)vt=Math.min(vt,Math.sqrt(2*4.2*Math.max(0,bc-5.5)));
  const p=at(r,q.s+5+v*.5),tx=p[0]+Math.sin(p[2])*A.oo,ty=p[1]-Math.cos(p[2])*A.oo,df=wr(Math.atan2(ty-pl.y,tx-pl.x)-pl.a);
  if(v<.4&&vt>.5||v<.4&&bc<34&&near>16)A.st++;else A.st=Math.max(0,A.st-3);if(A.st>75){A.nb=(A.nb||0)+1;A.un=50+(A.nb%4)*28;A.st=0;A.ev.push(['back',Math.round(pl.x),Math.round(pl.y),Math.round(G.t),+bc.toFixed(1),pl.road&&pl.road.w])}
  if(A.un-->0){K('KeyW',0);K('KeyS',1);K('KeyA',df<0);K('KeyD',df>0)}else{K('KeyA',df>.05);K('KeyD',df<-.05);K('KeyW',v<vt-.3);K('KeyS',v>vt+.6&&v>.3)}
  if(G.body!==T0.body){A.ev.push(['hit',Math.round(T0.body-G.body),Math.round(v*3.6),document.getElementById('toast').textContent.slice(0,30)]);T0.body=G.body}
  O.tick(.033);A.sum=(A.sum||0)+v*.033;A.tm=(A.tm||0)+.033}
  for(const c of['KeyW','KeyA','KeyS','KeyD'])K(c,0);return{mode:S.mode,t:+G.t.toFixed(0),pts:G.pts,n:G.done.length,body:+G.body.toFixed(0),x:Math.round(pl.x),y:Math.round(pl.y),v:+H(pl.vx,pl.vy).toFixed(1),pat:G.pat&&[G.pat.what,Math.round(G.pat.t),G.pat.T],calls:G.calls.map(c=>[Math.round(c.t),c.T,Math.round(H(c.p.x-pl.x,c.p.y-pl.y))]),avg:+(A.sum/A.tm).toFixed(1)}}}"""
def begin(p,w=1280,h=800,**k):
    b,pg,L=_s(p,w,h,**k);pg.evaluate("()=>OSLO_RACE.setName('Test')");pg.evaluate(ROUTER);pg.evaluate("()=>OSLO_RACE.Am.brief()");pg.wait_for_function("OSLO_RACE.Am.D&&OSLO.pl.car",timeout=20000,polling=100);load(pg);return b,pg,L
def go(pg):
    pg.evaluate("()=>{OSLO_RACE.Am.start();for(let i=0;i<110;i++)OSLO.tick(.033)}");pg.evaluate(AUTO)
if __name__=='__main__':
    from playwright.sync_api import sync_playwright
    vm=float(sys.argv[1]) if len(sys.argv)>1 else 15;ho=int(sys.argv[2]) if len(sys.argv)>2 else -1
    with sync_playwright() as p:
        b,pg,L=begin(p,900,700);go(pg);pg.evaluate(f"()=>{{A.vm={vm};A.hosp={ho}}}");t=time.time();k=0
        while time.time()-t<560:
            load(pg);r=pg.evaluate("()=>go3(150)");k+=1
            if k%8==0:print(round(time.time()-t),json.dumps(r),flush=True)
            if r['mode']!='amb':break
        print(json.dumps(pg.evaluate("()=>({why:OSLO_RACE.Am.G.why,late:OSLO_RACE.Am.G.late,ev:A.ev,done:OSLO_RACE.Am.G.done.map(c=>[c.what,c.at.n,c.got,Math.round(c.t),c.T])})"),ensure_ascii=False));print(pg.inner_text('#card')[:500]);print([l for l in L if 'WebSocket' not in l][:5]);b.close()
