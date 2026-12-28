// Railroad Tycoon: Kristiania (1896) — Sid Meier's Railroad Tycoon 1-inspired strategy game built on real Oslo coordinates and terrain contours.
function TycoonOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,say}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v;

// Bounds covering Vestbanen/Røa to Helsfyr/Bergkrystallen & Frognerseteren/Kjelsås
const BOUNDS={x0:-6600,x1:4800,y0:-5400,y1:8300};
const ENTRY={x:-1966,y:2243}; // Majorstuen

// Real Oslo station coordinates decoded from data/transit.json
// [id, name, x, y, type, cargoGen, eraOpen]
// types: 'hub' | 'ski' | 'suburb' | 'ind' | 'fjord'
const ST_DEFS=[
  ['jbt','Jernbanetorget',96,248,'hub',['pass','mail','goods'],1875],
  ['sto','Stortinget',-379,385,'hub',['pass','mail'],1987],
  ['nat','Nationaltheatret',-1010,624,'hub',['pass','mail'],1928],
  ['akb','Aker brygge',-1118,116,'fjord',['pass','goods'],1875],
  ['maj','Majorstuen',-1966,2243,'hub',['pass','mail','goods'],1894],
  ['bis','Bislett',-1056,1781,'suburb',['pass'],1894],
  ['fro','Frøen',-2270,2720,'suburb',['pass'],1898],
  ['sle','Slemdal',-3110,4569,'suburb',['pass','mail'],1898],
  ['bes','Besserud',-4234,5348,'ski',['pass','timber'],1898],
  ['hko','Holmenkollen',-4870,5609,'ski',['pass','timber'],1916],
  ['frs','Frognerseteren',-4149,7699,'ski',['pass','timber'],1916],
  ['sko','Skøyen',-3768,1456,'ind',['pass','goods'],1894],
  ['sme','Smestad',-3658,3026,'suburb',['pass'],1912],
  ['roa','Røa',-5909,4099,'suburb',['pass','timber'],1935],
  ['ull','Ullevål stadion',-997,4098,'suburb',['pass'],1934],
  ['sog','Sognsvann',-888,6294,'ski',['pass','timber'],1934],
  ['sch','Schous plass',522,1206,'ind',['pass','goods'],1894],
  ['cbp','Carl Berners plass',1655,1764,'suburb',['pass','goods'],1902],
  ['toy','Tøyen',1444,627,'ind',['pass','goods'],1966],
  ['nyd','Nydalen',904,4369,'ind',['pass','goods'],1934],
  ['gre','Grefsen stasjon',1754,3564,'ind',['pass','goods'],1900],
  ['kje','Kjelsås',1962,6039,'ski',['pass','timber'],1934],
  ['hel','Helsfyr',2855,307,'ind',['pass','goods'],1966],
  ['eke','Ekebergparken',529,-1356,'ski',['pass','timber'],1917],
  ['rye','Ryen',3063,-1597,'ind',['pass','goods'],1966],
  ['ber','Bergkrystallen',3974,-4773,'suburb',['pass','mail'],1957]
];

// Suggested natural corridor links (stations can still connect to any nearby station <= 3.6 km!)
const TUNNEL_PAIRS=new Set(['maj-nat','nat-sto','sto-jbt','nat-jbt','sto-toy','jbt-toy']);
const pairKey=(a,b)=>a<b?a+'-'+b:b+'-'+a;

// Historical rolling stock inspired by real Oslo trams & T-bane
const TRAINS=[
  {id:'elek',name:'Elektrikken (1894)',year:1894,cost:32000,spd:26,hill:.45,cap:2,maint:2200,col:'#2b7de9'},
  {id:'teak',name:'HKB Teakvogn (1898)',year:1898,cost:48000,spd:34,hill:.78,cap:3,maint:3000,col:'#c97a2b'},
  {id:'tryv',name:'Tryvann-ekspressen (1912)',year:1912,cost:68000,spd:42,hill:.88,cap:4,maint:4200,col:'#a62626'},
  {id:'gull',name:'Gullfisk (1928)',year:1928,cost:92000,spd:54,hill:.92,cap:5,maint:5600,col:'#0c7db5'},
  {id:'hoka',name:'HøKa-trikk (1952)',year:1952,cost:125000,spd:60,hill:.95,cap:6,maint:7200,col:'#197a54'},
  {id:'t1000',name:'T1000 Rød T-bane (1966)',year:1966,cost:165000,spd:74,hill:1.0,cap:8,maint:9500,col:'#c8102e'},
  {id:'mx3',name:'MX3000 (2006)',year:2006,cost:220000,spd:88,hill:1.0,cap:10,maint:12000,col:'#2c3e50'}
];

const CARGO={
  pass:{n:'Passengers',col:'#ffd23c',pay:420},
  mail:{n:'Mail',col:'#f5f5f5',pay:580},
  timber:{n:'Timber',col:'#8d5a2b',pay:640},
  goods:{n:'Goods',col:'#4ecdc4',pay:560}
};

const RIVALS=[
  {id:'kss',name:'Kristiania Sporveisselskab',col:'#1d5fd0',sharePrice:65,shares:0,active:true,tracks:[['jbt','akb'],['jbt','sch'],['akb','bis']]},
  {id:'aker',name:'A/S Akersbanene',col:'#27ae60',sharePrice:75,shares:0,active:false,tracks:[['maj','sme'],['sme','roa'],['maj','ull'],['ull','sog']]}
];

const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtKr=v=>'kr '+Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const RANKS=[
  [2500000,'Railroad Baron — King of Oslo!'],
  [1200000,'Chief Director — Holmenkollen Legend!'],
  [600000,'Station Master — Solid Network!'],
  [0,'Apprentice Conductor']
];
const rankOf=nw=>RANKS.find(r=>nw>=r[0])[1];

// ---- State
const G={
  year:1896,month:1,accT:0,speed:1,prevSpeed:1,
  cash:220000,debt:0,stock:100,ownShares:100, // player starts owning 100% (max 100 shares in market)
  revYr:0,expYr:0,revLast:0,expLast:0,delivered:0,
  tool:'track', // 'track' | 'double' | 'info'
  sel:null,hover:null,hoverPos:null,
  stations:[],tracks:[],trains:[],rivals:[],popups:[],
  eventsSeen:{},news:null,modal:null,
  // camera
  panX:-1800,panY:2900,zoom:0.085,drag:null,
  terrCanvas:null,terrW:190,terrH:190,
  uiEl:null,cv:null,ctx:null,rafOn:false,lastTs:0,hudT:0,
  olympicBoom:false,tunnelCrisis:false,ended:false
};

