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

// Period-authentic map eras (0: 1896 Kristiania lithograph, 1: 1925 Oslo linen map, 2: 1960 T-bane city plan, 3: 1995 modern)
const ERAS=[
  {id:0,from:1896,label:'KART OVER KRISTIANIA',sub:'Litografisk kart · 1896–1924',font:"Georgia,'Times New Roman',serif",
   fjord:[56,94,122],edge:'#244257',bg:'#d9c89f',grid:'rgba(88,68,38,.14)',river:'#467696',
   bands:[[1.5,232,216,178],[40,222,204,162],[110,205,190,142],[210,185,172,122],[320,166,154,108],[430,148,136,96]],
   cStep:35,cDark:[46,42,36],grain:10,cityCol:'rgba(148,96,64,.22)',cityEdge:'rgba(98,58,36,.22)',
   treeCol:'rgba(62,88,52,.62)',railOuter:'#2c2116',railInner:'#e8c87a',lblBg:'rgba(244,234,208,.94)',lblFg:'#23190f',lblBd:'#5a4222',serif:true,ripple:true},
  {id:1,from:1925,label:'BYKART OVER OSLO',sub:'Mellomkrigskart · 1925–1959',font:"'Trebuchet MS',Georgia,serif",
   fjord:[84,132,164],edge:'#3b6482',bg:'#dcd8be',grid:'rgba(80,76,60,.10)',river:'#5a94ba',
   bands:[[1.5,239,232,208],[40,226,222,194],[110,205,212,172],[210,184,198,150],[320,168,184,134],[430,152,168,120]],
   cStep:45,cDark:[30,26,22],grain:4,cityCol:'rgba(182,128,100,.22)',cityEdge:'rgba(120,76,58,.18)',
   treeCol:'rgba(64,112,68,.46)',railOuter:'#23201b',railInner:'#f2ca4e',lblBg:'rgba(248,244,230,.94)',lblFg:'#1e1b16',lblBd:'#5a5244',serif:true,ripple:false},
  {id:2,from:1960,label:'OSLO T-BANE & BYKART',sub:'Byplankart · 1960–1994',font:'Overpass,sans-serif',
   fjord:[116,162,196],edge:'#6a96b8',bg:'#e6e8df',grid:'rgba(60,72,84,.08)',river:'#7ab0d6',
   bands:[[1.5,240,240,232],[40,228,232,216],[110,210,222,196],[210,194,210,178],[320,180,198,164],[430,168,186,152]],
   cStep:60,cDark:[18,16,14],grain:0,cityCol:'rgba(182,176,166,.26)',cityEdge:'rgba(128,124,116,.14)',
   treeCol:'rgba(84,132,86,.30)',railOuter:'#1f262e',railInner:'#ec700c',lblBg:'rgba(255,255,255,.94)',lblFg:'#182028',lblBd:'#42505e',serif:false,ripple:false},
  {id:3,from:1995,label:'STOR-OSLO',sub:'Moderne kart · 1995–',font:'Overpass,sans-serif',
   fjord:[124,180,222],edge:'#5d9ac8',bg:'#edf0ec',grid:'rgba(40,60,80,.06)',river:'#6eb4e8',
   bands:[[1.5,244,246,242],[40,234,240,228],[110,218,230,210],[210,202,220,194],[320,190,210,182],[430,180,200,172]],
   cStep:80,cDark:[12,10,8],grain:0,cityCol:'rgba(196,202,208,.30)',cityEdge:'rgba(150,158,166,.12)',
   treeCol:'rgba(76,142,84,.24)',railOuter:'#161c22',railInner:'#e63946',lblBg:'rgba(20,28,36,.90)',lblFg:'#ffffff',lblBd:'#e63946',serif:false,ripple:false}
];
const eraForYear=y=>y>=1995?3:y>=1960?2:y>=1925?1:0;
const curEraIdx=()=>G.eraPin>=0?G.eraPin:eraForYear(G.year);
const curEra=()=>ERAS[curEraIdx()];

