// Builds the Oslo harbour ferry lines (B1, B2, B9) in data/transit.json from the map's water polygons and quay paths.
// Each boat lies in the water by the quay, and the whole hull is checked against land, jetties and buildings all the way.
// In the city the boat that comes in goes out again from the same berth; at the other quays each direction has its own where there is room.
// Run: node tools/city/ferries.js
const fs=require('fs'),vm=require('vm'),path=require('path'),D=path.join(__dirname,'../../');
const ctx=vm.createContext({console,Math,Float32Array,Uint8Array,Uint16Array,Uint32Array,Int32Array,atob:s=>Buffer.from(s,'base64').toString('binary')});
vm.runInContext(fs.readFileSync(D+'common.js','utf8')+'\n;this.b64=b64;this.Reader=Reader;this.parseRoads=parseRoads;',ctx);
const meta=JSON.parse(fs.readFileSync(D+'data/meta.json','utf8')),R=ctx.parseRoads(fs.readFileSync(D+'data/roads.json','utf8'),null);
const[X0,Y0,,,TS]=meta.grid,tiles=new Map();

// what is on the ground, in the order it is drawn, and the outlines of the buildings, which here are also houseboats and moored ships
function loadTile(ti,tj){
  const k=ti+','+tj;if(tiles.has(k))return tiles.get(k);const none={G:[],H:[]};
  const bf=D+'data/b'+(ti/3|0)+'_'+(tj/3|0)+'.json';if(!fs.existsSync(bf)){tiles.set(k,none);return none}
  const txt=new Map(JSON.parse(fs.readFileSync(bf,'utf8'))).get(ti+'_'+tj);if(!txt){tiles.set(k,none);return none}
  const r=new ctx.Reader(ctx.b64(txt)),ox=X0+ti*TS,oy=Y0+tj*TS,G=[],H=[];
  const ring=()=>{const a=[];for(let i=r.u();i--;){r.p();a.push(r.x/10+ox,r.y/10+oy)}return a},rings=()=>{const a=[];for(let q=r.u();q--;)a.push(ring());return a},skip=n=>{while(n-->0)r.u()},pts=(n,k=0)=>{while(n-->0){r.p();skip(k)}};
  const add=(L,R,m)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<R[0].length;i+=2){a=Math.min(a,R[0][i]);c=Math.max(c,R[0][i]);b=Math.min(b,R[0][i+1]);d=Math.max(d,R[0][i+1])}L.push({R,m,a,b,c,d})};
  for(let n=r.u();n--;){const m=r.c();if(m===9)r.u();add(G,rings(),m)}
  r.reset();for(let n=r.u();n--;){r.c();const roof=r.c();r.c();r.c();skip(3);const Q=rings();add(H,Q,0);
    if(roof===5){r.c();if(r.c())skip(6);else{skip(3*r.u());for(let q=r.u();q--;){r.u();for(let h=r.u();h--;)pts(r.u())}for(let q=r.u();q--;){pts(2);skip(2)}}pts(r.u(),4)}
    else if(roof===1){pts(r.u(),1);let t=0;for(const q of Q)t+=q.length/2;while(t--)skip(r.u()>>1)}else if(roof===2)r.c()}
  const o={G,H};tiles.set(k,o);return o}