const active=()=>/^tyc(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.tycoon)mem.tycoon={best:0,stations:0,tracks:0,delivered:0};return mem.tycoon};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'kr',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
const stById=id=>G.stations.find(s=>s.id===id);
const trackBetween=(a,b)=>{const k=pairKey(a,b);return G.tracks.find(t=>t.key===k)};
const hg= (x,y)=>{try{return Math.max(0,world.hg(x,y)||0)}catch(e){return 0}};

function netWorth(){
  const trVal=G.tracks.reduce((a,t)=>a+t.cost*(t.dbl?1.7:1)*0.65,0);
  const trainVal=G.trains.reduce((a,tr_)=>a+tr_.cost*0.65,0);
  const stVal=G.stations.filter(s=>s.owned).reduce((a,s)=>a+s.tier*25000,0);
  const rivSh=G.rivals.reduce((a,r)=>a+r.shares*r.sharePrice*250,0);
  return Math.round(G.cash+trVal+trainVal+stVal+rivSh-G.debt)}

function buildTerrain(){
  if(G.terrCanvas)return;
  const W=G.terrW,H=G.terrH,c=document.createElement('canvas');c.width=W;c.height=H;
  const ctx=c.getContext('2d'),img=ctx.createImageData(W,H),d=img.data;
  const hs=new Float32Array(W*H);
  for(let j=0;j<H;j++){
    const wy=BOUNDS.y1-(j/(H-1))*(BOUNDS.y1-BOUNDS.y0);
    for(let i=0;i<W;i++){
      const wx=BOUNDS.x0+(i/(W-1))*(BOUNDS.x1-BOUNDS.x0);
      hs[j*W+i]=hg(wx,wy)}}
  for(let j=0;j<H;j++){
    for(let i=0;i<W;i++){
      const idx=j*W+i,h=hs[idx],p=idx*4;
      const hx=i<W-1?hs[idx+1]:h,hy=j<H-1?hs[idx+W]:h;
      const shade=clamp(((h-hx)*0.6+(h-hy)*0.6)*0.08,-0.16,0.16);
      let r,g,b;
      if(h<=1.5){r=62;g=106;b=138} // vintage Prussian blue Oslofjord
      else if(h<35){r=228;g=216;b=182}
      else if(h<110){r=214;g=206;b=166}
      else if(h<210){r=194;g=190;b=144}
      else if(h<320){r=172;g=170;b=126}
      else if(h<430){r=154;g=152;b=114}
      else{r=142;g=138;b=106}
      // Subtle classic RT1 contour lines every 45 m!
      if(h>1.5){
        const band=Math.floor(h/45);
        if((i<W-1&&Math.floor(hx/45)!==band)||(j<H-1&&Math.floor(hy/45)!==band)){r-=34;g-=32;b-=28}
        r=clamp(r*(1+shade),0,255);g=clamp(g*(1+shade),0,255);b=clamp(b*(1+shade),0,255)}
      d[p]=r;d[p+1]=g;d[p+2]=b;d[p+3]=255}}
  ctx.putImageData(img,0,0);
  G.terrCanvas=c}

function initGame(){
  buildTerrain();
  G.year=1896;G.month=1;G.accT=0;G.speed=1;G.prevSpeed=1;
  G.cash=240000;G.debt=0;G.stock=100;G.ownShares=100;
  G.revYr=0;G.expYr=0;G.revLast=0;G.expLast=0;G.delivered=0;
  G.tool='track';G.sel=null;G.hover=null;G.popups=[];G.eventsSeen={};G.news=null;G.modal=null;
  G.olympicBoom=false;G.tunnelCrisis=false;G.ended=false;
  G.stations=ST_DEFS.map(([id,name,x,y,type,gen,era])=>({
    id,name,x,y,z:hg(x,y),type,gen,era,
    owned:id==='maj',tier:id==='maj'?1:0,
    cargo:{pass:type==='hub'?5:type==='ski'?3:2,mail:gen.includes('mail')?2:0,timber:gen.includes('timber')?3:0,goods:gen.includes('goods')?2:0}
  }));
  G.tracks=[];G.trains=[];
  G.rivals=RIVALS.map(r=>({...r,tracks:r.tracks.map(p=>p.slice()),shares:0,active:r.id==='kss'}));
  // Center camera right on Majorstuen -> Slemdal -> Besserud Holmenkollbanen spine!
  G.panX=-2500;G.panY=3500;G.zoom=Math.min(Math.max(innerWidth/8800,innerHeight/8200),0.14)*1.15;
  showNews('17. februar 1896','A/S Holmenkolbanen stiftet!','Halvor Emil Heyerdahl og Albert Fenger-Krog har stiftet selskapet! Bygg din første elektriske forstadsbane fra Majorstuen opp til Slemdal og Besserud (Holmenkollen).');
}

function linkCost(a,b){
  const dist=hyp(b.x-a.x,b.y-a.y),km=dist/1000;
  const climb=Math.max(0,b.z-a.z)+Math.max(0,a.z-b.z)*0.35;
  const tunnel=TUNNEL_PAIRS.has(pairKey(a.id,b.id));
  const base=16000+dist*22+climb*240+(tunnel?68000:0);
  return{dist,km,climb:Math.round(Math.abs(b.z-a.z)),tunnel,cost:Math.round(base/1000)*1000}}

function canBuild(a,b){
  if(!a||!b||a.id===b.id)return{ok:false,why:''};
  if(trackBetween(a.id,b.id))return{ok:false,why:tr('Already built')};
  const info=linkCost(a,b);
  if(info.dist>4400)return{ok:false,why:tr('Too far (build via a station closer by)')};
  if(G.cash<info.cost)return{ok:false,why:tr('Not enough cash')};
  return{ok:true,...info}}

function buildTrack(a,b){
  const chk=canBuild(a,b);
  if(!chk.ok){if(chk.why){say(chk.why,1800);self.Sound?.buzz?.()}return false}
  G.cash-=chk.cost;G.expYr+=chk.cost;
  const key=pairKey(a.id,b.id);
  G.tracks.push({key,a:a.id,b:b.id,dist:chk.dist,climb:chk.climb,tunnel:chk.tunnel,cost:chk.cost,dbl:false});
  for(const s of[a,b])if(!s.owned){s.owned=true;s.tier=Math.max(1,s.tier)}
  self.Sound?.crack?.();
  popup( (a.x+b.x)/2,(a.y+b.y)/2,'−'+fmtKr(chk.cost),'#ff7a59');
  // Auto-buy first free starter train when first Holmenkollbanen link is laid!
  if(G.trains.length===0){
    const spec=availableTrains()[0];
    G.trains.push(mkTrain(spec,a.id,b.id));
    say(tr('First train launched!')+' '+spec.name,2400);self.Sound?.whistle?.()}
  checkMilestones();
  return true}