// Historic station names evolving with Oslo's real timeline
const HIST_NAMES={
  jbt:y=>y>=1980?'Oslo S':y>=1925?'Jernbanetorget':'Østbanen',
  akb:y=>y>=1986?'Aker brygge':'Vestbanen',
  bes:y=>y>=1915?'Besserud':'Holmenkollen',
  hko:y=>y>=1915?'Holmenkollen':'Tryvandsveien',
  sto:y=>y>=1987?'Stortinget':'Wessels plass',
  ull:y=>y>=1926?'Ullevål stadion':'Ullevål',
  eke:y=>y>=2013?'Ekebergparken':'Ekeberg'
};
const stName=(s,y=G.year)=>HIST_NAMES[s.id]?HIST_NAMES[s.id](y):s.name;

// Real Akerselva river spine (north to Bjørvika fjord) & Sognsvannet lake
const AKERSELVA=[[1960,6650],[1720,5750],[1120,4750],[820,4180],[580,3150],[380,2200],[420,1650],[560,1150],[460,550],[240,180],[120,-80]];
const SOGNSVANNET={x:-880,y:6820,rx:410,ry:520};

// Historic district footprints [name1896, name1925, x, y, r, fromEra]
const URBAN_BLOBS=[
  ['Kristiania','Oslo',-420,480,1150,0],
  ['Grünerløkka','Grünerløkka',580,1320,680,0],
  ['Frogner','Frogner',-1820,1050,740,0],
  ['Majorstuen','Majorstuen',-1960,2240,560,0],
  ['Tøyen','Tøyen',1380,720,640,0],
  ['Sagene','Sagene',180,2650,580,1],
  ['Vestre Aker','Ullevål',-1020,3950,620,1],
  ['Grefsen','Grefsen',1650,3500,660,1],
  ['Slemdal','Slemdal',-3100,4550,540,1],
  ['Smestad','Smestad',-3650,3020,540,1],
  ['Helsfyr','Helsfyr',2850,320,760,2],
  ['Røa','Røa',-5850,4100,660,2],
  ['Ryen','Ryen',3020,-1600,720,2],
  ['Lambertseter','Bergkrystallen',3920,-4550,820,2]
];

const mkRng=seed=>{let s=seed|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};

// ---- State
const G={
  year:1896,month:1,accT:0,speed:1,prevSpeed:1,eraPin:-1,
  cash:240000,debt:0,stock:100,ownShares:100,
  revYr:0,expYr:0,revLast:0,expLast:0,delivered:0,
  tool:'track', // 'track' | 'double' | 'info'
  sel:null,hover:null,hoverPos:null,
  stations:[],tracks:[],trains:[],rivals:[],popups:[],
  eventsSeen:{},news:null,modal:null,
  panX:-1800,panY:2900,zoom:0.085,drag:null,
  terrCache:{},terrHgt:null,trees:[],terrW:210,terrH:210,
  uiEl:null,cv:null,ctx:null,hudT:0,
  olympicBoom:false,tunnelCrisis:false,ended:false
};

const active=()=>/^tyc(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.tycoon)mem.tycoon={best:0,stations:0,tracks:0,delivered:0};return mem.tycoon};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'kr',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
const stById=id=>G.stations.find(s=>s.id===id);
const trackBetween=(a,b)=>{const k=pairKey(a,b);return G.tracks.find(t=>t.key===k)};
const hg=(x,y)=>{try{return Math.max(0,world.hg(x,y)||0)}catch(e){return 0}};

function netWorth(){
  const trVal=G.tracks.reduce((a,t)=>a+t.cost*(t.dbl?1.7:1)*0.65,0);
  const trainVal=G.trains.reduce((a,tr_)=>a+tr_.cost*0.65,0);
  const stVal=G.stations.filter(s=>s.owned).reduce((a,s)=>a+s.tier*25000,0);
  const rivSh=G.rivals.reduce((a,r)=>a+r.shares*r.sharePrice*250,0);
  return Math.round(G.cash+trVal+trainVal+stVal+rivSh-G.debt)}