function inPoly(rings,x,y){let c=false;for(const r of rings)for(let i=0,n=r.length,j=n-2;i<n;j=i,i+=2)if((r[i+1]>y)!==(r[j+1]>y)&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])c=!c;return c}
const hits=(q,x,y)=>x>=q.a&&x<=q.c&&y>=q.b&&y<=q.d&&inPoly(q.R,x,y);
// paths and jetties that cross the water
const SX=-4400,SY=-5000,SW=5800,SH=5900,SEA=new Uint8Array(SW*SH); // one square metre each: 0 not looked at, 1 water, 2 something else
for(const e of R.E){if(e.f&4)continue;const p=e.p,w=e.w/2+1;for(let k=3;k<p.length;k+=3){const dx=p[k]-p[k-3],dy=p[k+1]-p[k-2],l=Math.hypot(dx,dy);for(let s=0;s<=l;s+=.7)for(let o=-w;o<=w;o+=.7){const x=Math.round(p[k-3]+(dx*s-dy*o)/(l||1))-SX,y=Math.round(p[k-2]+(dy*s+dx*o)/(l||1))-SY;if(x>=0&&y>=0&&x<SW&&y<SH)SEA[y*SW+x]=2}}}
// a whole tile is filled at a time, row by row, which is much faster than asking every polygon about every metre
const filled=new Set();
function flood(ti,tj){const t=loadTile(ti,tj),ox=X0+ti*TS,oy=Y0+tj*TS,g=new Uint8Array(TS*TS).fill(2);
  const paint=(q,v)=>{for(let y=Math.max(oy,Math.ceil(q.b));y<=Math.min(oy+TS-1,q.d);y++){const C=[];for(const r of q.R)for(let i=0,n=r.length,j=n-2;i<n;j=i,i+=2)if((r[i+1]>y)!==(r[j+1]>y))C.push((r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i]);
    C.sort((a,b)=>a-b);for(let k=0;k+1<C.length;k+=2)for(let x=Math.max(ox,Math.ceil(C[k]));x<C[k+1]&&x<ox+TS;x++)g[(y-oy)*TS+x-ox]=v}};
  for(const q of t.G)paint(q,q.m===9?1:2);for(const q of t.H)paint(q,2);
  for(let y=0;y<TS;y++)for(let x=0;x<TS;x++){const u=x+ox-SX,v=y+oy-SY;if(u>=0&&v>=0&&u<SW&&v<SH&&!SEA[v*SW+u])SEA[v*SW+u]=g[y*TS+x]}}
const isWater=(x,y)=>{x=Math.round(x);y=Math.round(y);const u=x-SX,v=y-SY;if(u<0||v<0||u>=SW||v>=SH)return false;const k=v*SW+u;if(!SEA[k]){const a=Math.floor((x-X0)/TS),b=Math.floor((y-Y0)/TS),id=a+','+b;if(!filled.has(id)){filled.add(id);flood(a,b)}}return SEA[k]===1};

// 20 m raster of the harbour so routes stay well clear of every headland and island, keeping only the open fjord
const GX0=-4200,GY0=-4800,GS=20,GW=270,GH=275,W=new Uint8Array(GW*GH),CLR=new Uint8Array(GW*GH);
for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(isWater(GX0+i*GS,GY0+j*GS))W[j*GW+i]=1;
{const seen=new Uint8Array(GW*GH),s=(((-500-GY0)/GS|0)*GW)+((-1300-GX0)/GS|0),Q=[s];seen[s]=1;
  while(Q.length){const u=Q.pop(),ux=u%GW,uy=u/GW|0;for(const[dx,dy]of[[-1,0],[1,0],[0,-1],[0,1]]){const x=ux+dx,y=uy+dy,v=y*GW+x;if(x>=0&&y>=0&&x<GW&&y<GH&&W[v]&&!seen[v]){seen[v]=1;Q.push(v)}}}
  for(let k=0;k<W.length;k++)if(!seen[k])W[k]=0}
// open water has nothing at all in it, not even a moored boat between the points of the raster
const clear=new Uint8Array(GW*GH);for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){if(!W[j*GW+i])continue;let ok=1;for(let u=-10;u<10&&ok;u+=2)for(let v=-10;v<10&&ok;v+=2)if(!isWater(GX0+i*GS+u,GY0+j*GS+v))ok=0;clear[j*GW+i]=ok}
for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){if(!W[j*GW+i])continue;let c=clear[j*GW+i]?3:1;
  for(let r=1;r<=2&&c===3;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=i+dx,y=j+dy;if(x<0||y<0||x>=GW||y>=GH||!clear[y*GW+x])c=Math.min(c,r)}CLR[j*GW+i]=c}

