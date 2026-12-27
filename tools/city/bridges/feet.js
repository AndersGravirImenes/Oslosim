// the paths and buildings of some map squares, with their place in the packed text: node feet.js <game dir> <out.json> 3_9 4_11 ...
const fs=require('fs'),vm=require('vm'),D=require('path').resolve(process.argv[2])+'/';
let last;const ctx={console,Math,performance,atob,setTimeout,postMessage:o=>{last=o},REC:[],HOUSE:[],END:{}};ctx.self=ctx;ctx.importScripts=(...f)=>f.forEach(x=>vm.runInContext(fs.readFileSync(D+x,'utf8'),ctx,{filename:x}));vm.createContext(ctx);
let W=fs.readFileSync(D+'worker.js','utf8'),a="const ty=r.c(),w=r.u()/10,fl=r.c(),c=r.u(),p=[];for(let i=0;i<c;i++){r.p();p.push(r.x/10,r.y/10,fl&2?r.u()/10:0)}";
const put=(w,o,n)=>{if(!w.includes(o))throw new Error('worker.js reads the squares in another way now');return w.replace(o,()=>n)};
let V=put(W,a,'const i0=r.i,x0=r.x,y0=r.y;'+a+'REC.push({i0,i1:r.i,x0,y0,ty,w,fl,p:p.map((v,i)=>i%3===0?v+ox:i%3===1?v+oy:v)});END.i=r.i;END.x=r.x;END.y=r.y;');
V=put(V,"r.reset();const walkPaths=[],decks=[],PW=[];","r.reset();END.n0=r.i;{const q=[r.i,r.x,r.y];r.u();END.n1=r.i;[r.i,r.x,r.y]=q}const walkPaths=[],decks=[],PW=[];");
V=put(V,"e=r.u()/10,mh=r.u()/10,rh=r.u()/10,rings=[];\n    for(let q=r.u();q--;)rings.push(ring());","e0=r.i,e=r.u()/10,m0=r.i,mh=r.u()/10,m1=r.i,rh=r.u()/10,rings=[];\n    for(let q=r.u();q--;)rings.push(ring());HOUSE.push({st,roof,e,mh,rh,e0,m0,m1,p:rings[0].map((v,i)=>v+(i&1?oy:ox))});");
vm.runInContext(V,ctx);
const J=f=>JSON.parse(fs.readFileSync(D+'data/'+f,'utf8')),meta=J('meta.json'),say=o=>{ctx.onmessage({data:o});if(last&&last.err)throw last.err};
say({rough:{d:new Uint16Array(700*600).fill(550),nx:700,ny:600,s:32}});say({homes:J('homes.json')});say({roads:fs.readFileSync(D+'data/roads.json','utf8'),cyc:J('cycle.json'),pal:meta.pal,grid:meta.grid});
const out={};for(const t of process.argv.slice(4)){const[i,j]=t.split('_').map(Number);ctx.REC.length=ctx.HOUSE.length=0;say({ti:i,tj:j,text:new Map(J('b'+(i/3|0)+'_'+(j/3|0)+'.json')).get(t)});out[t]={paths:[...ctx.REC],houses:[...ctx.HOUSE],end:{...ctx.END}}}
fs.writeFileSync(process.argv[3],JSON.stringify(out));