function upgradeDouble(t){
  const cost=Math.round(t.cost*0.7/1000)*1000;
  if(t.dbl){say(tr('Already double-tracked'),1400);return}
  if(G.cash<cost){say(tr('Not enough cash'),1600);self.Sound?.buzz?.();return}
  G.cash-=cost;G.expYr+=cost;t.dbl=true;
  const a=stById(t.a),b=stById(t.b);
  self.Sound?.safe?.();popup((a.x+b.x)/2,(a.y+b.y)/2,tr('Double track!'),'#37d67a');
  renderHud()}

function upgradeStation(s){
  if(!s.owned)return;
  if(s.tier>=3){say(tr('Already a major hub!'),1400);return}
  const cost=s.tier===1?35000:75000;
  if(G.cash<cost){say(tr('Not enough cash'),1600);self.Sound?.buzz?.();return}
  G.cash-=cost;G.expYr+=cost;s.tier++;
  self.Sound?.safe?.();popup(s.x,s.y,tr(s.tier===2?'Station!':'Major Hub!'),'#ffd23c');
  renderHud()}

const availableTrains=()=>TRAINS.filter(t=>t.year<=G.year);
function mkTrain(spec,fromId,toId){
  return{
    id:'tr'+Math.random().toString(36).slice(2,7),
    spec:spec.id,name:spec.name,spd:spec.spd,hill:spec.hill,cap:spec.cap,maint:spec.maint,cost:spec.cost,col:spec.col,
    route:[fromId,toId],from:fromId,to:toId,prog:0,dir:1,
    load:{pass:0,mail:0,timber:0,goods:0},totalLoad:0,rev:0
  }}

function findPath(startId,goalId){
  if(startId===goalId)return[startId];
  const q=[[startId]],seen=new Set([startId]);
  while(q.length){
    const p=q.shift(),cur=p[p.length-1];
    for(const t of G.tracks){
      const nx=t.a===cur?t.b:t.b===cur?t.a:null;
      if(!nx||seen.has(nx))continue;
      const np=p.concat(nx);if(nx===goalId)return np;
      seen.add(nx);q.push(np)}}
  return null}

function loadCargo(tr_,s){
  let room=tr_.cap-tr_.totalLoad;
  const order=['mail','timber','goods','pass'];
  for(const k of order){
    if(room<=0)break;
    const take=Math.min(room,Math.floor(s.cargo[k]||0));
    if(take>0){s.cargo[k]-=take;tr_.load[k]=(tr_.load[k]||0)+take;tr_.totalLoad+=take;room-=take}}}

function unloadCargo(tr_,s,distKm){
  let pay=0,n=0;
  for(const k of Object.keys(tr_.load)){
    const amt=tr_.load[k]||0;if(amt<=0)continue;
    // Everyone delivers at destinations; freight pays bonus at hubs/harbour/industry!
    let bonus=1;
    if(k==='timber'&&(s.type==='hub'||s.type==='fjord'||s.type==='ind'))bonus=1.45;
    if(k==='goods'&&(s.type==='hub'||s.type==='suburb'||s.type==='ski'))bonus=1.35;
    if(k==='pass'&&s.type==='ski'&&G.olympicBoom)bonus=2.0;
    const gain=Math.round(amt*CARGO[k].pay*Math.max(1,distKm*0.65)*bonus*(0.7+s.tier*0.25));
    pay+=gain;n+=amt;tr_.load[k]=0}
  tr_.totalLoad=0;
  if(pay>0){
    G.cash+=pay;G.revYr+=pay;tr_.rev+=pay;G.delivered+=n;
    popup(s.x,s.y,'+'+fmtKr(pay),'#37d67a');
    self.Sound?.safe?.()}}

function popup(x,y,text,col){
  if(G.popups.length>24)G.popups.shift();
  G.popups.push({x,y,text,col,life:1.7,t:0})}

function showNews(date,title,body){
  G.prevSpeed=G.speed||1;G.speed=0;
  G.news={date,title,body};
  self.Sound?.bell?.();
  renderModal()}

function checkMilestones(){
  const has=(a,b)=>!!trackBetween(a,b);
  if(!G.eventsSeen.besserud&&findPath('maj','bes')){
    G.eventsSeen.besserud=true;G.cash+=35000;G.revYr+=35000;
    if(G.trains.length===1)G.trains[0].route=['maj','bes'];
    self.Sound?.fanfare?.();
    showNews('31. mai 1898','Holmenkollbanen åpner!','Fra Majorstuen til Besserud (Holmenkollen) — Norges første elektriske forstadsbane er i drift! Aksjonærene jubler: +kr 35 000 i tilskudd.')}
  if(!G.eventsSeen.frogner&&findPath('maj','frs')){
    G.eventsSeen.frogner=true;G.cash+=50000;G.revYr+=50000;
    self.Sound?.fanfare?.();
    showNews('16. mai 1916','Frognerseteren nådd!','Banen klatrer hele veien til 469 moh.! Skiturister og tømmertransport gir +kr 50 000 i bonus.')}
  if(!G.eventsSeen.tunnel&&has('maj','nat')){
    G.eventsSeen.tunnel=true;G.stock+=18;
    self.Sound?.fanfare?.();
    showNews('28. juni 1928','Nordens første undergrunnsbane!','Tunnelen mellom Majorstuen og Nationaltheatret er åpnet! Raset ved Valkyrie plass gjorde den kostbar, men passasjertallet eksploderer.')}
  if(!G.eventsSeen.eastwest&&findPath('maj','toy')){
    G.eventsSeen.eastwest=true;G.cash+=100000;G.revYr+=100000;
    self.Sound?.fanfare?.();
    showNews('T-banen kobles sammen!','Øst møter vest gjennom sentrum!','Et historisk gjennombrudd for Oslo: +kr 100 000 i statlig investeringsstøtte!')}}