function clearLine(ax,ay,bx,by,pad=14){
  const L=Math.hypot(bx-ax,by-ay),n=Math.max(2,Math.ceil(L/6));
  for(let i=1;i<n;i++){const t=i/n,x=ax+(bx-ax)*t,y=ay+(by-ay)*t;if(!isWater(x,y))return false;
    if(t>.08&&t<.92)for(let a=0;a<6.28;a+=1.57)if(!isWater(x+Math.cos(a)*pad,y+Math.sin(a)*pad))return false}
  return true}

// the square of open water that a boat at x, y can sail straight to
const cell=([x,y])=>{let bk=-1,bd=1e9;const ci=Math.round((x-GX0)/GS),cj=Math.round((y-GY0)/GS);
    for(let j=Math.max(0,cj-4);j<=Math.min(GH-1,cj+4);j++)for(let i=Math.max(0,ci-4);i<=Math.min(GW-1,ci+4);i++)if(W[j*GW+i]){const X=GX0+i*GS,Y=GY0+j*GS,d=Math.hypot(X-x,Y-y)-CLR[j*GW+i]*4;if(d<bd&&clearLine(x,y,X,Y,5)){bd=d;bk=j*GW+i}}return bk};
const OUT=24;
function pier(name,cx,cy,rad){
  const L=[];for(const e of R.E){if(e.f&4)continue;for(let k=0;k<e.p.length;k+=3){const x=e.p[k],y=e.p[k+1],sc=Math.hypot(x-cx,y-cy);if(sc<=rad)L.push({sc,q:[Math.round(x*10)/10,Math.round(y*10)/10]})}}
  L.sort((a,b)=>a.sc-b.sc);for(const{q}of L){const B=berths(q);if(B.some(open))return{name,q,B}}throw new Error('No pier found for '+name)}

const on=(name,...q)=>({name,q,B:berths(q)});
// ---------- berths. The boat is 21 by 6.4 metres
const LEN=21,HALF=3.2;
const hull=(x,y,a,m=.8,fore=0)=>{const c=Math.cos(a),s=Math.sin(a),l=LEN/2+m,w=HALF+m;for(let u=-l-fore;u<=l+fore+.01;u+=(2*(l+fore))/Math.ceil((l+fore)*2/1.5))for(let v=-w;v<=w+.01;v+=w/2)if(!isWater(x+u*c-v*s,y+u*s+v*c))return false;return true};
// places to lie near a quay, the best first: close to the quay point, with land along one side and room to sail in and out
function berths(q){
  const L=[];for(let dx=-42;dx<=42;dx+=2)for(let dy=-42;dy<=42;dy+=2){const x=q[0]+dx,y=q[1]+dy;if(Math.hypot(dx,dy)>42||!isWater(x,y))continue;
    for(let i=0;i<18;i++){const a=i*Math.PI/18,c=Math.cos(a),s=Math.sin(a);if(!isWater(x+9*c,y+9*s)||!isWater(x-9*c,y-9*s)||!hull(x,y,a,.8,12))continue;
      if(![-1,1].every(k=>cell([x+k*c*OUT,y+k*s*OUT])>=0))continue;
      let side=0;for(const k of[-1,1]){let n=0;for(const u of[-7,0,7])for(const w of[2,3.5,5])if(!isWater(x+u*c-k*(HALF+w)*s,y+u*s+k*(HALF+w)*c)){n++;break}side=Math.max(side,n)}
      const u=Math.abs(-dx*c-dy*s),v=Math.abs(dx*s-dy*c),gap=Math.hypot(Math.max(0,u-LEN/2),Math.max(0,v-HALF));if(gap>30)continue;
      L.push({x,y,a,cost:gap+(3-side)*9})}}
  // berths almost on top of each other are the same choice
  const o=[];for(const b of L.sort((a,b)=>a.cost-b.cost))if(o.length<50&&o.every(q=>Math.hypot(q.x-b.x,q.y-b.y)>5||Math.abs(Math.sin(q.a-b.a))>.3))o.push(b);return o}