function sampleHeights(){
  if(G.terrHgt)return G.terrHgt;
  const W=G.terrW,H=G.terrH,hs=new Float32Array(W*H);
  for(let j=0;j<H;j++){
    const wy=BOUNDS.y1-(j/(H-1))*(BOUNDS.y1-BOUNDS.y0);
    for(let i=0;i<W;i++){
      const wx=BOUNDS.x0+(i/(W-1))*(BOUNDS.x1-BOUNDS.x0);
      hs[j*W+i]=hg(wx,wy)}}
  G.terrHgt=hs;
  // Generate deterministic stylized pine trees in Nordmarka, Holmenkollen & Ekeberg!
  const rng=mkRng(18960217);G.trees=[];
  for(let k=0;k<420;k++){
    const wx=BOUNDS.x0+rng()*(BOUNDS.x1-BOUNDS.x0),wy=BOUNDS.y0+rng()*(BOUNDS.y1-BOUNDS.y0);
    const h=hg(wx,wy);
    if(h>125||(wy<-900&&wx>-300&&wx<2400&&h>55))G.trees.push({x:wx,y:wy,s:0.75+rng()*0.65,e:wy>5600||h>260?0:h>180?1:2})}
  return hs}

function buildTerrain(eraIdx=curEraIdx()){
  if(G.terrCache[eraIdx])return G.terrCache[eraIdx];
  const E=ERAS[eraIdx],W=G.terrW,H=G.terrH,hs=sampleHeights();
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const ctx=c.getContext('2d'),img=ctx.createImageData(W,H),d=img.data;
  const rng=mkRng(1896+eraIdx*97);
  // Precompute land-distance-like water mask for engraved coastal ripple lines in Era 0
  const isWater=k=>hs[k]<=1.5;
  for(let j=0;j<H;j++){
    for(let i=0;i<W;i++){
      const idx=j*W+i,h=hs[idx],p=idx*4;
      const hx=i<W-1?hs[idx+1]:h,hy=j<H-1?hs[idx+W]:h;
      const shade=clamp(((h-hx)*0.65+(h-hy)*0.65)*0.085,-0.17,0.17);
      let r,g,b;
      if(h<=1.5){
        r=E.fjord[0];g=E.fjord[1];b=E.fjord[2];
        // Engraved coastal bathymetry ripple lines on Kristianiafjorden (Era 0)!
        if(E.ripple){
          let shore=false;
          for(let rad=1;rad<=5;rad+=2){
            if((i>=rad&&!isWater(idx-rad))||(i+rad<W&&!isWater(idx+rad))||(j>=rad&&!isWater(idx-rad*W))||(j+rad<H&&!isWater(idx+rad*W))){
              if(rad===1||rad===3||rad===5){shore=rad;break}}}
          if(shore===1){r-=18;g-=18;b-=14}
          else if(shore===3||shore===5){r+=18;g+=20;b+=18}}}
      else{
        let bd=E.bands[0];
        for(const q of E.bands)if(h>=q[0])bd=q;
        r=bd[1];g=bd[2];b=bd[3];
        // Crisp contour lines every cStep metres
        const band=Math.floor(h/E.cStep);
        if((i<W-1&&Math.floor(hx/E.cStep)!==band)||(j<H-1&&Math.floor(hy/E.cStep)!==band)){r-=E.cDark[0];g-=E.cDark[1];b-=E.cDark[2]}
        // Subtle antique paper hachure / hill-shade
        r*=1+shade;g*=1+shade;b*=1+shade}
      if(E.grain){const n=(rng()-.5)*E.grain;r+=n;g+=n*0.9;b+=n*0.7}
      d[p]=clamp(r,0,255);d[p+1]=clamp(g,0,255);d[p+2]=clamp(b,0,255);d[p+3]=255}}
  ctx.putImageData(img,0,0);
  G.terrCache[eraIdx]=c;return c}