function monthlyTick(){
  G.month++;
  if(G.month>12){
    G.month=1;G.year++;
    // Annual interest & maintenance
    const interest=Math.round(G.debt*0.08);
    const maint=G.trains.reduce((a,t)=>a+t.maint,0)+G.tracks.length*900;
    G.cash-=interest+maint;G.expYr+=interest+maint;
    // Update stock price based on profit & size
    const profit=G.revYr-G.expYr;
    G.revLast=G.revYr;G.expLast=G.expYr;G.revYr=0;G.expYr=0;
    G.stock=Math.max(15,Math.round(G.stock+profit/18000+G.tracks.length*0.6-G.debt/120000));
    for(const r of G.rivals)if(r.active)r.sharePrice=Math.max(20,Math.round(r.sharePrice+(Math.random()-.42)*12));
    G.olympicBoom=G.year===1952;
    // Historic timeline events
    if(G.year===1912&&!G.eventsSeen.y1912){
      G.eventsSeen.y1912=true;G.rivals[1].active=true;
      showNews('1912 · Konkurranse','A/S Akersbanene starter!','En ny rival satser på Smestad, Røa og Sognsvann. Du kan nå kjøpe aksjer i både Akersbanene og Sporveisselskapet i Børs & Bank!')}
    if(G.year===1928&&!G.eventsSeen.y1928&&!G.eventsSeen.tunnel){
      G.eventsSeen.y1928=true;
      showNews('1928 · Ny æra','Gullfisken er her!','Nye moderne vogner er klare til kjøp. Klarer du å bygge undergrunnstunnelen Majorstuen → Nationaltheatret?')}
    if(G.year===1933&&!G.eventsSeen.y1933&&G.debt>0){
      G.eventsSeen.y1933=true;
      showNews('1933 · Høyesterett','Erstatningskrav etter tunnelbyggingen','Bygningsskader ved Valkyrie plass koster dyrt — hold gjelden nede eller utsted en obligasjon i Børs & Bank!')}
    if(G.year===1952&&!G.eventsSeen.y1952){
      G.eventsSeen.y1952=true;
      showNews('Februar 1952 · Vinter-OL!','OL i Oslo — Holmenkollen koker!','Tusenvis strømmer til bakken! Passasjerinntektene til Besserud, Holmenkollen og Frognerseteren er doblet hele året, og HøKa-trikken er klar!')}
    if(G.year===1966&&!G.eventsSeen.y1966){
      G.eventsSeen.y1966=true;
      showNews('1966 · T-banen åpner!','T1000 Rød T-bane tilgjengelig','Nye, raske T-banesett er klare for hele Oslo-nettet — fra Frognerseteren til Bergkrystallen!')}
    if(G.year===2006&&!G.eventsSeen.y2006){
      G.eventsSeen.y2006=true;
      showNews('2006 · Modernisering','MX3000 settes i trafikk','Moderne høykapasitetstog er nå tilgjengelig. Du har snart bygget hele Oslos skinnehistorie!')}
    if(G.year>=1995&&!G.eventsSeen.win&&G.tracks.length>=12){
      G.eventsSeen.win=true;saveBest();self.Sound?.fanfare?.();
      showNews('1995 · Jubileum','Øst og vest er samlet!','A/S Holmenkolbanen har skrevet historie! Fortsett å bygge eller trykk Oversikt for å avslutte og se rankingen din.')}
    saveBest()}
  // Cargo generation at every station
  const boom=G.olympicBoom?2.1:1.0;
  for(const s of G.stations){
    const maxCap=s.tier===3?18:s.tier===2?12:7;
    if(s.gen.includes('pass')&&Math.random()<(s.type==='hub'?.68:.46)*boom)s.cargo.pass=Math.min(maxCap,s.cargo.pass+1);
    if(s.gen.includes('mail')&&Math.random()<.35)s.cargo.mail=Math.min(maxCap,s.cargo.mail+1);
    if(s.gen.includes('timber')&&Math.random()<.38)s.cargo.timber=Math.min(maxCap,s.cargo.timber+1);
    if(s.gen.includes('goods')&&Math.random()<.42)s.cargo.goods=Math.min(maxCap,s.cargo.goods+1)}}

function stepTrains(dt){
  for(const t of G.trains){
    const a=stById(t.from),b=stById(t.to);if(!a||!b)continue;
    const trk=trackBetween(t.from,t.to);
    if(!trk)continue;
    // Hill slowdown when climbing uphill toward Holmenkollen/Frognerseteren!
    const uphill=Math.max(0,b.z-a.z)/(Math.max(200,trk.dist));
    const hillPen=clamp(1-uphill*5.5*(1.12-t.hill),0.32,1.0);
    const dblBonus=trk.dbl?1.22:1.0;
    const worldSpd=(t.spd*16)*hillPen*dblBonus*G.speed;
    t.prog+=dt*worldSpd/Math.max(100,trk.dist);
    if(t.prog>=1){
      t.prog=0;
      const distKm=trk.dist/1000;
      unloadCargo(t,b,distKm);
      loadCargo(t,b);
      // Advance along route, or pick next connected station!
      const [rA,rB]=t.route;
      if(t.to===rB){
        const p=findPath(b.id,rA);
        if(p&&p.length>1){t.from=b.id;t.to=p[1]}
        else{t.from=b.id;t.to=a.id}}
      else if(t.to===rA){
        const p=findPath(b.id,rB);
        if(p&&p.length>1){t.from=b.id;t.to=p[1]}
        else{t.from=b.id;t.to=a.id}}
      else{
        const tgt=t.dir>0?rB:rA,p=findPath(b.id,tgt);
        if(p&&p.length>1){t.from=b.id;t.to=p[1]}
        else{t.dir*=-1;const p2=findPath(b.id,t.dir>0?rB:rA);if(p2&&p2.length>1){t.from=b.id;t.to=p2[1]}else{t.from=b.id;t.to=a.id}}}}}}

function saveBest(){
  const nw=netWorth(),rec=store();
  if(nw>rec.best)rec.best=nw;
  if(G.stations.filter(s=>s.owned).length>rec.stations)rec.stations=G.stations.filter(s=>s.owned).length;
  if(G.tracks.length>rec.tracks)rec.tracks=G.tracks.length;
  if(G.delivered>rec.delivered)rec.delivered=G.delivered;
  keep()}

// ---- Canvas Projection
const w2s=(x,y)=>[(x-G.panX)*G.zoom+G.cv.width/2,G.cv.height/2-(y-G.panY)*G.zoom];
const s2w=(sx,sy)=>[(sx-G.cv.width/2)/G.zoom+G.panX,G.panY-(sy-G.cv.height/2)/G.zoom];