const apart=(p,q)=>{const pts=b=>{const o=[];for(let u=-10.5;u<=10.5;u+=3)for(const v of[-HALF,0,HALF])o.push([b.x+u*Math.cos(b.a)-v*Math.sin(b.a),b.y+u*Math.sin(b.a)+v*Math.cos(b.a)]);return o};return!pts(p).some(([x,y])=>{const dx=x-q.x,dy=y-q.y,c=Math.cos(q.a),s=Math.sin(q.a);return Math.abs(dx*c+dy*s)<11.5&&Math.abs(dy*c-dx*s)<HALF+.8})};
const used=[];
// a free berth, or, where the quay is full, one that is in use already: then the clock below keeps the boats apart
function berth(S,mine){const b=S.B.find(b=>used.every(o=>apart(b,o))&&open(b))||mine||S.last;if(!b)throw new Error('No free berth at '+S.name);if(!used.includes(b))used.push(b);return S.last=b}


// ---------- sailing from berth to berth with room to turn: a search over place and heading, led by the distance over open water
const TURN=12,STEP=5,NA=32,reach=new Map(),two=Math.PI*2,norm=a=>((a%two)+two)%two;
function away(x,y){ // metres to a berth from every 20 m square, a little longer near land
  const key=x+','+y;let g=reach.get(key);if(g)return g;g=new Float32Array(GW*GH).fill(1e9);const s=cell([x,y]),B=[[s]];g[s]=0;
  for(let d=0;d<B.length;d++)for(const u of B[d]||[]){if(Math.floor(g[u]/GS)!==d)continue;const ux=u%GW,uy=u/GW|0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const X=ux+i,Y=uy+j,v=Y*GW+X;if(!i&&!j||X<0||Y<0||X>=GW||Y>=GH||!W[v])continue;const n=g[u]+Math.hypot(i,j)*GS*(CLR[v]>2?1:CLR[v]>1?1.2:1.7);if(n<g[v]-.01){g[v]=n;(B[Math.floor(n/GS)]??=[]).push(v)}}}
  reach.set(key,g);return g}
const sq=(x,y)=>Math.round((y-GY0)/GS)*GW+Math.round((x-GX0)/GS);
// close to land the middle of the square may be dry, so ask the ones around it too
const near=(g,x,y)=>{const k=sq(x,y);let m=g[k];if(m>1e8)for(const d of[-1,1,-GW,GW,-GW-1,-GW+1,GW-1,GW+1])m=Math.min(m,g[k+d]+GS*1.4);return m};
// room for the boat; in a turn it cuts the corner by almost two metres and needs more
const fits=(x,y,h,r=4,side=0)=>{if(CLR[sq(x,y)]>=3)return true;const c=Math.cos(h),s=Math.sin(h);for(const d of[-9,-4.5,0,4.5,9]){const X=x+c*d,Y=y+s*d;if(!isWater(X,Y))return false;for(let a=0;a<6.2;a+=.785)if(!isWater(X+Math.cos(a)*r,Y+Math.sin(a)*r))return false}return hull(x,y,h,.7)&&(!side||hull(x-s*side*1.8,y+c*side*1.8,h,.7))};
// the shortest way between two places and headings that never turns more sharply than TURN
function dubins(p,q){
  const dx=(q.x-p.x)/TURN,dy=(q.y-p.y)/TURN,D=Math.hypot(dx,dy),t=Math.atan2(dy,dx),a=norm(p.h-t),b=norm(q.h-t),sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b),cab=Math.cos(a-b),O=[];
  let k=2+D*D-2*cab+2*D*(sa-sb);if(k>=0){const m=Math.atan2(cb-ca,D+sa-sb);O.push([1,norm(m-a),Math.sqrt(k),norm(b-m),1])}
  k=2+D*D-2*cab+2*D*(sb-sa);if(k>=0){const m=Math.atan2(ca-cb,D-sa+sb);O.push([-1,norm(a-m),Math.sqrt(k),norm(m-b),-1])}
  k=-2+D*D+2*cab+2*D*(sa+sb);if(k>=0){const r=Math.sqrt(k),m=Math.atan2(-ca-cb,D+sa+sb)-Math.atan2(-2,r);O.push([1,norm(m-a),r,norm(m-b),-1])}
  k=-2+D*D+2*cab-2*D*(sa+sb);if(k>=0){const r=Math.sqrt(k),m=Math.atan2(ca+cb,D-sa-sb)-Math.atan2(2,r);O.push([-1,norm(a-m),r,norm(b-m),1])}
  return O.map(o=>({o,L:(o[1]+o[2]+o[3])*TURN})).sort((a,b)=>a.L-b.L).map(({o,L})=>{const P=[];let x=p.x,y=p.y,h=p.h;for(const[w,l]of[[o[0],o[1]],[0,o[2]],[o[4],o[3]]]){const n=Math.ceil(l*TURN/3);for(let i=0;i<n;i++){const d=l*TURN/n,g=h+w*d/TURN/2;x+=Math.cos(g)*d;y+=Math.sin(g)*d;h+=w*d/TURN;P.push({x,y,h})}}return{P,L}})}
