// Builds the Oslo harbour ferry lines (B1, B2, B9) in data/transit.json from the map's water polygons and quay paths.
// Run: node tools/city/ferries.js
const fs=require('fs'),vm=require('vm'),path=require('path'),D=path.join(__dirname,'../../');
const ctx=vm.createContext({console,Math,Float32Array,Uint8Array,Uint16Array,Uint32Array,Int32Array,atob:s=>Buffer.from(s,'base64').toString('binary')});
vm.runInContext(fs.readFileSync(D+'common.js','utf8')+'\n;this.b64=b64;this.Reader=Reader;this.parseRoads=parseRoads;',ctx);
const meta=JSON.parse(fs.readFileSync(D+'data/meta.json','utf8')),R=ctx.parseRoads(fs.readFileSync(D+'data/roads.json','utf8'),null);
const[X0,Y0,,,TS]=meta.grid,tiles=new Map();

function loadTile(ti,tj){
  const k=ti+','+tj;if(tiles.has(k))return tiles.get(k);
  const bf=D+'data/b'+(ti/3|0)+'_'+(tj/3|0)+'.json';if(!fs.existsSync(bf)){tiles.set(k,[]);return[]}
  const txt=new Map(JSON.parse(fs.readFileSync(bf,'utf8'))).get(ti+'_'+tj);if(!txt){tiles.set(k,[]);return[]}
  const r=new ctx.Reader(ctx.b64(txt)),ox=X0+ti*TS,oy=Y0+tj*TS,polys=[];
  for(let n=r.u();n--;){const mat=r.c();if(mat===9)r.u();const rings=[];for(let q=r.u();q--;){const m=r.u(),a=[];for(let i=0;i<m;i++){r.p();a.push(r.x/10+ox,r.y/10+oy)}rings.push(a)}if(mat===9)polys.push(rings)}
  tiles.set(k,polys);return polys}
function inPoly(rings,x,y){let c=false;for(const r of rings)for(let i=0,n=r.length,j=n-2;i<n;j=i,i+=2)if((r[i+1]>y)!==(r[j+1]>y)&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])c=!c;return c}
const isWater=(x,y)=>loadTile(Math.floor((x-X0)/TS),Math.floor((y-Y0)/TS)).some(r=>inPoly(r,x,y));

// 20 m raster of the harbour so routes stay well clear of every headland and island, keeping only the open fjord
const GX0=-4200,GY0=-4800,GS=20,GW=270,GH=275,W=new Uint8Array(GW*GH),CLR=new Uint8Array(GW*GH);
for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(isWater(GX0+i*GS,GY0+j*GS))W[j*GW+i]=1;
{const seen=new Uint8Array(GW*GH),s=(((-500-GY0)/GS|0)*GW)+((-1300-GX0)/GS|0),Q=[s];seen[s]=1;
  while(Q.length){const u=Q.pop(),ux=u%GW,uy=u/GW|0;for(const[dx,dy]of[[-1,0],[1,0],[0,-1],[0,1]]){const x=ux+dx,y=uy+dy,v=y*GW+x;if(x>=0&&y>=0&&x<GW&&y<GH&&W[v]&&!seen[v]){seen[v]=1;Q.push(v)}}}
  for(let k=0;k<W.length;k++)if(!seen[k])W[k]=0}
for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){if(!W[j*GW+i])continue;let c=3;
  for(let r=1;r<=2&&c===3;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=i+dx,y=j+dy;if(x<0||y<0||x>=GW||y>=GH||!W[y*GW+x])c=Math.min(c,r)}CLR[j*GW+i]=c}
const inFjord=(x,y)=>{const i=Math.round((x-GX0)/GS),j=Math.round((y-GY0)/GS);return i>=0&&j>=0&&i<GW&&j<GH&&W[j*GW+i]===1};

function pier(name,cx,cy,rad){
  let best=null;
  for(const e of R.E){if(e.f&4)continue;for(let k=0;k<e.p.length;k+=3){const x=e.p[k],y=e.p[k+1];if(Math.hypot(x-cx,y-cy)>rad||isWater(x,y))continue;
    for(let a=0;a<Math.PI*2;a+=Math.PI/12){const wx=x+Math.cos(a)*16,wy=y+Math.sin(a)*16,wx2=x+Math.cos(a)*34,wy2=y+Math.sin(a)*34;
      if(isWater(wx,wy)&&isWater(wx2,wy2)&&inFjord(wx2,wy2)&&!isWater(x-Math.cos(a)*3,y-Math.sin(a)*3)){const sc=Math.hypot(x-cx,y-cy);if(!best||sc<best.sc)best={sc,name,q:[Math.round(x*10)/10,Math.round(y*10)/10],w:[Math.round(wx*10)/10,Math.round(wy*10)/10]}}}}}
  if(!best)throw new Error('No pier found for '+name);return best}

const P={
  aker:pier('Aker brygge',-1255,-20,180),
  radhus:pier('Rådhusbrygge',-1070,40,180),
  vippe:pier('Vippetangen',-530,-760,180),
  hoved:pier('Hovedøya',-950,-1450,420),
  bleik:pier('Bleikøya',60,-2360,360),
  lindO:pier('Lindøya øst',-1680,-2200,350),
  lindV:pier('Lindøya vest',-2280,-2290,240),
  gress:pier('Gressholmen',-1460,-3980,320),
  lang:pier('Langøyene',220,-4040,320),
  dronn:pier('Dronningen',-2620,130,320),
  bygdoy:pier('Bygdøynes',-2825,-740,420),
};