function drawMap(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx)return;
  const W=cv.width,H=cv.height;
  ctx.fillStyle='#2b3f52';ctx.fillRect(0,0,W,H);
  // Topographic parchment Oslo terrain
  if(G.terrCanvas){
    const [x0,y1]=w2s(BOUNDS.x0,BOUNDS.y1),[x1,y0]=w2s(BOUNDS.x1,BOUNDS.y0);
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(G.terrCanvas,x0,y1,x1-x0,y0-y1)}
  // Subtle RT1 lat/lon drafting grid
  ctx.strokeStyle='rgba(70,58,36,.12)';ctx.lineWidth=1;
  for(let gx=-6000;gx<=4000;gx+=1000){const[sx]=w2s(gx,0);ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx,H);ctx.stroke()}
  for(let gy=-5000;gy<=8000;gy+=1000){const[,sy]=w2s(0,gy);ctx.beginPath();ctx.moveTo(0,sy);ctx.lineTo(W,sy);ctx.stroke()}
  // Rival tracks (dashed vintage colors)
  for(const r of G.rivals)if(r.active){
    ctx.strokeStyle=r.col;ctx.globalAlpha=.45;ctx.lineWidth=3;ctx.setLineDash([7,6]);
    for(const[aid,bid]of r.tracks){
      const a=stById(aid),b=stById(bid);if(!a||!b)continue;
      const[x1,y1]=w2s(a.x,a.y),[x2,y2]=w2s(b.x,b.y);
      ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
    ctx.setLineDash([]);ctx.globalAlpha=1}
  // Track build preview when hovering in 'track' tool
  if(G.tool==='track'&&G.sel&&G.hover&&G.sel.id!==G.hover.id){
    const chk=canBuild(G.sel,G.hover);
    const[x1,y1]=w2s(G.sel.x,G.sel.y),[x2,y2]=w2s(G.hover.x,G.hover.y);
    ctx.strokeStyle=chk.ok?'#ffd23c':'#ff4a3a';ctx.lineWidth=4;ctx.setLineDash([9,6]);
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([]);
    const lbl=chk.ok?`${chk.km.toFixed(1)} km · Δ${chk.climb} m${chk.tunnel?' · Tunnel':''} · ${fmtKr(chk.cost)}`:chk.why;
    ctx.font='700 13px Overpass,sans-serif';const tw=ctx.measureText(lbl).width+16;
    const mx=(x1+x2)/2,my=(y1+y2)/2-20;
    ctx.fillStyle='rgba(20,18,14,.92)';ctx.beginPath();ctx.roundRect(mx-tw/2,my-13,tw,24,6);ctx.fill();
    ctx.fillStyle=chk.ok?'#ffd23c':'#ff7a6a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(lbl,mx,my-1)}
  // Player tracks (classic railroad sleepers + double-track styling!)
  for(const t of G.tracks){
    const a=stById(t.a),b=stById(t.b);if(!a||!b)continue;
    const[x1,y1]=w2s(a.x,a.y),[x2,y2]=w2s(b.x,b.y);
    ctx.lineCap='round';
    ctx.strokeStyle='#231c14';ctx.lineWidth=t.dbl?10:6;
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    ctx.strokeStyle=t.tunnel?'#7fb3d5':'#ffd23c';ctx.lineWidth=t.dbl?5:2.2;
    if(t.tunnel)ctx.setLineDash([8,5]);
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    ctx.setLineDash([])}
  // Stations
  for(const s of G.stations){
    const[sx,sy]=w2s(s.x,s.y);
    if(sx<-80||sy<-50||sx>W+80||sy>H+50)continue;
    const sel=G.sel?.id===s.id,hov=G.hover?.id===s.id;
    const rad=s.tier===3?11:s.tier===2?9:s.owned?7.5:6;
    ctx.fillStyle=s.owned?'#c8102e':(s.type==='hub'?'#2c3e50':s.type==='ski'?'#1b7a5a':s.type==='ind'?'#7d4e2d':'#5b5040');
    ctx.strokeStyle=sel?'#ffd23c':hov?'#fff':'#1a1510';ctx.lineWidth=sel?4:2.5;
    ctx.beginPath();ctx.arc(sx,sy,rad,0,Math.PI*2);ctx.fill();ctx.stroke();
    // Waiting cargo tiny pips
    const totC=Math.round((s.cargo.pass||0)+(s.cargo.mail||0)+(s.cargo.timber||0)+(s.cargo.goods||0));
    if(totC>0&&G.zoom>0.045){
      const pips=Math.min(5,Math.ceil(totC/2));
      for(let i=0;i<pips;i++){ctx.fillStyle='#ffd23c';ctx.fillRect(sx-rad+i*4.5,sy-rad-7,3.5,4.5)}}
    // Station label
    if(G.zoom>0.042||s.owned||s.type==='hub'||sel||hov){
      ctx.font=(s.owned||s.type==='hub'?'900 12px':'700 11px')+' Overpass,sans-serif';
      const tw=ctx.measureText(s.name).width+8;
      ctx.fillStyle=sel?'#ffd23c':'rgba(24,20,14,.82)';
      ctx.beginPath();ctx.roundRect(sx-tw/2,sy+rad+3,tw,16,4);ctx.fill();
      ctx.fillStyle=sel?'#1a1510':'#fff';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(s.name,sx,sy+rad+11.5)}}
  // Animated live trains!
  for(const t of G.trains){
    const a=stById(t.from),b=stById(t.to);if(!a||!b)continue;
    const tx=a.x+(b.x-a.x)*t.prog,ty=a.y+(b.y-a.y)*t.prog;
    const[sx,sy]=w2s(tx,ty);
    const ang=Math.atan2(-(b.y-a.y),(b.x-a.x));
    ctx.save();ctx.translate(sx,sy);ctx.rotate(ang);
    ctx.fillStyle='#16120c';ctx.fillRect(-10,-5,20,10);
    ctx.fillStyle=t.col;ctx.fillRect(-8.5,-3.8,17,7.6);
    ctx.fillStyle='#ffd23c';ctx.fillRect(5,-2.5,3,5);
    ctx.restore()}
  // Floating +kr / -kr popups
  ctx.font='900 13px Overpass,sans-serif';ctx.textAlign='center';
  for(const p of G.popups){
    const[sx,sy]=w2s(p.x,p.y);
    ctx.globalAlpha=clamp(1-p.t/p.life,0,1);
    ctx.fillStyle='#000';ctx.fillText(p.text,sx+1,sy-16-p.t*26+1);
    ctx.fillStyle=p.col;ctx.fillText(p.text,sx,sy-16-p.t*26)}
  ctx.globalAlpha=1}

// ---- DOM Shell
function ensureUI(){
  if(G.uiEl)return;
  const wrap=el('div','');wrap.id='tycWrap';
  wrap.style.cssText='position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#1e1912;color:#f7eed6;font-family:Overpass,sans-serif';
  // Top brass HUD bar
  const top=el('div','');top.id='tycTop';
  top.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:8px 14px;background:linear-gradient(180deg,#3b2e1e,#241c12);border-bottom:2px solid #c9a24b;font-size:13px;z-index:2';
  const hud=el('div','');hud.id='tycStats';hud.style.cssText='display:flex;flex-wrap:wrap;gap:6px 14px;flex:1;align-items:center;font-variant-numeric:tabular-nums';
  const spd=el('div','');spd.id='tycSpd';spd.style.cssText='display:flex;gap:4px';
  for(const[v,lbl]of[[0,'❚❚'],[1,'1×'],[3,'3×'],[6,'6×']]){
    const b=el('button','sec',lbl);b.dataset.spd=v;b.type='button';
    b.style.cssText='min-height:32px;padding:2px 9px;font-size:12px;border-color:#c9a24b';
    b.onclick=()=>{G.speed=v;renderHud()};spd.append(b)}
  const mb=el('button','sec',tr('Menu'));mb.type='button';mb.style.cssText='min-height:32px;padding:2px 10px;font-size:12px';mb.onclick=toMenu;
  top.append(hud,spd,mb);
  // Canvas container
  const mid=el('div','');mid.style.cssText='position:relative;flex:1;overflow:hidden;touch-action:none';
  const cv=el('canvas','');cv.id='tycCanvas';cv.style.cssText='width:100%;height:100%;display:block;cursor:crosshair';
  // Zoom controls
  const zc=el('div','');zc.style.cssText='position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:5px';
  for(const[lbl,f]of[['+',1.28],['−',1/1.28]]){
    const b=el('button','sec',lbl);b.type='button';b.style.cssText='min-height:36px;width:36px;padding:0;font-size:18px;background:rgba(36,28,18,.88);border-color:#c9a24b';
    b.onclick=()=>{G.zoom=clamp(G.zoom*f,0.032,0.34)};zc.append(b)}
  const mod=el('div','');mod.id='tycModal';
  mod.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100% - 28px));max-height:calc(100% - 36px);overflow-y:auto;background:#f4ead0;color:#211a11;border:4px double #5a4222;border-radius:8px;padding:18px 20px;box-shadow:0 16px 48px rgba(0,0,0,.65);display:none;z-index:5';
  mid.append(cv,zc,mod);
  // Bottom brass toolbar
  const bot=el('div','');bot.id='tycBot';
  bot.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;padding:8px 12px;background:linear-gradient(0deg,#241c12,#3b2e1e);border-top:2px solid #c9a24b';
  const mkBtn=(id,lbl,fn)=>{const b=el('button','sec',lbl);b.id=id;b.type='button';b.style.cssText='min-height:38px;padding:4px 12px;font-size:13px;border-color:#c9a24b';b.onclick=fn;return b};
  bot.append(
    mkBtn('tycTTrack',tr('Build track'),()=>{G.tool='track';G.sel=null;renderHud()}),
    mkBtn('tycTDbl',tr('Double track'),()=>{G.tool='double';G.sel=null;renderHud()}),
    mkBtn('tycTInfo',tr('Inspect'),()=>{G.tool='info';G.sel=null;renderHud()}),
    mkBtn('tycTTrain',tr('Buy train'),()=>openTrains()),
    mkBtn('tycTBank',tr('Stock & Bank'),()=>openBank()),
    mkBtn('tycTDone',tr('Summary'),()=>finishGame()),
    mkBtn('tycTShare',tr('Challenge a friend'),()=>self.OSLO_RETRO?.shareLink('tycoon','Railroad Tycoon: Kristiania (1896)',netWorth(),'kr')));
  wrap.append(top,mid,bot);document.body.append(wrap);
  G.uiEl=wrap;G.cv=cv;G.ctx=cv.getContext('2d');
  // Pointer controls: pan, zoom, click stations/tracks
  const resize=()=>{const r=cv.getBoundingClientRect();cv.width=Math.max(1,Math.floor(r.width));cv.height=Math.max(1,Math.floor(r.height))};
  addEventListener('resize',()=>{if(active())resize()});G.resize=resize;
  cv.addEventListener('pointerdown',e=>{
    const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    G.drag={sx,sy,px:G.panX,py:G.panY,moved:false}});
  cv.addEventListener('pointermove',e=>{
    const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    if(G.drag){
      const dx=sx-G.drag.sx,dy=sy-G.drag.sy;
      if(hyp(dx,dy)>5)G.drag.moved=true;
      if(G.drag.moved){G.panX=G.drag.px-dx/G.zoom;G.panY=G.drag.py+dy/G.zoom;return}}
    const[wx,wy]=s2w(sx,sy);G.hover=nearestStation(wx,wy,26/G.zoom)});
  cv.addEventListener('pointerup',e=>{
    if(!G.drag)return;const wasMove=G.drag.moved;G.drag=null;
    if(wasMove||G.news||G.modal)return;
    const r=cv.getBoundingClientRect(),[wx,wy]=s2w(e.clientX-r.left,e.clientY-r.top);
    const st_=nearestStation(wx,wy,30/G.zoom);
    if(G.tool==='track'){
      if(!st_){G.sel=null;return}
      if(!G.sel){G.sel=st_;self.Sound?.tap?.()}
      else if(G.sel.id===st_.id)G.sel=null;
      else{buildTrack(G.sel,st_);G.sel=st_}}
    else if(G.tool==='double'){
      const trk=nearestTrack(wx,wy,22/G.zoom);if(trk)upgradeDouble(trk)}
    else if(st_){openStation(st_)}
    renderHud()});
  cv.addEventListener('wheel',e=>{e.preventDefault();const f=e.deltaY<0?1.15:1/1.15;G.zoom=clamp(G.zoom*f,0.032,0.34)},{passive:false})}

function nearestStation(wx,wy,maxD){
  let best=null,bd=maxD;
  for(const s of G.stations){const d=hyp(s.x-wx,s.y-wy);if(d<bd){bd=d;best=s}}
  return best}
function nearestTrack(wx,wy,maxD){
  let best=null,bd=maxD;
  for(const t of G.tracks){
    const a=stById(t.a),b=stById(t.b);if(!a||!b)continue;
    const dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy||1,u=clamp(((wx-a.x)*dx+(wy-a.y)*dy)/L2,0,1);
    const d=hyp(wx-(a.x+dx*u),wy-(a.y+dy*u));if(d<bd){bd=d;best=t}}
  return best}

function renderHud(){
  const hud=$('tycStats');if(!hud)return;
  const nw=netWorth();
  hud.innerHTML='';
  const addChip=(lbl,val,col)=>{const sp=el('span','');sp.innerHTML=`<small style="opacity:.75">${lbl}</small> <b style="color:${col||'#ffd23c'}">${val}</b>`;hud.append(sp)};
  addChip('',`${tr(MONTHS[G.month-1])} ${G.year}${G.olympicBoom?' 🏅':''}`,'#fff');
  addChip(tr('Cash'),fmtKr(G.cash),G.cash>=0?'#37d67a':'#ff5a4a');
  if(G.debt>0)addChip(tr('Debt'),fmtKr(G.debt),'#ff7a59');
  addChip(tr('Stock'),G.stock+' kr','#ffd23c');
  addChip(tr('Net worth'),fmtKr(nw),'#fff');
  addChip(tr('Trains'),String(G.trains.length),'#7fb3d5');
  for(const b of document.querySelectorAll('#tycSpd button')){
    const on=+b.dataset.spd===G.speed;b.style.background=on?'#ffd23c':'';b.style.color=on?'#16181c':''}
  for(const[id,k]of[['tycTTrack','track'],['tycTDbl','double'],['tycTInfo','info']]){
    const b=$(id);if(b){const on=G.tool===k;b.style.background=on?'#ffd23c':'';b.style.color=on?'#16181c':''}}}

function closeModal(){
  G.news=null;G.modal=null;
  const m=$('tycModal');if(m)m.style.display='none';
  if(G.speed===0&&G.prevSpeed)G.speed=G.prevSpeed;
  renderHud()}

function renderModal(){
  const m=$('tycModal');if(!m)return;m.textContent='';
  if(G.news){
    m.style.display='block';
    const hd=el('div','');hd.style.cssText='border-bottom:2px solid #211a11;padding-bottom:6px;margin-bottom:8px;text-align:center';
    hd.append(el('small','','AFTENPOSTEN · '+G.news.date),el('h3','',G.news.title));
    m.append(hd,el('p','',G.news.body));
    const ok=el('button','pri',tr('OK'));ok.style.cssText='margin-top:12px;width:100%';ok.onclick=closeModal;m.append(ok);return}
  if(!G.modal){m.style.display='none';return}
  m.style.display='block';
  const hdr=(title)=>{const h=el('div','');h.style.cssText='display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #5a4222;padding-bottom:6px;margin-bottom:10px';const t=el('h3','',title);t.style.margin='0';const x=el('button','sec','✕');x.style.cssText='min-height:32px;padding:0 10px;color:#211a11;border-color:#5a4222;background:transparent';x.onclick=closeModal;h.append(t,x);m.append(h)};
  if(G.modal==='trains'){
    hdr(tr('Rolling stock & routes'));
    if(!G.tracks.length){m.append(el('p','',tr('Build a track between two stations first!')));return}
    const owned=G.stations.filter(s=>s.owned);
    const sA=el('select',''),sB=el('select','');
    for(const s of owned){const o1=el('option','',s.name);o1.value=s.id;sA.append(o1);const o2=el('option','',s.name);o2.value=s.id;sB.append(o2)}
    if(owned.length>1)sB.selectedIndex=owned.length-1;
    const row=el('div','');row.style.cssText='display:flex;gap:8px;margin-bottom:10px;align-items:center';
    row.append(el('span','',tr('Route')+':'),sA,el('span','','↔'),sB);m.append(row);
    for(const sp of availableTrains()){
      const d=el('div','');d.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(90,66,34,.25);gap:8px';
      const info=el('div','');info.innerHTML=`<b>${sp.name}</b><br><small>${tr('Speed')} ${sp.spd} · ${tr('Capacity')} ${sp.cap} · ${tr('Hill power')} ${Math.round(sp.hill*100)}%</small>`;
      const b=el('button','pri',fmtKr(sp.cost));b.style.cssText='min-height:36px;padding:4px 12px;font-size:13px';
      b.onclick=()=>{
        if(G.cash<sp.cost){say(tr('Not enough cash'),1600);self.Sound?.buzz?.();return}
        if(sA.value===sB.value||!findPath(sA.value,sB.value)){say(tr('Pick two connected stations'),1800);return}
        G.cash-=sp.cost;G.expYr+=sp.cost;G.trains.push(mkTrain(sp,sA.value,sB.value));
        self.Sound?.whistle?.();closeModal()};
      d.append(info,b);m.append(d)}}
  else if(G.modal==='bank'){
    hdr(tr('Stock market & Bank'));
    const stats=el('p','');stats.innerHTML=`<b>${tr('Cash')}:</b> ${fmtKr(G.cash)} · <b>${tr('Debt')}:</b> ${fmtKr(G.debt)} · <b>${tr('Stock')}:</b> ${G.stock} kr`;
    m.append(stats);
    const br=el('div','');br.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:10px 0';
    const iss=el('button','pri',tr('Issue bond')+' (+kr 100 000)');iss.style.cssText='min-height:36px;padding:4px 12px;font-size:13px';
    iss.onclick=()=>{G.cash+=100000;G.debt+=100000;self.Sound?.tap?.();renderModal();renderHud()};
    const rep=el('button','sec',tr('Repay bond')+' (−kr 100 000)');rep.style.cssText='min-height:36px;padding:4px 12px;font-size:13px;color:#211a11;border-color:#5a4222;background:transparent';
    rep.onclick=()=>{if(G.debt<100000||G.cash<100000){say(tr('Need kr 100 000 cash & debt'),1600);return}G.cash-=100000;G.debt-=100000;self.Sound?.safe?.();renderModal();renderHud()};
    br.append(iss,rep);m.append(br);
    m.append(el('h4','',tr('Competitor shares')));
    for(const r of G.rivals)if(r.active){
      const d=el('div','');d.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(90,66,34,.25);gap:8px';
      const cost1=r.sharePrice*250;
      const inf=el('div','');inf.innerHTML=`<b>${r.name}</b><br><small>${r.sharePrice} kr · ${tr('Owned')}: ${r.shares}</small>`;
      const buy=el('button','pri',tr('Buy')+' ('+fmtKr(cost1)+')');buy.style.cssText='min-height:32px;padding:2px 10px;font-size:12px';
      buy.onclick=()=>{if(G.cash<cost1){say(tr('Not enough cash'),1400);return}G.cash-=cost1;r.shares++;self.Sound?.tap?.();renderModal();renderHud()};
      const sell=el('button','sec',tr('Sell'));sell.style.cssText='min-height:32px;padding:2px 10px;font-size:12px;color:#211a11;border-color:#5a4222;background:transparent';
      sell.onclick=()=>{if(r.shares<=0)return;G.cash+=cost1;r.shares--;self.Sound?.safe?.();renderModal();renderHud()};
      const grp=el('div','');grp.style.cssText='display:flex;gap:4px';grp.append(buy,sell);d.append(inf,grp);m.append(d)}}
  else if(G.modal?.station){
    const s=G.modal.station;hdr(s.name+' ('+Math.round(s.z)+' moh.)');
    const tierN=['','Holdeplass','Stasjon','Knutepunkt'][s.tier]||tr('Unbuilt');
    m.append(el('p','',`${tr('Status')}: <b>${tierN}</b>`));
    const cg=Object.entries(s.cargo).filter(([,v])=>v>0).map(([k,v])=>`${tr(CARGO[k].n)}: ${v}`).join(' · ')||tr('None waiting');
    m.append(el('p','',tr('Waiting cargo')+': '+cg));
    if(s.owned&&s.tier<3){
      const cost=s.tier===1?35000:75000;
      const up=el('button','pri',tr('Upgrade station')+' ('+fmtKr(cost)+')');
      up.style.marginTop='10px';up.onclick=()=>{upgradeStation(s);renderModal()};m.append(up)}}}

function openTrains(){G.modal='trains';G.news=null;renderModal()}
function openBank(){G.modal='bank';G.news=null;renderModal()}
function openStation(s){G.modal={station:s};G.news=null;renderModal()}

function finishGame(){
  saveBest();const nw=netWorth();
  G.ended=true;if(G.uiEl)G.uiEl.style.display='none';
  S.mode='tycdone';st.hold=true;
  const wonDaily=self.OSLO_RETRO?.checkDaily('tycoon','',nw);
  if(nw>=600000||wonDaily)self.Sound?.fanfare?.();else self.Sound?.cheer?.();
  card(c=>{
    c.append(el('p','over','Railroad Tycoon: Kristiania · '+G.year),el('h2','',fmtKr(nw)));
    c.append(el('p','',tr(rankOf(nw))));
    const L=el('div','res one');
    const row=(k,v)=>{const r=el('div','who');r.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(r)};
    row(tr('Stations connected'),G.stations.filter(s=>s.owned).length+' / '+G.stations.length);
    row(tr('Tracks laid'),G.tracks.length);
    row(tr('Trains running'),G.trains.length);
    row(tr('Cargo delivered'),G.delivered);
    c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'tycoon','',nw,false,'kr');
    const B=el('div','btns'),ct=el('button','pri',tr('Continue building')),ng=el('button','sec',tr('New game')),me=el('button','sec',tr('Menu'));
    ct.onclick=()=>{card(null);S.mode='tycplay';if(G.uiEl)G.uiEl.style.display='flex';G.resize?.()};
    ng.onclick=start;me.onclick=toMenu;
    B.append(ct,ng,shareBtn('tycoon','Railroad Tycoon: Kristiania (1896)',nw),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){ct.click();return true}}})}