// can a boat lying here get out into open water, whichever way it points? Coming in is the same way backwards
let sea=null;
function open(b){
  if(b.ok!==undefined)return b.ok;if(!sea){sea=new Float32Array(GW*GH).fill(1e9);const Q=[];for(let k=0;k<GW*GH;k++)if(CLR[k]>=3){sea[k]=0;Q.push(k)}for(let i=0;i<Q.length;i++){const u=Q[i],x=u%GW;for(const v of[x?u-1:-1,x<GW-1?u+1:-1,u-GW,u+GW])if(v>=0&&v<GW*GH&&W[v]&&sea[v]>1e8){sea[v]=sea[u]+GS;Q.push(v)}}}
  b.out=[b.a,b.a+Math.PI].map(h=>{const Q=[{x:b.x+Math.cos(h)*12,y:b.y+Math.sin(h)*12,h,f:0,g:0}],shut=new Set();
    for(let n=0;Q.length&&n<1500;n++){let i=0;for(let k=1;k<Q.length;k++)if(Q[k].f<Q[i].f)i=k;const u=Q[i];Q[i]=Q.at(-1);Q.pop();if(sea[sq(u.x,u.y)]===0){const P=[];for(let k=u;k;k=k.up)P.push(k);return P.reverse()}
      const id=(Math.round(u.x/5)*4000+Math.round(u.y/5))*NA+Math.round(norm(u.h)/two*NA)%NA;if(shut.has(id))continue;shut.add(id);
      for(const w of[-1,-.5,0,.5,1]){const e=w*STEP/TURN,x=u.x+Math.cos(u.h+e/2)*STEP,y=u.y+Math.sin(u.h+e/2)*STEP;if(fits(x,y,u.h+e,w?5.2:4.2,w)&&near(sea,x,y)<1e8)Q.push({x,y,h:u.h+e,g:u.g+STEP,f:u.g+STEP+near(sea,x,y)*1.2,up:u})}}return null});return b.ok=b.out.every(Boolean)}
