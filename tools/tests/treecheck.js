// every tree in the city against every street, rail, path and bridge: node tools/tests/treecheck.js [dir] [tiles] [out.json]
const fs=require('fs'),vm=require('vm'),path=require('path'),D=process.argv[2]?path.resolve(process.argv[2])+path.sep:path.join(__dirname,'../../');
let last;const ctx={console,Math,performance,atob,setTimeout,postMessage:o=>{last=o}};ctx.self=ctx;ctx.importScripts=(...f)=>f.forEach(x=>vm.runInContext(fs.readFileSync(path.join(D,x),'utf8'),ctx,{filename:x}));vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(D,'worker.js'),'utf8'),ctx,{filename:'worker.js'});
const J=f=>JSON.parse(fs.readFileSync(path.join(D,'data',f),'utf8')),meta=J('meta.json');const say=o=>{ctx.onmessage({data:o});if(last&&last.err)throw last.err};
say({rough:{d:new Uint16Array(700*600).fill(550),nx:700,ny:600,s:32}});try{say({extra:[...J('extra.json'),...J('holmenkollen.json')]})}catch(e){}
say({homes:J('homes.json')});say({roads:fs.readFileSync(path.join(D,'data','roads.json'),'utf8'),cyc:J('cycle.json'),pal:meta.pal,grid:meta.grid});
const R=vm.runInContext('R',ctx),G=meta.grid;const CELL=50,gr=new Map(),add=(s)=>{for(let y=Math.floor((Math.min(s.ay,s.by)-s.h-9)/CELL);y<=Math.floor((Math.max(s.ay,s.by)+s.h+9)/CELL);y++)for(let x=Math.floor((Math.min(s.ax,s.bx)-s.h-9)/CELL);x<=Math.floor((Math.max(s.ax,s.bx)+s.h+9)/CELL);x++){const k=x+','+y;let a=gr.get(k);a||gr.set(k,a=[]);a.push(s)}};
for(const e of R.E){if(e.f&4)continue;const p=e.p;for(let i=3;i<p.length;i+=3)add({ax:p[i-3],ay:p[i-2],az:p[i-1],bx:p[i],by:p[i+1],bz:p[i+2],h:e.k>10?1.4:e.w/2,k:e.k,e})}
const cat={},ex={},T=[...Array(G[3])].flatMap((_,j)=>[...Array(G[2])].map((_,i)=>[i,j]));let n=0,t0=Date.now(),worst=[],kinds={};
const only=process.argv[3]&&process.argv[3].split(',');
const out=[],SUM={};
for(const[i,j]of T){if(only&&!only.includes(i+'_'+j))continue;const f='b'+(i/3|0)+'_'+(j/3|0)+'.json';const m=new Map(J(f)),tx=m.get(i+'_'+j);if(!tx)continue;last=null;say({ti:i,tj:j,text:tx});const TR=ctx.TREES;if(TR)for(const k in TR)SUM[k]=(SUM[k]||0)+TR[k];const o=last,ox=G[0]+i*1000,oy=G[1]+j*1000,tf=o.tf;const paths=[];for(const q of o.wp)for(let a=3;a<q.length;a+=3)paths.push([q[a-3],q[a-2],q[a],q[a+1]]);
  for(let a=0;a<tf.length;a+=4){n++;const x=tf[a]+ox,y=tf[a+1]+oy,s=tf[a+2],k=Math.floor(tf[a+3])&3,H=s*(k===1?3.05:k===2?1.88:2.35);let hit=null;
    for(const g of gr.get(Math.floor(x/CELL)+','+Math.floor(y/CELL))||[]){const dx=g.bx-g.ax,dy=g.by-g.ay,l=dx*dx+dy*dy||1e-9,t=Math.max(0,Math.min(1,((x-g.ax)*dx+(y-g.ay)*dy)/l)),d=Math.hypot(x-g.ax-dx*t,y-g.ay-dy*t),z=g.az+(g.bz-g.az)*t;
      let c=null,v=g.h-d;if(z<.8){if(v>.1)c=g.k<=7?'street':g.k<=9?(g.k===8?'pedestrian street':'bus lane'):g.k===10?'track':'rails'}else if(v>-.3&&H>z-.4)c='under raised '+(g.k>10?'rails':'road');if(c&&(!hit||v>hit.v))hit={c,v,z,g}}
    if(hit){const q=hit.c+(hit.c.startsWith('under')?'':hit.v>2?' (over 2 m in)':hit.v>.8?' (.8-2 m in)':' (edge)');cat[q]=(cat[q]||0)+1;out.push([x,y,s,k,hit.c,+hit.v.toFixed(2),+hit.z.toFixed(1),hit.g.e.bl||hit.g.e.br?1:0])}}
}
console.log('trees',n,'in the way',out.length,'s',(Date.now()-t0)/1000|0);console.log(cat,SUM);console.log('of these on streets with a bike lane',out.filter(o=>o[7]).length);
if(process.argv[4])fs.writeFileSync(process.argv[4],JSON.stringify(out));