// ---- Entry points
function menu(){
  if(!st.ready)return;
  setHash('tycoon');S.mode='tycmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;
  if(G.uiEl)G.uiEl.style.display='none';
  const rec=store();
  card(c=>{
    c.append(el('p','over','Kristiania · 1896'),el('h2','','Railroad Tycoon: Oslo'));
    c.append(el('p','',tr('Classic Sid Meier-style railway strategy on real Oslo terrain! Start A/S Holmenkolbanen in 1896, climb from Majorstuen to Besserud and Frognerseteren, dig the 1928 tunnel to Nationaltheatret, and connect the whole city.')));
    if(rec.best>0)c.append(el('p','dim',tr('Best net worth')+': '+fmtKr(rec.best)+' · '+tr('Stations')+': '+rec.stations));
    self.OSLO_RETRO?.appendBeat(c,el,'tycoon','',0,false,'kr');
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start 1896')));go.onclick=start;me.onclick=toMenu;
    B.append(go,shareBtn('tycoon','Railroad Tycoon: Kristiania (1896)',rec.best||0),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){start();return true}}})}

function start(){
  if(!st.ready)return;
  card(null);ensureUI();initGame();S.mode='tycplay';st.hold=true;
  G.uiEl.style.display='flex';G.resize?.();renderHud()}