function clearLine(ax,ay,bx,by,pad=14){
  const L=Math.hypot(bx-ax,by-ay),n=Math.max(2,Math.ceil(L/6));
  for(let i=1;i<n;i++){const t=i/n,x=ax+(bx-ax)*t,y=ay+(by-ay)*t;if(!isWater(x,y))return false;
    if(t>.08&&t<.92)for(let a=0;a<6.28;a+=1.57)if(!isWater(x+Math.cos(a)*pad,y+Math.sin(a)*pad))return false}
  return true}

function waterPath(a,b){
  const cell=([x,y])=>{let bi=0,bj=0,bd=1e9;const ci=Math.round((x-GX0)/GS),cj=Math.round((y-GY0)/GS);
    for(let j=Math.max(0,cj-4);j<=Math.min(GH-1,cj+4);j++)for(let i=Math.max(0,ci-4);i<=Math.min(GW-1,ci+4);i++)if(W[j*GW+i]){const d=Math.hypot(GX0+i*GS-x,GY0+j*GS-y)-(CLR[j*GW+i]*4);if(d<bd){bd=d;bi=i;bj=j}}return bj*GW+bi};
  const s=cell(a),goal=cell(b),gx=goal%GW,gy=goal/GW|0,g=new Float32Array(GW*GH).fill(1e9),pre=new Int32Array(GW*GH).fill(-1),open=new Set([s]);g[s]=0;
  const dirs=[[-1,0,1],[1,0,1],[0,-1,1],[0,1,1],[-1,-1,1.414],[1,-1,1.414],[-1,1,1.414],[1,1,1.414]];
  while(open.size){
    let u=-1,bf=1e9;for(const k of open){const f=g[k]+Math.hypot((k%GW)-gx,(k/GW|0)-gy);if(f<bf){bf=f;u=k}}
    if(u===goal)break;open.delete(u);const ux=u%GW,uy=u/GW|0;
    for(const[dx,dy,len]of dirs){const x=ux+dx,y=uy+dy;if(x<0||y<0||x>=GW||y>=GH)continue;const v=y*GW+x;if(!W[v])continue;
      const pen=CLR[v]>=3?1:CLR[v]===2?1.35:2.4,ng=g[u]+len*pen;if(ng<g[v]){g[v]=ng;pre[v]=u;open.add(v)}}}
  if(pre[goal]<0&&s!==goal)throw new Error('No water path');
  const raw=[b];for(let cur=goal;cur>=0;cur=pre[cur]){raw.push([GX0+(cur%GW)*GS,GY0+(cur/GW|0)*GS]);if(cur===s)break}raw.push(a);raw.reverse();
  // string-pull in open water
  const pull=[raw[0]];let i=0;while(i<raw.length-1){let j=raw.length-1;while(j>i+1&&!clearLine(raw[i][0],raw[i][1],raw[j][0],raw[j][1],16))j--;pull.push(raw[j]);i=j}
  // gentle corner rounding if the chord stays in open water
  let pts=pull;for(let pass=0;pass<2;pass++){const nx=[pts[0]];for(let k=1;k<pts.length-1;k++){const p0=pts[k-1],p1=pts[k],p2=pts[k+1],
    q1=[p1[0]*.75+p0[0]*.25,p1[1]*.75+p0[1]*.25],q2=[p1[0]*.75+p2[0]*.25,p1[1]*.75+p2[1]*.25];
    if(clearLine(q1[0],q1[1],q2[0],q2[1],12))nx.push(q1,q2);else nx.push(p1)}nx.push(pts.at(-1));pts=nx}
  return pts}

function makeLine(r,stops,ph){
  const pts=[stops[0].w],st=[[0,stops[0].name,stops[0].q[0],stops[0].q[1]]];let L=0;
  const pushPt=([x,y])=>{const last=pts.at(-1),D=Math.hypot(x-last[0],y-last[1]);if(D<.5)return;const n=Math.max(1,Math.ceil(D/42));
    for(let i=1;i<=n;i++){const nx=last[0]+(x-last[0])*i/n,ny=last[1]+(y-last[1])*i/n;L+=Math.hypot(nx-pts.at(-1)[0],ny-pts.at(-1)[1]);pts.push([nx,ny])}};
  for(let i=1;i<stops.length;i++){const seg=waterPath(stops[i-1].w,stops[i].w);for(let k=1;k<seg.length;k++)pushPt(seg[k]);st.push([Math.round(L*10)/10,stops[i].name,stops[i].q[0],stops[i].q[1]])}
  const p=[];let px=0,py=0;for(const[x,y]of pts){const ix=Math.round(x*10),iy=Math.round(y*10);p.push(ix-px,iy-py);px=ix;py=iy}
  return{m:'f',r,to:stops.at(-1).name,p,z:0,u:0,st,ph}}

const T=JSON.parse(fs.readFileSync(D+'data/transit.json','utf8'));
T.pv.f=[8.2,0.75,16,240];
T.lines=T.lines.filter(l=>l.m!=='f');
const routes=[
  ['B1',[P.aker,P.vippe,P.hoved,P.bleik,P.gress,P.lang],20,140],
  ['B2',[P.radhus,P.hoved,P.lindO,P.lindV,P.gress],80,200],
  ['B9',[P.radhus,P.dronn,P.bygdoy],40,160],
];
for(const[r,S,p0,p1]of routes){T.lines.push(makeLine(r,S,p0),makeLine(r,[...S].reverse(),p1))}
fs.writeFileSync(D+'data/transit.json',JSON.stringify(T));
console.log('Added',routes.length*2,'ferry lines across',Object.keys(P).length,'quays');
