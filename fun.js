// Moored small boats & kayaks in Oslofjorden, plus winter sleds (Korketrekkeren, Holmenkollen, St. Hanshaugen) and ice skating on Spikersuppa.
function Fun(O){
const{st,pl,world,cam,say,inp}=O;
const tr=s=>self.OSLO_LANG?.t(s)||s;
// Moored boats & kayaks around Oslo's harbour and islands
const BOATS=[
  {id:'ab1',n:'Aker Brygge',kind:'boat',x:-1212,y:24,a:-1.55,c:[.92,.94,.96],vx:0,vy:0,om:0,wake:0},
  {id:'ab2',n:'Aker Brygge',kind:'kayak',x:-1196,y:16,a:-1.45,c:[.96,.48,.08],vx:0,vy:0,om:0,wake:0},
  {id:'sr1',n:'Sørenga',kind:'boat',x:205,y:-765,a:-2.1,c:[.14,.42,.72],vx:0,vy:0,om:0,wake:0},
  {id:'sr2',n:'Sørenga',kind:'kayak',x:248,y:-778,a:-2.3,c:[.95,.78,.1],vx:0,vy:0,om:0,wake:0},
  {id:'tj1',n:'Tjuvholmen',kind:'boat',x:-1645,y:-438,a:-2.4,c:[.85,.18,.15],vx:0,vy:0,om:0,wake:0},
  {id:'tj2',n:'Tjuvholmen',kind:'kayak',x:-1628,y:-452,a:-2.2,c:[.12,.72,.58],vx:0,vy:0,om:0,wake:0},
  {id:'by1',n:'Bygdøy',kind:'boat',x:-2780,y:-715,a:-.6,c:[.94,.92,.88],vx:0,vy:0,om:0,wake:0},
  {id:'by2',n:'Bygdøy',kind:'kayak',x:-2765,y:-700,a:-.8,c:[.96,.38,.12],vx:0,vy:0,om:0,wake:0},
  {id:'hv1',n:'Hovedøya',kind:'boat',x:-1012,y:-1510,a:1.2,c:[.18,.56,.34],vx:0,vy:0,om:0,wake:0},
  {id:'hv2',n:'Hovedøya',kind:'kayak',x:-996,y:-1505,a:1.4,c:[.22,.62,.94],vx:0,vy:0,om:0,wake:0}];
// Winter sleds placed at classic Oslo sledding hills
const SLEDS=[
  {id:'sk1',n:'Holmenkollen',x:-4675,y:6060,a:-1.1,c:[.88,.14,.14],vx:0,vy:0,om:0},
  {id:'sk2',n:'Korketrekkeren',x:-4350,y:6380,a:-.95,c:[.14,.46,.88],vx:0,vy:0,om:0},
  {id:'sk3',n:'St. Hanshaugen',x:-486,y:1905,a:-1.55,c:[.94,.62,.1],vx:0,vy:0,om:0}];
// Spikersuppa ice skating rink (between Nationaltheatret and Stortinget)
const RINK={x:-730,y:455,rx:32,ry:16,a:.34};
const inRink=(x,y)=>{if(world.snow<.35)return false;const dx=x-RINK.x,dy=y-RINK.y,c=Math.cos(-RINK.a),s=Math.sin(-RINK.a),u=dx*c-dy*s,v=dx*s+dy*c;return(u*u)/(RINK.rx*RINK.rx)+(v*v)/(RINK.ry*RINK.ry)<=1};

let boat=null,sled=null,padT=0,wasIce=false;
const on=()=>!!(boat||sled);
const nearBoat=(r=9.5)=>BOATS.filter(b=>Math.hypot(b.x-pl.x,b.y-pl.y)<r).sort((a,b)=>Math.hypot(a.x-pl.x,a.y-pl.y)-Math.hypot(b.x-pl.x,b.y-pl.y))[0]||null;
const nearSled=(r=5.5)=>world.snow<.35?null:SLEDS.filter(s=>Math.hypot(s.x-pl.x,s.y-pl.y)<r).sort((a,b)=>Math.hypot(a.x-pl.x,a.y-pl.y)-Math.hypot(s.x-pl.x,s.y-pl.y))[0]||null;

function word(){
  if(boat)return'Step ashore';
  if(sled)return'Get off sled';
  if(!pl.car&&!pl.ride){
    if(nearBoat())return nearBoat().kind==='kayak'?'Paddle kayak':'Drive boat';
    if(nearSled())return'Ride sled'}
  return''}

function hint(){
  if(boat)return'E  '+tr('Step ashore');
  if(sled)return'E  '+tr('Get off sled');
  if(!pl.car&&!pl.ride){
    const b=nearBoat();if(b)return'E  '+tr(b.kind==='kayak'?'Paddle the kayak':'Take the boat');
    const s=nearSled();if(s)return'E  '+tr('Take the sled')}
  return''}

function use(){
  if(boat){
    // Step ashore onto dry land if near shore, otherwise swim
    const shore=pl.ashore(false);
    if(shore){boat.vx=boat.vy=0;boat=null;say(tr('Back on dry land'),1800);return true}
    for(const r of[2,3.5,5,7,9])for(let i=0;i<16;i++){
      const a=boat.a+i*Math.PI/8,X=boat.x+Math.cos(a)*r,Y=boat.y+Math.sin(a)*r;
      if(world.mat(X,Y)!==9&&world.mat(X,Y)!==200){pl.x=X;pl.y=Y;pl.z=0;pl.vx=pl.vy=0;pl.swim=false;boat.vx=boat.vy=0;boat=null;say(tr('Back on dry land'),1800);return true}}
    pl.swim=true;pl.x=boat.x-Math.sin(boat.a)*2;pl.y=boat.y+Math.cos(boat.a)*2;boat.vx=boat.vy=0;boat=null;say(tr('Swimming in the fjord'),1800);return true}
  if(sled){sled.vx=sled.vy=0;sled=null;pl.z=0;say(tr('Off the sled'),1400);return true}
  if(pl.car||pl.ride)return false;
  const b=nearBoat();
  if(b){boat=b;pl.swim=false;pl.vx=pl.vy=0;pl.x=b.x;pl.y=b.y;pl.a=b.a;self.Sound?.paddle?.();say(tr(b.kind==='kayak'?'Kayak ready! W/S paddle, A/D steer, E step ashore':'Boat ready! W/S drive, A/D steer, E step ashore'),3400);return true}
  const s=nearSled();
  if(s){sled=s;pl.vx=pl.vy=0;pl.x=s.x;pl.y=s.y;pl.a=s.a;self.Sound?.whoosh?.();say(tr('Sled ready! Steer downhill with A/D, Space brakes'),3400);return true}
  return false}

function step(dt){
  if(boat){
    const kay=boat.kind==='kayak',gas=inp.up-inp.down,turn=inp.left-inp.right,maxV=kay?6.2:11.5,acc=kay?3.8:6.5;
    boat.om+=(turn*(kay?1.7:1.25)-boat.om)*Math.min(1,dt*5);boat.a+=boat.om*dt;
    const ca=Math.cos(boat.a),sa=Math.sin(boat.a);
    let vf=boat.vx*ca+boat.vy*sa,vl=-boat.vx*sa+boat.vy*ca;
    if(gas>0)vf+=acc*gas*(1-Math.max(0,vf)/maxV)*dt;
    else if(gas<0)vf+=acc*.5*gas*dt;
    if(inp.brake)vf*=Math.exp(-3.5*dt);
    vf*=Math.exp(-(kay?.95:.55)*dt);vl*=Math.exp(-4*dt);
    const nx=boat.x+(ca*vf-sa*vl)*dt,ny=boat.y+(sa*vf+ca*vl)*dt;
    if(world.mat(nx,ny)===9){boat.x=nx;boat.y=ny;boat.vx=ca*vf-sa*vl;boat.vy=sa*vf+ca*vl}
    else{boat.vx*=-.2;boat.vy*=-.2}
    pl.x=boat.x;pl.y=boat.y;pl.a=boat.a;pl.vx=boat.vx;pl.vy=boat.vy;pl.z=.18;pl.swim=false;
    const spd=Math.hypot(boat.vx,boat.vy);
    if(spd>.8&&(boat.wake-=dt)<=0){boat.wake=kay?.35:.22;world.wave(boat.x-ca*(kay?1.5:2.2),boat.y-sa*(kay?1.5:2.2),kay?.32:.58)}
    if(kay&&Math.abs(gas)>.2&&(padT-=dt)<=0){padT=.58;self.Sound?.paddle?.()}
    return true}
  if(sled){
    if(world.snow<.2){sled.vx=sled.vy=0;sled=null;return false}
    const turn=inp.left-inp.right,gas=inp.up-inp.down;
    sled.om+=(turn*2.2-sled.om)*Math.min(1,dt*6);sled.a+=sled.om*dt;
    const ca=Math.cos(sled.a),sa=Math.sin(sled.a);
    let vf=sled.vx*ca+sled.vy*sa,vl=-sled.vx*sa+sled.vy*ca;
    // Slide fast down the terrain slope!
    const sl=world.slope(sled.x,sled.y,sled.a,2.5);
    vf+=(-13.5*sl+gas*3.4)*dt;
    if(inp.brake)vf*=Math.exp(-3.8*dt);
    vf*=Math.exp(-.18*dt);vl*=Math.exp(-2.8*dt);
    vf=Math.max(-3,Math.min(20,vf));
    const vx=ca*vf-sa*vl,vy=sa*vf+ca*vl,nx=sled.x+vx*dt,ny=sled.y+vy*dt;
    if(world.mat(nx,ny)!==200&&world.mat(nx,ny)!==9){sled.x=nx;sled.y=ny;sled.vx=vx;sled.vy=vy}
    else{sled.vx*=-.25;sled.vy*=-.25}
    pl.x=sled.x;pl.y=sled.y;pl.a=sled.a;pl.vx=sled.vx;pl.vy=sled.vy;pl.z=.15;
    return true}
  // Ice skating glide on Spikersuppa when winter is on
  const ice=!pl.car&&!pl.ride&&!pl.swim&&inRink(pl.x,pl.y);
  if(ice&&!wasIce)say(tr('Spikersuppa ice rink! Glide on the ice'),2400);
  wasIce=ice;
  if(ice){const sp=Math.hypot(pl.vx,pl.vy);if(sp>.2){pl.vx*=1+Math.min(.22,dt*1.2);pl.vy*=1+Math.min(.22,dt*1.2);if(sp>6.8){pl.vx*=6.8/sp;pl.vy*=6.8/sp}}}
  return false}

function frame(add,see,t){
  // Moored & moving boats/kayaks
  for(const b of BOATS){
    if(!see(b.x,b.y))continue;
    const bob=Math.sin(t*2.1+b.x*.05)*.06,roll=Math.sin(t*1.6+b.y*.05)*.04,kay=b.kind==='kayak';
    const ca=Math.cos(b.a),sa=Math.sin(b.a);
    // Hull composed from existing solid mesh (17=ferry scaled down? No, use box-like mesh 0/25/12 cleanly)
    add(25,b.x,b.y,.15+bob,b.a,b.c,0,roll,0,0,0);
    add(25,b.x+ca*(kay?1.15:1.5),b.y+sa*(kay?1.15:1.5),.18+bob,b.a,b.c,0,roll,.12,0,0);
    add(25,b.x-ca*(kay?1.15:1.5),b.y-sa*(kay?1.15:1.5),.18+bob,b.a,b.c,0,roll,-.12,0,0);
    if(!kay)add(25,b.x-ca*.6,b.y-sa*.6,.52+bob,b.a,[.92,.92,.94],0,roll,0,0,0)}
  // Winter sleds
  if(world.snow>=.35)for(const s of SLEDS){
    if(!see(s.x,s.y))continue;
    add(25,s.x,s.y,.14,s.a,s.c,0,0,0,0,0);
    add(25,s.x+Math.cos(s.a)*.45,s.y+Math.sin(s.a)*.45,.16,s.a,[.92,.92,.92],0,0,0,0,0)}
  // Spikersuppa glowing ice rink marker when winter is on
  if(world.snow>=.35&&see(RINK.x,RINK.y)){
    for(let i=0;i<16;i++){
      const a=i/16*Math.PI*2,px=RINK.x+Math.cos(a)*RINK.rx*Math.cos(RINK.a)-Math.sin(a)*RINK.ry*Math.sin(RINK.a),py=RINK.y+Math.cos(a)*RINK.rx*Math.sin(RINK.a)+Math.sin(a)*RINK.ry*Math.cos(RINK.a);
      add(12,px,py,.12,0,[.62,.86,.99],0,0,0,0,0)}}}

function stop(){boat=null;sled=null}
return{BOATS,SLEDS,RINK,inRink,on,word,hint,use,step,frame,stop,get boat(){return boat},get sled(){return sled}}}