function tick(dt){
  if(S.mode!=='tycplay')return;
  for(let i=G.popups.length-1;i>=0;i--){G.popups[i].t+=dt;if(G.popups[i].t>=G.popups[i].life)G.popups.splice(i,1)}
  if(G.speed>0&&!G.news&&!G.modal){
    G.accT+=dt*G.speed;
    while(G.accT>=3.0){G.accT-=3.0;monthlyTick()}
    stepTrains(dt)}
  if((G.hudT-=dt)<=0){G.hudT=.35;renderHud()}
  drawMap()}

function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.85,.65,.18],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<50)tag('tychi','E  Railroad Tycoon: Oslo',ENTRY.x,ENTRY.y,2.6,'stop','#7d4e2d')}}

const hint=()=>!active()&&!pl.car&&!pl.ride&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?'E  Railroad Tycoon: Oslo':'';
const word=()=>!active()&&!pl.car&&!pl.ride&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?'Railroad Tycoon':'';
const use=()=>!active()&&!pl.car&&!pl.ride&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?(menu(),true):false;
const key=k=>{if(S.mode==='tycplay'&&(k==='Enter'||k==='Space')&&G.news){closeModal();return true}return false};

if($('bTycoon'))$('bTycoon').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,active,flying,menu,start,air:()=>null,tick,frame,hud:()=>S.mode==='tycplay',mini:()=>{},map:(c,X,Y)=>{const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#7d4e2d';c.strokeStyle='#ffd23c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()},hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){if(G.uiEl)G.uiEl.style.display='none';G.news=null;G.modal=null}}}