const legs=new Map();
function leg(b,h,c,g){
  const key=[b.x,b.y,h,c.x,c.y,g].join();if(legs.has(key))return legs.get(key);
  const off=(b,h)=>b.out[Math.cos(h-b.a)>0?0:1],A=off(b,h),Z=off(c,g+Math.PI).map(z=>({...z,h:z.h+Math.PI})).reverse(),{x,y,h:h0}=A.at(-1),p={x,y,h:h0},q=Z[0],far=away(q.x,q.y),Q=[],shut=new Set();
  const put=o=>{let i=Q.length;Q.push(o);while(i){const m=(i-1)>>1;if(Q[m].f<=Q[i].f)break;[Q[m],Q[i]]=[Q[i],Q[m]];i=m}},take=()=>{const r=Q[0],e=Q.pop();if(Q.length){Q[0]=e;let i=0;for(;;){let m=i;for(const c of[2*i+1,2*i+2])if(c<Q.length&&Q[c].f<Q[m].f)m=c;if(m===i)break;[Q[m],Q[i]]=[Q[i],Q[m]];i=m}}return r};
  let r=null;put({...p,g:0,f:0,w:0,n:0});
  for(let n=0;Q.length&&n<600000;n++){const u=take(),id=(Math.round(u.x/5)*4000+Math.round(u.y/5))*NA+Math.round(norm(u.h)/two*NA)%NA;if(shut.has(id))continue;shut.add(id);
    const D=Math.hypot(u.x-q.x,u.y-q.y);if(D<60||D<260&&u.n%4===0||u.n%25===0){const d=dubins(u,q).find(d=>d.L<D*2.2+170&&d.P.every(z=>fits(z.x,z.y,z.h,5.2)));if(d){const P=[];for(let k=u;k;k=k.up)P.push(k);r={w:[...A,...P.reverse().slice(1),...d.P,...Z.slice(1)],cost:u.g+d.L+(A.length+Z.length)*STEP};break}}
    const wide=CLR[sq(u.x,u.y)]>=3&&far[sq(u.x,u.y)]>200?3:1;
    for(const w of[0,-1,-.5,.5,1]){const d=STEP*wide,e=w*d/TURN/wide,h2=u.h+e,x=u.x+Math.cos(u.h+e/2)*d,y=u.y+Math.sin(u.h+e/2)*d;if(!fits(x,y,h2,w?5.2:4.2,w))continue;const m=near(far,x,y);if(!(m<1e8))continue;
      const g=u.g+d*(1+Math.abs(w)*.08+(w!==u.w?.04:0));put({x,y,h:h2,w,g,n:u.n+1,f:g+m*1.15,up:u})}}
  legs.set(key,r);return r}
const at=(b,h,d)=>[b.x+Math.cos(h)*d,b.y+Math.sin(h)*d];
function headings(B,end){let S=[0,Math.PI].map(k=>({h:B[0].a+k,cost:0,way:[B[0].a+k]}));
  for(let i=1;i<B.length;i++)S=[0,Math.PI].map(k=>{const g=B[i].a+k;let best=null;for(const s of S){if(!s)continue;const l=leg(B[i-1],s.h,B[i],g);if(l&&(!best||s.cost+l.cost<best.cost))best={h:g,cost:s.cost+l.cost,way:[...s.way,g]}}return best});
  if(end!==undefined)S=S.filter(s=>s&&Math.cos(s.h-end)>.9);const b=S.filter(Boolean).sort((a,b)=>a.cost-b.cost)[0];if(!b)throw new Error('No way through the berths: '+JSON.stringify(B.map(b=>[b.x,b.y])));return b.way}
