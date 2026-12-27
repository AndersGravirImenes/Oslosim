// Checks the tram, metro, bus, ferry and train lines without a browser: node tools/tests/transit.js [another transit.json]
// First the data itself, then every line is driven from end to end with the game's own timetable code.
const fs=require('fs'),vm=require('vm'),path=require('path'),D=path.join(__dirname,'../../'),src=f=>fs.readFileSync(D+f,'utf8'),bad=[],no=(l,m)=>bad.push((l?({T:'Metro',t:'Tram',b:'Bus',f:'Ferry',r:'Train'}[l.m]||'Line')+' '+l.r+' to '+l.to+': ':'')+m),num=v=>typeof v==='number'&&isFinite(v);
let T;try{T=JSON.parse(fs.readFileSync(process.argv[2]||D+'data/transit.json','utf8'))}catch(e){console.error('data/transit.json cannot be read: '+e.message);process.exit(1)}
const[X,Y,NX,NY,TS]=JSON.parse(src('data/meta.json')).grid,inside=(x,y)=>x>X-3000&&y>Y-3000&&x<X+NX*TS+3000&&y<Y+NY*TS+3000;
const modes=['T','t','b',...(T.pv?.f||T.lines?.some(l=>l.m==='f')?['f']:[])];
for(const m of modes){const v=T.pv?.[m];if(!Array.isArray(v)||v.length!==4||!v.every(q=>num(q)&&q>0))no(null,`pv.${m} must be [top speed, acceleration, seconds at a stop, seconds between departures]`)}
if(!Array.isArray(T.lines)||!T.lines.length)no(null,'there are no lines');
for(const l of T.lines||[]){
  if(!['T','t','b','f','r'].includes(l.m)){no(l,'m must be T, t, b, f or r');continue}const rail=l.m==='r';if(typeof l.r!=='string'&&!num(l.r)||!l.to)no(l,'a line needs a number (r) and a last stop (to)');
  if(!Array.isArray(l.p)||l.p.length<4||l.p.length%2||!l.p.every(num)){no(l,'p must be a list of steps east and north, in tenths of a metre');continue}
  const n=l.p.length/2;let x=0,y=0,L=0;for(let i=0;i<n;i++){const a=l.p[i*2]/10,b=l.p[i*2+1]/10;x+=a;y+=b;if(i){const d=Math.hypot(a,b);L+=d;if(d>80){no(l,`jumps ${Math.round(d)} m at point ${i} (${Math.round(x)}, ${Math.round(y)}). Points should be at most 80 m apart`);break}}if(!inside(x,y)){no(l,`point ${i} is far outside the map (${Math.round(x)}, ${Math.round(y)})`);break}}
  for(const k of['z','u'])if(l[k]&&l[k].length!==n)no(l,`${k} has ${l[k].length} values, but there are ${n} points`);if(l.u&&!/^[01]*$/.test(l.u))no(l,'u may only have 0 (open air) and 1 (tunnel)');if(!num(l.ph)||l.ph<0)no(l,'ph, the first departure in seconds, must be 0 or more');
  if(!Array.isArray(l.st)||l.st.length<2){no(l,'needs at least two stops');continue}
  l.st.forEach(([s,name,qx,qy],i)=>{if(!num(s)||typeof name!=='string'||!name.trim()&&!(rail&&(!i||i===l.st.length-1))){no(l,`stop ${i+1} needs [metres from the start, name]`);return}if(qx!==undefined&&(!num(qx)||!num(qy)||!inside(qx,qy)))no(l,`${name} has a bad quay point`);if(s<-2||s>L+2)no(l,`${name} is ${Math.round(s)} m along a line that is ${Math.round(L)} m long`);if(i){const g=s-l.st[i-1][0];if(g<=0)no(l,`${name} comes before ${l.st[i-1][1]}`);else if(g<60)no(l,`${name} is only ${Math.round(g)} m after ${l.st[i-1][1]}`)}});
  // trains carry their own timetable. An open end, where the line runs out of the map, has no name
  if(rail){const n=l.st.length;if(!Array.isArray(l.v)||l.v.length!==n-1||!l.v.every(v=>num(v)&&v>0))no(l,`v must have ${n-1} speeds, one between each pair of stops`);if(!Array.isArray(l.d)||l.d.length!==n||!l.d.every(v=>num(v)&&v>=0))no(l,`d must have ${n} times, one for each stop`);if(!num(l.H)||l.H<=0)no(l,'H, seconds between departures, must be more than 0');if(!Number.isInteger(l.n)||l.n<2)no(l,'n, the number of cars, must be 2 or more');if(!Array.isArray(l.c)||l.c.length!==3||!l.c.every(num))no(l,'c must be a colour');for(const[,s]of l.st)if(s&&!(Array.isArray(T.sta?.[s])&&T.sta[s].length&&T.sta[s].every(q=>num(q[0])&&num(q[1]))))no(l,`${s} has no way in from the street (sta)`)}
  if(l.st.at(-1)[1]!==l.to&&!(rail&&!l.st.at(-1)[1]))no(l,`ends at ${l.st.at(-1)[1]}`);if(!T.lines.some(q=>q!==l&&q.m===l.m&&String(q.r)===String(l.r)))no(l,'has no line back');
}
for(const k of['ent','bikes'])if(!Array.isArray(T[k])||!T[k].every(q=>num(q[0])&&num(q[1])))no(null,k+' must be a list of places [x, y]');
let trips=0;if(!bad.length){
  const c=vm.createContext({console,Math,Float32Array,Uint8Array,Map,Set});vm.runInContext(src('common.js')+'\n;'+src('sim.js')+'\n;'+src('transit.js')+'\n;this.make=d=>new Transit(d,{scan(){}})',c);const B=c.make(T);
  for(const l of B.L){const end=l.A.at(-1)+l.hd.at(-1),top=l.sv?Math.max(...l.sv):l.v;let s0=-1,seen=0;for(let t=0;t<=end;t+=1){const w=B.where(l,0,l.ph+t);if(!w){no(l,`is lost after ${t} s`);break}const p=B.pt(l,w.s);if(![p.x,p.y,p.z,p.a].every(num)){no(l,`has no place after ${t} s`);break}if(w.s<s0-.01){no(l,`goes backwards after ${t} s`);break}if(w.v>top+.01){no(l,`is too fast after ${t} s`);break}s0=w.s;if(w.stop)seen=Math.max(seen,w.i)}
    if(seen<l.end)no(l,'does not reach its last stop');trips++}}
if(bad.length){console.error(bad.length+' problem'+(bad.length>1?'s':'')+' in the lines:\n- '+bad.slice(0,40).join('\n- '));process.exit(1)}
console.log('ok:',T.lines.length,'lines,',T.lines.reduce((a,l)=>a+l.st.length,0),'stops,',trips,'trips driven from end to end');