function initGame(){
  G.eraPin=-1;buildTerrain(0);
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
  G.panX=-2300;G.panY=3300;G.zoom=Math.min(Math.max(innerWidth/8800,innerHeight/8200),0.14)*1.12;
  showNews('17. februar 1896','A/S Holmenkolbanen stiftet!','Halvor Emil Heyerdahl og Albert Fenger-Krog har stiftet selskapet! Bygg din første elektriske forstadsbane fra Majorstuen opp til Slemdal og Holmenkollen (Besserud).');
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
    if(G.year===1925&&!G.eventsSeen.y1925){
      G.eventsSeen.y1925=true;
      showNews('1. januar 1925 · Byskifte!','Kristiania blir Oslo!','Hovedstaden tar tilbake sitt gamle navn! Kartet oppdateres til det nye bykartet over Oslo, og Østbanen blir Jernbanetorget.')}
    if(G.year===1928&&!G.eventsSeen.y1928&&!G.eventsSeen.tunnel){
      G.eventsSeen.y1928=true;
      showNews('1928 · Ny æra','Gullfisken er her!','Nye moderne vogner er klare til kjøp. Klarer du å bygge undergrunnstunnelen Majorstuen → Nationaltheatret?')}
    if(G.year===1933&&!G.eventsSeen.y1933&&G.debt>0){
      G.eventsSeen.y1933=true;
      showNews('1933 · Høyesterett','Erstatningskrav etter tunnelbyggingen','Bygningsskader ved Valkyrie plass koster dyrt — hold gjelden nede eller utsted en obligasjon i Børs & Bank!')}
    if(G.year===1952&&!G.eventsSeen.y1952){
      G.eventsSeen.y1952=true;
      showNews('Februar 1952 · Vinter-OL!','OL i Oslo — Holmenkollen koker!','Tusenvis strømmer til bakken! Passasjerinntektene til Besserud, Holmenkollen og Frognerseteren er doblet hele året, og HøKa-trikken er klar!')}
    if(G.year===1960&&!G.eventsSeen.y1960){
      G.eventsSeen.y1960=true;
      showNews('1960 · Ny kartæra','Byen vokser østover!','Kartet skifter til 1960-tallets byplankart. Nye drabantbyer vokser fram rundt Helsfyr, Ryen og Lambertseter!')}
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

function drawPine(ctx,sx,sy,sz,col){
  ctx.fillStyle=col;
  ctx.beginPath();ctx.moveTo(sx,sy-sz*1.6);ctx.lineTo(sx-sz*0.85,sy+sz*0.3);ctx.lineTo(sx+sz*0.85,sy+sz*0.3);ctx.closePath();ctx.fill();
  ctx.fillRect(sx-0.8,sy+sz*0.3,1.6,sz*0.5)}

function drawCompass(ctx,cx,cy,E){
  ctx.save();ctx.translate(cx,cy);
  ctx.fillStyle=E.lblBg;ctx.strokeStyle=E.lblBd;ctx.lineWidth=1.8;
  ctx.beginPath();ctx.arc(0,0,26,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,22,0,Math.PI*2);ctx.lineWidth=.8;ctx.stroke();
  // Star points
  for(let k=0;k<4;k++){
    ctx.save();ctx.rotate(k*Math.PI/2);
    ctx.fillStyle=k===0?'#b52a20':E.lblBd;
    ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(4,0);ctx.lineTo(0,-3);ctx.closePath();ctx.fill();
    ctx.fillStyle=k===0?'#6e1710':E.lblBg;
    ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(-4,0);ctx.lineTo(0,-3);ctx.closePath();ctx.fill();
    ctx.restore()}
  ctx.font=`900 10px ${E.font}`;ctx.fillStyle=E.lblFg;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('N',0,-29.5);
  ctx.restore()}

function drawScaleBar(ctx,x,y,E){
  const pxKm=1000*G.zoom,km=pxKm>120?1:pxKm>45?2:4,w=pxKm*km;
  ctx.save();
  ctx.fillStyle=E.lblBg;ctx.strokeStyle=E.lblBd;ctx.lineWidth=1.2;
  ctx.beginPath();ctx.roundRect(x-8,y-22,w+32,30,4);ctx.fill();ctx.stroke();
  const segs=2,sw=w/segs;
  for(let i=0;i<segs;i++){ctx.fillStyle=i%2===0?E.lblFg:E.lblBg;ctx.fillRect(x+i*sw,y-6,sw,6);ctx.strokeRect(x+i*sw,y-6,sw,6)}
  ctx.font=`700 10px ${E.font}`;ctx.fillStyle=E.lblFg;ctx.textAlign='center';
  ctx.fillText('0',x,y-11);ctx.fillText((km/2).toString().replace('.',','),x+sw,y-11);ctx.fillText(km+' km',x+w+4,y-11);
  ctx.restore()}

function drawSleepers(ctx,x1,y1,x2,y2,col,step=11,half=5){
  const dx=x2-x1,dy=y2-y1,L=hyp(dx,dy);if(L<1)return;
  const nx=-dy/L,ny=dx/L;
  ctx.strokeStyle=col;ctx.lineWidth=1.6;
  ctx.beginPath();
  for(let s=step*0.5;s<L;s+=step){
    const px=x1+dx*(s/L),py=y1+dy*(s/L);
    ctx.moveTo(px-nx*half,py-ny*half);ctx.lineTo(px+nx*half,py+ny*half)}
  ctx.stroke()}

function drawMap(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx)return;
  const W=cv.width,H=cv.height,ei=curEraIdx(),E=ERAS[ei],terr=buildTerrain(ei);
  const effYear=G.eraPin>=0?[1896,1935,1975,2010][G.eraPin]:G.year;
  ctx.fillStyle=E.bg;ctx.fillRect(0,0,W,H);
  // 1. Era-authentic topographic Oslo terrain canvas
  if(terr){
    const [x0,y1]=w2s(BOUNDS.x0,BOUNDS.y1),[x1,y0]=w2s(BOUNDS.x1,BOUNDS.y0);
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(terr,x0,y1,x1-x0,y0-y1)}
  // 2. Subtle drafting / surveying grid
  ctx.strokeStyle=E.grid;ctx.lineWidth=1;
  for(let gx=-6000;gx<=4000;gx+=1000){const[sx]=w2s(gx,0);ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx,H);ctx.stroke()}
  for(let gy=-5000;gy<=8000;gy+=1000){const[,sy]=w2s(0,gy);ctx.beginPath();ctx.moveTo(0,sy);ctx.lineTo(W,sy);ctx.stroke()}
  // 3. Expanding historical urban districts (soft radial wash + subtle vintage blocks, no harsh ovals!)
  for(const[n0,n1,bx,by,br,fe]of URBAN_BLOBS){
    if(ei<fe)continue;
    const grow=1+(ei-fe)*0.22;
    const[sx,sy]=w2s(bx,by),sr=br*grow*G.zoom;
    if(sx+sr<0||sx-sr>W||sy+sr<0||sy-sr>H)continue;
    const g=ctx.createRadialGradient(sx,sy,sr*0.15,sx,sy,sr);
    g.addColorStop(0,E.cityCol);g.addColorStop(0.7,E.cityCol);g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;
    ctx.beginPath();ctx.arc(sx,sy,sr,0,Math.PI*2);ctx.fill()}
  // 4. Real Sognsvannet lake & winding Akerselven/Akerselva river!
  {const[lx,ly]=w2s(SOGNSVANNET.x,SOGNSVANNET.y);
    ctx.fillStyle=E.river;ctx.strokeStyle=E.edge;ctx.lineWidth=1.4;
    ctx.beginPath();ctx.ellipse(lx,ly,SOGNSVANNET.rx*G.zoom,SOGNSVANNET.ry*G.zoom,0.25,0,Math.PI*2);ctx.fill();ctx.stroke()}
  ctx.save();ctx.strokeStyle=E.edge;ctx.lineWidth=Math.max(3,5.5*G.zoom/0.09);ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();AKERSELVA.forEach(([x,y],i)=>{const[sx,sy]=w2s(x,y);i?ctx.lineTo(sx,sy):ctx.moveTo(sx,sy)});ctx.stroke();
  ctx.strokeStyle=E.river;ctx.lineWidth=Math.max(1.8,3.6*G.zoom/0.09);ctx.stroke();ctx.restore();
  // 5. Stylized pine forest symbols across Nordmarka, Holmenkollen & Ekeberg!
  if(G.zoom>0.036){
    const sz=clamp(4.8*(G.zoom/0.085),2.8,7.5);
    for(const t of G.trees){
      if(ei>t.e+1)continue;
      const[sx,sy]=w2s(t.x,t.y);
      if(sx<-12||sy<-12||sx>W+12||sy>H+12)continue;
      drawPine(ctx,sx,sy,sz*t.s,E.treeCol)}}
  // 6. Antique geographic watermark labels (Kristianiafjorden / Oslofjorden, Nordmarka, Vestre Aker, Bygdø, Akerselven!)
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  const geo=(txt,x,y,sz,col,italic=false)=>{
    const[sx,sy]=w2s(x,y);if(sx<-120||sy<-40||sx>W+120||sy>H+40)return;
    ctx.font=`${italic?'italic ':''}700 ${Math.round(sz)}px ${E.font}`;
    ctx.fillStyle=col;ctx.fillText(txt,sx,sy)};
  const wCol=ei===0?'rgba(232,220,192,.82)':'rgba(255,255,255,.82)';
  const lCol=ei<=1?'rgba(58,42,24,.58)':'rgba(48,64,78,.52)';
  geo(ei===0?'KRISTIANIAFJORDEN':'OSLOFJORDEN',-1850,-2300,15,wCol,true);
  geo(ei===0?'NORDMARKA':'NORDMARKA',-2900,7200,14,lCol,true);
  geo(ei===0?'VESTRE AKER':'VESTKANTEN',-4400,2600,12,lCol,true);
  geo(ei===0?'ØSTRE AKER':'GRORUDDALEN',2600,2100,12,lCol,true);
  geo(ei===0?'Bygdø':'Bygdøy',-3250,-850,11,lCol,true);
  geo(ei===0?'Akerselven':'Akerselva',640,2600,10,E.edge,true);
  geo(ei===0?'KRISTIANIA':'OSLO',-420,-420,18,lCol,false);
  geo('Sognsvannet',SOGNSVANNET.x,SOGNSVANNET.y+580,10,E.edge,true);
  ctx.restore();
  // 7. Rival tracks (dashed vintage colors)
  for(const r of G.rivals)if(r.active){
    ctx.strokeStyle=r.col;ctx.globalAlpha=.55;ctx.lineWidth=3.2;ctx.setLineDash([7,6]);
    for(const[aid,bid]of r.tracks){
      const a=stById(aid),b=stById(bid);if(!a||!b)continue;
      const[x1,y1]=w2s(a.x,a.y),[x2,y2]=w2s(b.x,b.y);
      ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
    ctx.setLineDash([]);ctx.globalAlpha=1}
  // 8. Track build preview when hovering in 'track' tool
  if(G.tool==='track'&&G.sel&&G.hover&&G.sel.id!==G.hover.id){
    const chk=canBuild(G.sel,G.hover);
    const[x1,y1]=w2s(G.sel.x,G.sel.y),[x2,y2]=w2s(G.hover.x,G.hover.y);
    ctx.strokeStyle=chk.ok?'#c8102e':'#ff4a3a';ctx.lineWidth=4;ctx.setLineDash([9,6]);
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([]);
    const lbl=chk.ok?`${chk.km.toFixed(1)} km · Δ${chk.climb} m${chk.tunnel?' · Tunnel':''} · ${fmtKr(chk.cost)}`:chk.why;
    ctx.font=`700 13px ${E.font}`;const tw=ctx.measureText(lbl).width+16;
    const mx=(x1+x2)/2,my=(y1+y2)/2-22;
    ctx.fillStyle='rgba(20,18,14,.92)';ctx.beginPath();ctx.roundRect(mx-tw/2,my-13,tw,24,6);ctx.fill();
    ctx.fillStyle=chk.ok?'#ffd23c':'#ff7a6a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(lbl,mx,my-1)}
  // 9. Player tracks (1896 cross-tie sleepers -> 1925 deco rail -> 1960/1995 crisp metro tubes!)
  for(const t of G.tracks){
    const a=stById(t.a),b=stById(t.b);if(!a||!b)continue;
    const[x1,y1]=w2s(a.x,a.y),[x2,y2]=w2s(b.x,b.y);
    ctx.lineCap='round';
    if(ei<=1&&!t.tunnel)drawSleepers(ctx,x1,y1,x2,y2,E.railOuter,t.dbl?9:12,t.dbl?6.5:4.5);
    ctx.strokeStyle=E.railOuter;ctx.lineWidth=t.dbl?9:5.5;
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    ctx.strokeStyle=t.tunnel?(ei<=1?'#6fa4c8':'#2980b9'):E.railInner;
    ctx.lineWidth=t.dbl?4.4:2.2;
    if(t.tunnel)ctx.setLineDash([8,5]);
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    ctx.setLineDash([])}
  // 10. Stations (diamond depots in 1896, square brass in 1925, crisp roundels in 1960+)
  const LBL_OFF={sto:[-4,-24],nat:[-36,-2],akb:[-22,16],jbt:[24,14],fro:[24,-2],hko:[-34,-28],bes:[18,-2],sch:[30,-2]};
  for(const s of G.stations){
    const[sx,sy]=w2s(s.x,s.y);
    if(sx<-80||sy<-50||sx>W+80||sy>H+50)continue;
    const sel=G.sel?.id===s.id,hov=G.hover?.id===s.id,nm=stName(s,effYear);
    const rad=s.tier===3?10.5:s.tier===2?8.5:s.owned?7.2:5.6;
    ctx.fillStyle=s.owned?'#b52a20':(s.type==='hub'?'#2c3e50':s.type==='ski'?'#266844':s.type==='ind'?'#7d4e2d':'#5b5040');
    ctx.strokeStyle=sel?'#ffd23c':hov?'#fff':E.lblBd;ctx.lineWidth=sel?4:2.2;
    if(ei===0){
      // Vintage diamond station marker
      ctx.beginPath();ctx.moveTo(sx,sy-rad-1);ctx.lineTo(sx+rad+1,sy);ctx.lineTo(sx,sy+rad+1);ctx.lineTo(sx-rad-1,sy);ctx.closePath();ctx.fill();ctx.stroke()}
    else if(ei===1){
      ctx.beginPath();ctx.rect(sx-rad*0.85,sy-rad*0.85,rad*1.7,rad*1.7);ctx.fill();ctx.stroke()}
    else{
      ctx.beginPath();ctx.arc(sx,sy,rad,0,Math.PI*2);ctx.fill();ctx.stroke()}
    // Waiting cargo pips
    const totC=Math.round((s.cargo.pass||0)+(s.cargo.mail||0)+(s.cargo.timber||0)+(s.cargo.goods||0));
    if(totC>0&&G.zoom>0.045){
      const pips=Math.min(5,Math.ceil(totC/2));
      for(let i=0;i<pips;i++){ctx.fillStyle=ei<=1?'#b52a20':'#ffd23c';ctx.fillRect(sx-rad+i*4.4,sy-rad-8,3.4,4.4)}}
    // Period-styled station nameplate
    if(G.zoom>0.042||s.owned||s.type==='hub'||sel||hov){
      ctx.font=(s.owned||s.type==='hub'?'700 12px ':'600 11px ')+E.font;
      const tw=ctx.measureText(nm).width+10,[ox,oy]=LBL_OFF[s.id]||[0,0];
      const lx=sx+ox,ly=sy+rad+12.5+oy;
      ctx.fillStyle=sel?'#ffd23c':E.lblBg;ctx.strokeStyle=sel?'#1a1510':E.lblBd;ctx.lineWidth=1;
      ctx.beginPath();ctx.roundRect(lx-tw/2,ly-8,tw,16,ei<=1?2:5);ctx.fill();ctx.stroke();
      ctx.fillStyle=sel?'#1a1510':E.lblFg;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(nm,lx,ly)}}
  // 11. Animated live trains!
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
  // 12. Floating +kr / -kr popups
  ctx.font=`900 13px ${E.font}`;ctx.textAlign='center';
  for(const p of G.popups){
    const[sx,sy]=w2s(p.x,p.y);
    ctx.globalAlpha=clamp(1-p.t/p.life,0,1);
    ctx.fillStyle='#000';ctx.fillText(p.text,sx+1,sy-16-p.t*26+1);
    ctx.fillStyle=p.col;ctx.fillText(p.text,sx,sy-16-p.t*26)}
  ctx.globalAlpha=1;
  // 13. Antique sepia vignette & double engraved map border for 1896/1925 eras!
  if(ei<=1){
    const grd=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.32,W/2,H/2,Math.max(W,H)*0.68);
    grd.addColorStop(0,'rgba(0,0,0,0)');grd.addColorStop(1,ei===0?'rgba(42,28,12,.38)':'rgba(30,24,16,.22)');
    ctx.fillStyle=grd;ctx.fillRect(0,0,W,H);
    ctx.strokeStyle=E.lblBd;ctx.lineWidth=3;ctx.strokeRect(5,5,W-10,H-10);
    ctx.lineWidth=1;ctx.strokeRect(10,10,W-20,H-20)}
  // 14. Brass Compass Rose & Scale Bar
  drawCompass(ctx,W-44,H-46,E);
  drawScaleBar(ctx,22,H-18,E)}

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
  const cart=el('button','');cart.id='tycCartouche';cart.type='button';
  cart.title='Klikk for å se andre kartæraer (Auto / 1896 / 1925 / 1960 / 1995)';
  cart.style.cssText='position:absolute;left:16px;top:16px;text-align:left;padding:7px 12px;border-radius:4px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35);line-height:1.2;z-index:3';
  cart.onclick=()=>{const cur=curEraIdx(),nxt=(cur+1)%4,base=eraForYear(G.year);G.eraPin=nxt===base?-1:nxt;buildTerrain(curEraIdx());renderHud();drawMap()};
  const mod=el('div','');mod.id='tycModal';
  mod.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100% - 28px));max-height:calc(100% - 36px);overflow-y:auto;background:#f4ead0;color:#211a11;border:4px double #5a4222;border-radius:8px;padding:18px 20px;box-shadow:0 16px 48px rgba(0,0,0,.65);display:none;z-index:5';
  mid.append(cv,cart,zc,mod);
  // Bottom brass toolbar (extra bottom padding keeps OSM & Kartverket credit cleanly visible below)
  const bot=el('div','');bot.id='tycBot';
  bot.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;padding:8px 12px 26px;background:linear-gradient(0deg,#241c12,#3b2e1e);border-top:2px solid #c9a24b';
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
  const resize=()=>{const r=cv.getBoundingClientRect();cv.width=Math.max(1,Math.floor(r.width));cv.height=Math.max(1,Math.floor(r.height));if(active())drawMap()};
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
    const b=$(id);if(b){const on=G.tool===k;b.style.background=on?'#ffd23c':'';b.style.color=on?'#16181c':''}}
  const ct=$('tycCartouche');if(ct){
    const E=curEra(),pin=G.eraPin>=0?' (forhåndsvisning)':'';
    ct.style.background=E.lblBg;ct.style.color=E.lblFg;ct.style.border=`2px solid ${E.lblBd}`;ct.style.fontFamily=E.font;
    ct.innerHTML=`<b style="display:block;font-size:12px;letter-spacing:.06em">${E.label}</b><small style="opacity:.82;font-size:10.5px">${E.sub}${pin}</small>`}}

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
    for(const s of owned){const nm=stName(s);const o1=el('option','',nm);o1.value=s.id;sA.append(o1);const o2=el('option','',nm);o2.value=s.id;sB.append(o2)}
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
    const s=G.modal.station,nm=stName(s);hdr(nm+(nm!==s.name?' / '+s.name:'')+' ('+Math.round(s.z)+' moh.)');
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
  G.uiEl.style.display='flex';G.resize?.();
  if(G.cv){G.panX=-1750;G.panY=2450;G.zoom=clamp(Math.min(G.cv.width/9800,G.cv.height/8000),0.044,0.13);drawMap()}
  renderHud()}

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