// the boat's middle is LEN/2 behind the point that follows the line, as in mods() in transit.js
function makeLine(r,stops,B,way){
  const P=[],pin=[],mid=[],add=([x,y],p)=>{const l=P.at(-1);if(l&&!p&&!pin.at(-1)){const n=Math.floor(Math.hypot(x-l[0],y-l[1])/4);for(let i=1;i<n;i++){P.push([l[0]+(x-l[0])*i/n,l[1]+(y-l[1])*i/n]);pin.push(false)}}P.push([x,y]);pin.push(p)};
  B.forEach((b,i)=>{const h=way[i];if(i)for(const q of leg(B[i-1],way[i-1],b,h).w.slice(1,-1))add([q.x,q.y],false);
    add(at(b,h,-LEN/2-2),true);add(at(b,h,0),true);add(at(b,h,LEN/2+2),true);mid.push(P.length-1)});
  // take out the small wriggles from the search
  for(let n=0;n<6;n++)for(let k=1;k<P.length-1;k++){if(pin[k])continue;const x=P[k][0]*.5+(P[k-1][0]+P[k+1][0])/4,y=P[k][1]*.5+(P[k-1][1]+P[k+1][1])/4;if(fits(x,y,Math.atan2(P[k+1][1]-P[k-1][1],P[k+1][0]-P[k-1][0]),5.2))P[k]=[x,y]}
  // keep to the right, so that boats pass each other, wherever there is room for it
  {const n=P.length,A=P.map((_,k)=>{const a=P[Math.max(0,k-1)],b=P[Math.min(n-1,k+1)];return Math.atan2(b[1]-a[1],b[0]-a[0])}),R=(k,d)=>[P[k][0]+Math.sin(A[k])*d,P[k][1]-Math.cos(A[k])*d];
    let o=P.map((_,k)=>pin[k]||![3.5,7].every(d=>fits(...R(k,d),A[k],5.2))?0:7);const W=(k,f)=>{const L=[];for(let i=-9;i<=9;i++)L.push(o[Math.min(n-1,Math.max(0,k+i))]);return f(L)};
    o=o.map((_,k)=>W(k,L=>Math.min(...L)));for(let i=0;i<2;i++)o=o.map((v,k)=>pin[k]?0:W(k,L=>L.reduce((a,b)=>a+b)/L.length));P.forEach((_,k)=>{o[k]=R(k,pin[k]?0:o[k])});o.forEach((q,k)=>{P[k]=q})}
  // fewer points where the line is straight, but never more than 40 m apart
  const keep=[0],stop=new Set(mid);for(let i=0;i<P.length-1;){let j=i+1;for(let q=i+2;q<P.length&&!stop.has(q-1);q++){const[a,b]=P[i],[c,d]=P[q],l=Math.hypot(c-a,d-b);if(l>40)break;let ok=true;for(let m=i+1;m<q&&ok;m++)ok=Math.abs((P[m][0]-a)*(d-b)-(P[m][1]-b)*(c-a))/(l||1)<.12;if(!ok)break;j=q}keep.push(j);i=j}
  const p=[],st=[];let px=0,py=0,L=0;keep.forEach((k,i)=>{const x=Math.round(P[k][0]*10),y=Math.round(P[k][1]*10);if(i)L+=Math.hypot(x-px,y-py)/10;p.push(x-px,y-py);px=x;py=y;const n=mid.indexOf(k);if(n>=0)st.push([Math.round((L-2)*10)/10,stops[n].name,...stops[n].q])});
  return{m:'f',r,to:stops.at(-1).name,p,z:0,u:0,st,ph:0}}

const P={
  aker:pier('Aker brygge',-1255,-20,180),
  // not on the long piers in front of the City Hall: the terrain has them at sea level, so the game shows water there
  radhus:on('Rådhusbrygge',-1170.9,61.3),akers:on('Akershusstranda',-872,-60),
  vippe:pier('Vippetangen',-530,-760,180),
  hoved:pier('Hovedøya',-950,-1450,420),
  // the map has no streets on this island, so the point is given: where the path comes down to the headland on the north side
  bleik:on('Bleikøya',-600,-2212),
  lindO:pier('Lindøya øst',-1680,-2200,350),
  lindV:pier('Lindøya vest',-2280,-2290,240),
  gress:pier('Gressholmen',-1460,-3980,320),
  lang:pier('Langøyene',220,-4040,320),
  dronn:pier('Dronningen',-2620,130,320),
  bygdoy:pier('Bygdøynes',-2825,-740,420),
};
// ---------- the same boats as in the game, to check the lines and set the clock
vm.runInContext(fs.readFileSync(D+'sim.js','utf8')+'\n;'+fs.readFileSync(D+'transit.js','utf8')+'\n;this.Transit=Transit;',ctx);
const T=JSON.parse(fs.readFileSync(D+'data/transit.json','utf8'));
T.pv.f=[8.2,0.75,16,240];const[,,DW,H]=T.pv.f;
const lines=[],routes=[
  ['B1',[P.aker,P.vippe,P.hoved,P.bleik,P.gress,P.lang]],
  ['B2',[P.radhus,P.hoved,P.lindO,P.lindV,P.gress]],
  ['B9',[P.akers,P.dronn,P.bygdoy]],
];
// in the city the boat that comes in is the one that goes out again, from the same berth
const home=routes.map(([,S])=>S[0].last||berth(S[0])),there=routes.map(([,S],i)=>[home[i],...S.slice(1).map(s=>berth(s))]);
routes.forEach(([r,S],i)=>{const back=[home[i],...S.slice(1).map((s,k)=>berth(s,there[i][k+1]))].reverse(),R=[...S].reverse(),a=headings(there[i]),b=headings(back,a[0]);lines.push(makeLine(r,S,there[i],a),makeLine(r,R,back,b))});
// the map is read in whole metres here, so half a metre is as exact as this can be
const M=new ctx.Transit({...T,lines},null),bad=[];
for(const l of M.L){const L=l.c[l.c.length-1];for(let s=l.st[0].s;s<=l.st.at(-1).s;s+=1.5){const m=M.mods(l,{s})[0];if(!hull(m.x,m.y,m.a,-.5)){bad.push(l.r+' to '+l.to+' touches something at '+Math.round(m.x)+', '+Math.round(m.y));s+=30}}
  for(let s=l.st[0].s+2,p=M.mods(l,{s:s-2})[0].a;s<=L-2;s+=2){const a=M.mods(l,{s})[0].a,d=Math.abs(Math.atan2(Math.sin(a-p),Math.cos(a-p)));if(d>.35){bad.push(l.r+' to '+l.to+' swings round at '+Math.round(s)+' m');s+=30}p=a}}
// where every boat is during one round of the timetable, for a given start
const round=l=>{const o=[];for(let t=0;t<H;t+=2){const a=[];for(let k=0;k*H+t<=l.A.at(-1)+DW;k++){const m=M.mods(l,M.where({...l,ph:0},0,k*H+t))[0];a.push({x:m.x,y:m.y,a:m.a})}o.push(a)}return o},O=M.L.map(round),n=H/2;
const table=new Map(),clash=(i,p,j,q)=>{const k=i*10+j;let T=table.get(k);if(!T){T=new Uint16Array(n);for(let d=0;d<n;d++)for(let t=0;t<n;t++)for(const a of O[i][t])for(const b of O[j][(t+d)%n])if(Math.abs(a.x-b.x)<LEN+2&&Math.abs(a.y-b.y)<LEN+2&&!apart(a,b))T[d]++;table.set(k,T)}return T[(p-q+2*n)%n]};
// the first line leaves at any time; a boat may be away from its berth in the city for up to 100 seconds before it goes out again
const slots=routes.map((_,i)=>{const f=2*i,o=[];for(let lay=0;lay<50;lay++)for(let p=0;p<(i?n:1);p++){const e=(((p-lay-Math.round((M.L[f+1].A.at(-1)+DW)/2))%n)+n)%n;o.push({p,e,lay,c:clash(f,p,f+1,e)})}return o.sort((a,b)=>a.c-b.c||a.lay-b.lay)});
const both=(i,a,j,b)=>clash(2*i,a.p,2*j,b.p)+clash(2*i,a.p,2*j+1,b.e)+clash(2*i+1,a.e,2*j,b.p)+clash(2*i+1,a.e,2*j+1,b.e);
let left=1e9,pick=null;for(const a of slots[0]){for(const b of slots[1]){if(a.c+b.c>=left)break;const c=a.c+b.c+both(0,a,1,b);if(c>=left)continue;for(const d of slots[2]){if(c+d.c>=left)break;const e=c+d.c+both(0,a,2,d)+both(1,b,2,d);if(e<left){left=e;pick=[a,b,d]}if(!left||c>=left)break}if(!left)break}if(!left)break}
pick.forEach((b,i)=>{lines[2*i].ph=b.p*2;lines[2*i+1].ph=Math.round((((b.p*2-b.lay*2-M.L[2*i+1].A.at(-1)-DW)%H+H)%H)*10)/10});
if(left)console.log('Boats brush past each other for '+left*2+' seconds each round');
if(left>4)bad.push('boats meet in the same place for '+left*2+' seconds each round');
for(const l of M.L)console.log(l.r,'to',l.to+':',Math.round(l.c.at(-1)),'m,',Math.round((l.A.at(-1)+DW)/60*10)/10,'min, starts at',lines[l.i].ph);
if(bad.length){console.error(bad.join('\n'));process.exit(1)}
T.lines=T.lines.filter(l=>l.m!=='f').concat(lines);
fs.writeFileSync(D+'data/transit.json',JSON.stringify(T));
console.log('Added',lines.length,'ferry lines across',Object.keys(P).length,'quays');
