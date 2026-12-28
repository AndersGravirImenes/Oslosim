// Football Boss (Fotballsjefen) — Classic 1997 football management sim with live 2D Canvas matchday pitch.
function ManagerOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,say}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot;

const ENTRY={x:-810,y:4330}; // Ullevaal Stadion main entrance
const SAVE_KEY='oslo-manager-save-v1';
const fmtM=v=>'kr '+(v/1e6).toFixed(2)+'M';
const uid=p=>p+Math.random().toString(36).slice(2,7);

const CLUBS=[
  {id:'vif',n:'Vålerenga IF',playable:true,budget:12000000,str:74,youth:72,stad:16500,col:'#1d4ed8',col2:'#ef4444',ground:'Intility / Bislett',desc:'Oslo East giants with loud fans and strong squad'},
  {id:'lyn',n:'FK Lyn',playable:true,budget:9000000,str:70,youth:84,stad:12000,col:'#dc2626',col2:'#f8fafc',ground:'Bislett / Ullevaal',desc:'Historic West Oslo club with Norway’s finest academy'},
  {id:'skeid',n:'Skeid',playable:true,budget:5000000,str:63,youth:76,stad:6500,col:'#2563eb',col2:'#1e3a8a',ground:'Nordre Åsen',desc:'Plucky Oslo underdog hungry for glory'},
  {id:'kfum',n:'KFUM Oslo',playable:true,budget:4500000,str:62,youth:74,stad:4500,col:'#b91c1c',col2:'#f8fafc',ground:'Ekeberg Arena',desc:'Tight-knit Ekeberg squad overflowing with spirit'},
  {id:'rbk',n:'Rosenborg',playable:false,budget:22000000,str:82,youth:78,stad:21000,col:'#f8fafc',col2:'#0f172a'},
  {id:'bra',n:'Brann',playable:false,budget:15000000,str:76,youth:74,stad:16700,col:'#b91c1c',col2:'#fff'},
  {id:'vik',n:'Viking',playable:false,budget:14000000,str:74,youth:72,stad:15900,col:'#1e3a8a',col2:'#fff'},
  {id:'lsk',n:'Lillestrøm',playable:false,budget:10000000,str:71,youth:70,stad:11500,col:'#facc15',col2:'#0f172a'},
  {id:'mol',n:'Molde',playable:false,budget:16000000,str:77,youth:76,stad:11200,col:'#2563eb',col2:'#fff'},
  {id:'bog',n:'Bodø/Glimt',playable:false,budget:17000000,str:79,youth:80,stad:8200,col:'#eab308',col2:'#0f172a'},
  {id:'stb',n:'Stabæk',playable:false,budget:9500000,str:68,youth:78,stad:5000,col:'#1e40af',col2:'#0f172a'},
  {id:'til',n:'Tromsø',playable:false,budget:8500000,str:67,youth:68,stad:6600,col:'#dc2626',col2:'#fff'}
];
const EURO_CLUBS=[
  {id:'ajax',n:'Ajax',str:85,col:'#dc2626',col2:'#fff'},
  {id:'celt',n:'Celtic',str:79,col:'#16a34a',col2:'#fff'},
  {id:'port',n:'FC Porto',str:84,col:'#1d4ed8',col2:'#fff'},
  {id:'feye',n:'Feyenoord',str:81,col:'#dc2626',col2:'#fff'},
  {id:'ande',n:'Anderlecht',str:78,col:'#7c3aed',col2:'#fff'},
  {id:'werd',n:'Werder Bremen',str:80,col:'#15803d',col2:'#fff'}
];
const clubById=id=>CLUBS.find(c=>c.id===id)||EURO_CLUBS.find(c=>c.id===id)||CLUBS[0];

const FIRST=['Ola','Lars','Erik','Henrik','Mads','Tobias','Jonas','Emil','Anders','Sander','Magnus','Christian','Martin','Kristian','Håkon','Vetle','Kasper','Tobias','Filip','Daniel','Tor','Bjørn','Espen','Kjetil'];
const LAST=['Hansen','Olsen','Johansen','Larsen','Andersen','Pedersen','Nilsen','Kristiansen','Jensen','Karlsen','Solberg','Bakken','Berg','Haugen','Eide','Holm','Moen','Strand','Dahl','Lund','Iversen','Sæther','Aas','Bjerke'];
const FORMATIONS=['4-4-2','4-3-3','3-5-2','4-5-1','5-3-2'];
const MENTALITIES=['Defensive','Balanced','Attacking'];
const PRESSINGS=['Low','High'];
const TRAININGS=['Fitness','Attack','Defense','Youth'];
const POS_ORDER=['GK','DEF','MID','FWD'];

const rndName=()=>FIRST[(Math.random()*FIRST.length)|0]+' '+LAST[(Math.random()*LAST.length)|0];
function makePlayer(pos,baseSkill,age=null){
  const a=age??(18+Math.floor(Math.random()*13));
  const skill=clamp(Math.round(baseSkill+(Math.random()-0.5)*14),45,92);
  const val=Math.round((Math.pow(skill-35,2.1)*1900)*(a<23?1.35:a>30?0.65:1.0)/50000)*50000;
  return{id:uid('p'),name:rndName(),pos,skill,age:a,fit:92+Math.floor(Math.random()*8),morale:75+Math.floor(Math.random()*15),goals:0,value:Math.max(150000,val),wage:Math.round(skill*900)}}
function genSquad(baseStr){
  const spec=['GK','DEF','DEF','DEF','DEF','MID','MID','MID','MID','FWD','FWD','GK','DEF','DEF','MID','MID','FWD','FWD'];
  return spec.map((pos,i)=>makePlayer(pos,i<11?baseStr:baseStr-6))}

function buildFixtures(){
  const ids=CLUBS.map(c=>c.id),n=ids.length,rounds=[];
  const rot=ids.slice(1);
  for(let r=0;r<n-1;r++){
    const arr=[ids[0],...rot],pairs=[];
    for(let i=0;i<n/2;i++){
      const a=arr[i],b=arr[n-1-i];
      pairs.push(r%2===0?[a,b]:[b,a])}
    rounds.push(pairs);rot.unshift(rot.pop())}
  const second=rounds.map(ps=>ps.map(([a,b])=>[b,a]));
  return rounds.concat(second)}

const G={
  season:1,year:1997,clubId:'vif',
  budget:12000000,board:72,stadium:16500,youthLvl:72,
  formation:'4-4-2',mentality:'Balanced',pressing:'High',training:'Fitness',
  squad:[],market:[],table:{},fixtures:[],round:0,
  cupStage:0,cupOut:false,euroQual:false,euroStage:0,euroOut:false,
  trophies:{league:0,cup:0,euro:0},points:0,
  tab:'squad',posFilter:'ALL',selIdx:-1,
  match:null, // live 90-min matchday state
  speed:2,modal:null,
  uiEl:null,uiLang:null,cv:null,ctx:null,resize:null,
  animT:0,lastRank:null,ended:false
};

const active=()=>/^mg(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.manager)mem.manager={best:0,league:0,cup:0,euro:0};return mem.manager};
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));

function resetTable(){
  G.table={};
  for(const c of CLUBS)G.table[c.id]={id:c.id,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}}
function sortedTable(){
  return Object.values(G.table).sort((a,b)=>(b.pts-a.pts)||((b.gf-b.ga)-(a.gf-a.ga))||(b.gf-a.gf))}
function rollMarket(){
  G.market=[];
  for(let i=0;i<12;i++){
    const pos=POS_ORDER[i%4];
    G.market.push(makePlayer(pos,62+Math.floor(Math.random()*24)))}}

function startClub(clubId='vif'){
  const C=clubById(clubId);if(!C||!st.ready)return false;
  card(null);ensureUI();
  G.season=1;G.year=1997;G.clubId=C.id;G.budget=C.budget;G.board=72;
  G.stadium=C.stad;G.youthLvl=C.youth;
  G.formation='4-4-2';G.mentality='Balanced';G.pressing='High';G.training='Fitness';
  G.squad=genSquad(C.str);rollMarket();resetTable();G.fixtures=buildFixtures();G.round=0;
  G.cupStage=0;G.cupOut=false;G.euroQual=false;G.euroStage=0;G.euroOut=false;
  G.trophies={league:0,cup:0,euro:0};G.points=0;G.tab='squad';G.selIdx=-1;G.match=null;G.ended=false;
  S.mode='mgplay';st.hold=true;setHash('manager/'+C.id);
  G.uiEl.style.display='flex';G.resize?.();renderUI();return true}

function swapPlayers(i,j){
  if(i===j||i<0||j<0||i>=G.squad.length||j>=G.squad.length)return false;
  const tmp=G.squad[i];G.squad[i]=G.squad[j];G.squad[j]=tmp;G.selIdx=-1;renderUI();return true}
function setFormation(f){if(FORMATIONS.includes(f)){G.formation=f;renderUI();return true}return false}
function setMentality(m){if(MENTALITIES.includes(m)){G.mentality=m;if(G.match)G.match.ment=m;renderUI();return true}return false}

function buyTransfer(playerId){
  const idx=G.market.findIndex(p=>p.id===playerId);if(idx<0)return false;
  const p=G.market[idx];
  if(G.budget<p.value){say(tr('Not enough transfer budget'),1500);return false}
  G.budget-=p.value;G.squad.push(p);G.market.splice(idx,1);
  say(`${tr('Signed')} ${p.name}!`,1600);renderUI();return true}
function sellPlayer(playerId){
  if(G.squad.length<=13){say(tr('Need at least 13 players'),1400);return false}
  const idx=G.squad.findIndex(p=>p.id===playerId);if(idx<0)return false;
  const p=G.squad[idx];G.budget+=Math.round(p.value*0.85);G.squad.splice(idx,1);
  say(`${tr('Sold')} ${p.name} (+${fmtM(p.value*0.85)})`,1500);renderUI();return true}
function promoteYouth(){
  const pos=POS_ORDER[Math.floor(Math.random()*4)];
  const gem=makePlayer(pos,clamp(G.youthLvl-6+Math.random()*14,52,82),17+Math.floor(Math.random()*2));
  G.squad.push(gem);G.budget=Math.max(0,G.budget-250000);
  say(`⭐ ${tr('Promoted')} ${gem.name} (${gem.pos}, ${gem.skill})!`,1800);renderUI();return gem}

function teamStrength(){
  const xi=G.squad.slice(0,11);
  if(!xi.length)return 60;
  let avg=xi.reduce((a,p)=>a+p.skill*(0.7+0.3*p.fit/100)*(0.85+0.15*p.morale/100),0)/xi.length;
  if(G.mentality==='Attacking')avg+=1.5;
  if(G.pressing==='High')avg+=1.2;
  return avg}

function recordResult(idA,idB,gfA,gfB){
  const a=G.table[idA],b=G.table[idB];if(!a||!b)return;
  a.p++;b.p++;a.gf+=gfA;a.ga+=gfB;b.gf+=gfB;b.ga+=gfA;
  if(gfA>gfB){a.w++;a.pts+=3;b.l++}
  else if(gfB>gfA){b.w++;b.pts+=3;a.l++}
  else{a.d++;b.d++;a.pts++;b.pts++}}

// ---- Live Matchday Engine (90 minutes + Canvas 2D top-down pitch)
function nextFixtureInfo(){
  // Interleave NM Cup & Europe Cup matches
  const cupRounds=[5,10,15,20];
  const ci=cupRounds.indexOf(G.round);
  if(ci>=0&&!G.cupOut&&G.cupStage===ci){
    const opps=CLUBS.filter(c=>c.id!==G.clubId);
    const opp=opps[(ci*3+G.season)%opps.length];
    return{comp:['NM Cup R1','NM Cup QF','NM Cup SF','NM Cup Final (Ullevaal)'][ci],oppId:opp.id,isHome:true,kind:'cup',stage:ci}}
  const euroRounds=[8,14,19];
  const ei=euroRounds.indexOf(G.round);
  if(G.euroQual&&ei>=0&&!G.euroOut&&G.euroStage===ei){
    const opp=EURO_CLUBS[(ei*2+G.season)%EURO_CLUBS.length];
    return{comp:['European Cup R1','European Cup SF','European Cup Final'][ei],oppId:opp.id,isHome:ei===0,kind:'euro',stage:ei}}
  if(G.round>=G.fixtures.length)return null;
  const pair=G.fixtures[G.round].find(p=>p[0]===G.clubId||p[1]===G.clubId);
  if(!pair)return null;
  return{comp:'Eliteserien R'+(G.round+1),oppId:pair[0]===G.clubId?pair[1]:pair[0],isHome:pair[0]===G.clubId,kind:'league',pair}}

function startMatch(){
  if(G.match)return G.match;
  const fx=nextFixtureInfo();
  if(!fx){finishSeason();return null}
  const me=clubById(G.clubId),op=clubById(fx.oppId);
  const myStr=teamStrength()+(fx.isHome?3:0);
  const opStr=(op.str||72)+(fx.isHome?0:3);
  const dots=[];
  for(let i=0;i<11;i++){
    dots.push({team:0,bx:0.08+(i===0?0:i<5?0.16:i<9?0.34:0.46),by:i===0?0.5:((i%4)+0.5)/4,x:0.25,y:0.5});
    dots.push({team:1,bx:0.92-(i===0?0:i<5?0.16:i<9?0.34:0.46),by:i===0?0.5:((i%4)+0.5)/4,x:0.75,y:0.5})}
  G.match={
    comp:fx.comp,kind:fx.kind,stage:fx.stage??0,
    homeId:fx.isHome?me.id:op.id,awayId:fx.isHome?op.id:me.id,
    isHome:fx.isHome,myStr,opStr,ment:G.mentality,
    min:0,minT:0,paused:false,done:false,
    myG:0,opG:0,myShots:0,opShots:0,myPoss:50,subsLeft:3,
    ballX:0.5,ballY:0.5,flash:0,
    dots,log:[`0' Kick-off! ${fx.comp}: ${me.n} vs ${op.n}!`]
  };
  G.tab='match';renderUI();setTimeout(()=>{G.resize?.();drawPitch()},20);return G.match}

function stepMatch(dt){
  const m=G.match;if(!m||m.done||m.paused)return;
  if(m.flash>0)m.flash=Math.max(0,m.flash-dt);
  m.minT+=dt*G.speed*2.2;
  // Animate dots & ball smoothly
  const atk=(m.myPoss-50)/100;
  m.ballX=clamp(0.5+Math.sin(G.animT*2.7)*0.34+atk*0.35,0.06,0.94);
  m.ballY=clamp(0.5+Math.cos(G.animT*1.9)*0.32,0.08,0.92);
  for(const d of m.dots){
    const tx=clamp(d.bx+(m.ballX-0.5)*0.22+Math.sin(G.animT*2+d.by*9)*0.03,0.05,0.95);
    const ty=clamp(d.by+(m.ballY-0.5)*0.18+Math.cos(G.animT*2.2+d.bx*9)*0.03,0.08,0.92);
    d.x+=(tx-d.x)*Math.min(1,dt*4);d.y+=(ty-d.y)*Math.min(1,dt*4)}
  while(m.minT>=1&&m.min<90){
    m.minT-=1;m.min++;
    const mentMod=m.ment==='Attacking'?1.18:m.ment==='Defensive'?0.84:1.0;
    const diff=(m.myStr-m.opStr)*0.015;
    m.myPoss=clamp(Math.round(50+diff*120+(Math.random()-0.5)*14),28,74);
    const myChance=clamp((0.022+diff*0.02)*mentMod,0.008,0.055);
    const opChance=clamp((0.021-diff*0.02)*mentMod,0.008,0.052);
    if(Math.random()<myChance*2.2){
      m.myShots++;
      if(Math.random()<0.44){
        m.myG++;m.flash=1.0;
        const sc=G.squad[6+Math.floor(Math.random()*5)]||G.squad[0];
        if(sc)sc.goals++;
        m.log.unshift(`${m.min}' ⚽ GOAL! ${sc?.name||'Striker'} scores for ${clubById(G.clubId).n}! (${m.myG}–${m.opG})`);
        self.Sound?.cheer?.()}}
    else if(Math.random()<opChance*2.2){
      m.opShots++;
      if(Math.random()<0.42){
        m.opG++;m.flash=1.0;
        const opp=clubById(m.homeId===G.clubId?m.awayId:m.homeId);
        m.log.unshift(`${m.min}' ⚽ ${opp.n} strikes! (${m.myG}–${m.opG})`)}}
    else if(m.min%18===0){
      m.log.unshift(`${m.min}' Loud Oslo derby chants ring out around the stadium!`)}
    if(m.log.length>14)m.log.pop();
    if(m.min>=90){concludeMatch();break}}}

function finishMatchNow(){
  const m=G.match;if(!m||m.done)return;
  while(m.min<90&&!m.done){m.minT=2;stepMatch(0.05)}}

function makeSub(xiIdx,benchIdx){
  const m=G.match;if(!m||m.done||m.subsLeft<=0)return false;
  if(xiIdx<0||xiIdx>10||benchIdx<11||benchIdx>=G.squad.length)return false;
  swapPlayers(xiIdx,benchIdx);
  m.subsLeft--;m.myStr=teamStrength()+(m.isHome?3:0);
  m.log.unshift(`${m.min}' 🔄 Substitution: ${G.squad[xiIdx].name} comes on!`);
  renderUI();return true}

function concludeMatch(){
  const m=G.match;if(!m||m.done)return;
  // Tiebreaker for cup/euro knockouts
  if(m.kind!=='league'&&m.myG===m.opG){
    if(Math.random()<0.55){m.myG++;m.log.unshift("90'+ Penalties! "+clubById(G.clubId).n+' wins the shootout!')}
    else{m.opG++;m.log.unshift("90'+ Heartbreak on penalties!")}}
  m.done=true;
  const oppId=m.homeId===G.clubId?m.awayId:m.homeId;
  const won=m.myG>m.opG,drew=m.myG===m.opG;
  // Ticket revenue + wages
  const gate=Math.round(G.stadium*125*(m.isHome?1:0.25));
  const wages=G.squad.reduce((a,p)=>a+p.wage,0);
  G.budget+=gate-wages;
  // Training & fitness recovery
  for(const p of G.squad){
    p.fit=clamp(p.fit+(G.training==='Fitness'?8:3)-9,50,100);
    p.morale=clamp(p.morale+(won?6:drew?1:-5),25,100);
    if(G.training==='Youth'&&p.age<=20&&Math.random()<0.25)p.skill=clamp(p.skill+1,45,92);
    if(G.training==='Attack'&&p.pos==='FWD'&&Math.random()<0.15)p.skill=clamp(p.skill+1,45,92);
    if(G.training==='Defense'&&(p.pos==='DEF'||p.pos==='GK')&&Math.random()<0.15)p.skill=clamp(p.skill+1,45,92)}
  if(m.kind==='league'){
    recordResult(G.clubId,oppId,m.myG,m.opG);
    for(const[a,b]of G.fixtures[G.round]||[]){
      if(a===G.clubId||b===G.clubId)continue;
      const sA=clubById(a).str,sB=clubById(b).str;
      const gA=Math.max(0,Math.round(1.1+(sA-sB)*0.03+(Math.random()-0.45)*2.4));
      const gB=Math.max(0,Math.round(1.0+(sB-sA)*0.03+(Math.random()-0.45)*2.4));
      recordResult(a,b,gA,gB)}
    G.round++;G.points+=(won?30:drew?10:0);
    G.board=clamp(G.board+(won?4:drew?1:-4),10,100)}
  else if(m.kind==='cup'){
    if(won){G.cupStage++;G.points+=45;if(m.stage===3){G.trophies.cup++;G.euroQual=true;G.budget+=3000000;G.points+=150;store().cup++;self.Sound?.fanfare?.()}}
    else G.cupOut=true}
  else if(m.kind==='euro'){
    if(won){G.euroStage++;G.points+=60;if(m.stage===2){G.trophies.euro++;G.budget+=6000000;G.points+=250;store().euro++;self.Sound?.fanfare?.()}}
    else G.euroOut=true}
  if(G.points>store().best)store().best=G.points;
  saveGame(true);renderUI()}

function finishSeason(){
  const tbl=sortedTable(),rank=tbl.findIndex(r=>r.id===G.clubId)+1;
  G.lastRank=rank;
  if(rank===1){G.trophies.league++;G.points+=200;G.budget+=4000000;store().league++;self.Sound?.fanfare?.()}
  if(rank<=2||G.trophies.cup>0)G.euroQual=true;
  if(G.points>store().best)store().best=G.points;
  const wonDaily=self.OSLO_RETRO?.checkDaily('manager','',G.points);
  if(wonDaily)self.Sound?.fanfare?.();
  if(G.uiEl)G.uiEl.style.display='none';S.mode='mgdone';st.hold=true;G.ended=true;
  card(c=>{
    c.append(el('p','over',`${clubById(G.clubId).n} · ${G.year}`),el('h2','',`${tr('Finished')} #${rank} · ${G.points} p`));
    const L=el('div','res one'),row=(k,v)=>{const r=el('div','who');r.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(r)};
    row(tr('League titles'),G.trophies.league);row(tr('NM Cup titles'),G.trophies.cup);row(tr('European Cups'),G.trophies.euro);row(tr('Budget'),fmtM(G.budget));c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'manager','',G.points,false,'p');
    const B=el('div','btns'),nx=el('button','pri',tr('Start Next Season')),me=el('button','sec',tr('Menu'));
    nx.onclick=()=>nextSeason();me.onclick=toMenu;
    B.append(nx,shareBtn('manager','Football Boss',G.points),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){nx.click();return true}}})}

function nextSeason(){
  G.season++;G.year++;G.round=0;G.cupStage=0;G.cupOut=false;G.euroStage=0;G.euroOut=false;
  G.match=null;G.ended=false;G.tab='squad';
  for(const p of G.squad){p.age++;p.goals=0;p.fit=95;if(p.age<=22)p.skill=clamp(p.skill+2,45,92);else if(p.age>=31)p.skill=Math.max(45,p.skill-2)}
  resetTable();G.fixtures=buildFixtures();rollMarket();
  card(null);ensureUI();S.mode='mgplay';G.uiEl.style.display='flex';G.resize?.();renderUI();saveGame(true);return true}

// ---- Save / Load
function saveGame(quiet=false){
  try{
    localStorage.setItem(SAVE_KEY,JSON.stringify({
      v:1,season:G.season,year:G.year,clubId:G.clubId,budget:G.budget,board:G.board,
      stadium:G.stadium,youthLvl:G.youthLvl,formation:G.formation,mentality:G.mentality,
      pressing:G.pressing,training:G.training,squad:G.squad,market:G.market,
      table:G.table,fixtures:G.fixtures,round:G.round,cupStage:G.cupStage,cupOut:G.cupOut,
      euroQual:G.euroQual,euroStage:G.euroStage,euroOut:G.euroOut,trophies:G.trophies,points:G.points
    }));
    keep();if(!quiet){say(tr('Career saved!'),1400);self.Sound?.safe?.()}
  }catch(e){if(!quiet)say(tr('Could not save locally'),1800)}}
function readSaveMeta(){
  try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');return s&&s.v===1&&s.clubId?{club:clubById(s.clubId).n,year:s.year,pts:s.points||0}:null}catch(e){return null}}
const hasSave=()=>!!readSaveMeta();
function loadGame(){
  try{
    const sv=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!sv||sv.v!==1||!sv.clubId)return false;
    Object.assign(G,{season:sv.season||1,year:sv.year||1997,clubId:sv.clubId,budget:sv.budget??8e6,board:sv.board??70,
      stadium:sv.stadium||12000,youthLvl:sv.youthLvl||72,formation:sv.formation||'4-4-2',mentality:sv.mentality||'Balanced',
      pressing:sv.pressing||'High',training:sv.training||'Fitness',squad:sv.squad||[],market:sv.market||[],
      table:sv.table||{},fixtures:sv.fixtures||buildFixtures(),round:sv.round||0,cupStage:sv.cupStage||0,cupOut:!!sv.cupOut,
      euroQual:!!sv.euroQual,euroStage:sv.euroStage||0,euroOut:!!sv.euroOut,trophies:sv.trophies||{league:0,cup:0,euro:0},
      points:sv.points||0,match:null,ended:false,tab:'squad'});
    if(!G.squad.length)G.squad=genSquad(clubById(G.clubId).str);
    return true;
  }catch(e){return false}}

// ---- Canvas 2D Top-Down Live Football Pitch Renderer
function drawPitch(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx||!G.match)return;
  const W=cv.width,H=cv.height,m=G.match;
  // Classic lush striped pitch
  const strips=10,sw=W/strips;
  for(let i=0;i<strips;i++){ctx.fillStyle=i%2?'#166534':'#15803d';ctx.fillRect(i*sw,0,sw+1,H)}
  // Pitch markings
  ctx.strokeStyle='rgba(255,255,255,.82)';ctx.lineWidth=2;
  ctx.strokeRect(10,10,W-20,H-20);
  ctx.beginPath();ctx.moveTo(W/2,10);ctx.lineTo(W/2,H-10);ctx.stroke();
  ctx.beginPath();ctx.arc(W/2,H/2,Math.min(W,H)*0.16,0,7);ctx.stroke();
  // Penalty boxes
  const bw=W*0.14,bh=H*0.52;
  ctx.strokeRect(10,(H-bh)/2,bw,bh);ctx.strokeRect(W-10-bw,(H-bh)/2,bw,bh);
  // Animated 11v11 player dots in club kits
  const c0=clubById(m.homeId===G.clubId?G.clubId:m.awayId).col;
  const c1=clubById(m.homeId===G.clubId?m.awayId:m.homeId).col;
  for(const d of m.dots){
    const px=10+d.x*(W-20),py=10+d.y*(H-20);
    ctx.fillStyle=d.team===0?c0:c1;ctx.strokeStyle='#fff';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(px,py,Math.max(4.5,Math.min(W,H)*0.025),0,7);ctx.fill();ctx.stroke()}
  // Ball
  const bx=10+m.ballX*(W-20),by=10+m.ballY*(H-20);
  ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.arc(bx,by,5,0,7);ctx.fill();ctx.stroke();
  if(m.flash>0){ctx.fillStyle=`rgba(255,210,60,${m.flash*0.35})`;ctx.fillRect(0,0,W,H)}}

// ---- Classic 1997 CM Navy & Cream Spreadsheet UI
function ensureUI(){
  const lang=self.OSLO_LANG?.lang;
  if(G.uiEl){if(G.uiLang===lang)return;G.uiEl.remove()}
  G.uiLang=lang;
  if(!$('mgCss')){
    const css=el('style','');css.id='mgCss';
    css.textContent=`
      #mgWrap{position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#0b1f3a;color:#f8fafc;font-family:Overpass,sans-serif;padding-bottom:26px}
      #mgTop{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:6px 10px;background:#08162b;border-bottom:2px solid #ffd23c;font-size:12px}
      #mgTabs{display:flex;flex-wrap:wrap;gap:4px;padding:6px 10px;background:#102a4e;border-bottom:1px solid rgba(255,255,255,.2)}
      #mgBody{flex:1;overflow-y:auto;padding:10px;background:#f4f1e6;color:#0f172a;font-size:12px}
      #mgBody table{width:100%;border-collapse:collapse;font-size:11.5px;background:#fff;border:1px solid #cbd5e1}
      #mgBody th{background:#0b1f3a;color:#ffd23c;text-align:left;padding:5px 6px;font-size:11px}
      #mgBody td{padding:4px 6px;border-bottom:1px solid #e2e8f0}
      #mgBody tr.sel{background:#fef08a!important}
      #mgBody tr.me{background:#dbeafe;font-weight:700}
      @media(max-width:680px){
        #mgTabs{flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;scrollbar-width:none}
        #mgTabs button{flex:0 0 auto;min-height:28px;padding:2px 8px;font-size:11px}
        #mgTop{font-size:11px;padding:4px 6px}
        #mgBody{padding:6px;font-size:11px}
      }`;
    document.head.append(css)}
  const wrap=el('div','');wrap.id='mgWrap';
  const top=el('div','');top.id='mgTop';
  const tabs=el('div','');tabs.id='mgTabs';
  const body=el('div','');body.id='mgBody';
  wrap.append(top,tabs,body);document.body.append(wrap);
  G.uiEl=wrap;
  const resize=()=>{if(G.cv){const r=G.cv.getBoundingClientRect();G.cv.width=Math.max(1,Math.floor(r.width));G.cv.height=Math.max(1,Math.floor(r.height));drawPitch()}};
  if(!G.resize)addEventListener('resize',()=>{if(active())G.resize()});G.resize=resize}

function renderUI(){
  const top=$('mgTop'),tabs=$('mgTabs'),body=$('mgBody');if(!top||!tabs||!body)return;
  const C=clubById(G.clubId);
  top.textContent='';
  const chip=(l,v,c)=>{const s=el('span','');s.style.whiteSpace='nowrap';s.innerHTML=`<small style="opacity:.75">${l}</small> <b style="color:${c||'#ffd23c'}">${v}</b>`;top.append(s)};
  chip('⚽',`${C.n} · ${G.year}`,'#ffd23c');
  chip(tr('Budget'),fmtM(G.budget),'#37d67a');
  chip(tr('Board'),G.board+'%','#38bdf8');
  chip(tr('Pts'),G.points,'#fbbf24');
  const sv=el('button','sec',tr('Save'));sv.type='button';sv.style.cssText='margin-left:auto;min-height:26px;padding:2px 8px;font-size:11px;border-color:#ffd23c';sv.onclick=()=>saveGame(false);
  const mb=el('button','sec',tr('Menu'));mb.type='button';mb.style.cssText='min-height:26px;padding:2px 8px;font-size:11px';mb.onclick=()=>{saveGame(true);toMenu()};
  top.append(sv,mb);

  tabs.textContent='';
  for(const[k,l]of[['squad',tr('Squad & Tactics')],['table',tr('Table')],['transfers',tr('Transfers')],['club',tr('Club')]]){
    const b=el('button',G.tab===k?'pri':'sec',l);b.type='button';b.style.cssText='min-height:28px;padding:2px 10px;font-size:11.5px';
    b.onclick=()=>{G.tab=k;renderUI()};tabs.append(b)}
  const fx=nextFixtureInfo();
  const playB=el('button','pri',G.match?'⚽ '+tr('Live Match'):fx?`▶ ${tr('Play')} ${fx.comp}`:tr('Season Summary'));
  playB.type='button';playB.style.cssText='min-height:28px;padding:2px 10px;font-size:11.5px;background:#16a34a;color:#fff;margin-left:auto';
  playB.onclick=()=>{if(G.match)G.tab='match',renderUI();else startMatch()};tabs.append(playB);

  body.textContent='';G.cv=null;G.ctx=null;
  if(G.tab==='match'&&G.match){
    const m=G.match,me=clubById(G.clubId),opp=clubById(m.homeId===G.clubId?m.awayId:m.homeId);
    const hdr=el('div','');hdr.style.cssText='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;background:#0b1f3a;color:#fff;padding:8px 10px;border-radius:6px;margin-bottom:8px';
    hdr.innerHTML=`<b>${m.comp} · ${m.min}'</b><span style="font-size:16px;font-weight:800;color:#ffd23c">${me.n} ${m.myG} – ${m.opG} ${opp.n}</span><span>${tr('Poss')}: ${m.myPoss}% · ${tr('Shots')}: ${m.myShots}/${m.opShots}</span>`;
    body.append(hdr);
    const cv=el('canvas','');cv.id='mgPitch';cv.style.cssText='width:100%;height:min(260px,42vh);border-radius:6px;display:block;margin-bottom:8px';
    body.append(cv);G.cv=cv;G.ctx=cv.getContext('2d');
    const ctrls=el('div','');ctrls.style.cssText='display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;align-items:center';
    if(!m.done){
      const mb1=(l,fn)=>{const b=el('button','sec',l);b.type='button';b.style.cssText='min-height:26px;padding:2px 8px;font-size:11px;color:#0f172a;border-color:#0b1f3a;background:#fff';b.onclick=fn;ctrls.append(b)};
      mb1(m.paused?tr('Resume'):tr('Pause'),()=>{m.paused=!m.paused;renderUI()});
      for(const sp of[1,2,4])mb1(sp+'×',()=>{G.speed=sp;renderUI()});
      mb1(tr('Instant Finish'),()=>finishMatchNow());
      for(const mt of MENTALITIES)mb1(tr(mt),()=>setMentality(mt));
      if(m.subsLeft>0&&G.squad.length>11)mb1(`🔄 ${tr('Sub')} (${m.subsLeft})`,()=>makeSub(9,11));
    }else{
      const doneB=el('button','pri',tr('Continue'));doneB.type='button';doneB.onclick=()=>{G.match=null;G.tab='table';if(!nextFixtureInfo())finishSeason();else renderUI()};ctrls.append(doneB)}
    body.append(ctrls);
    const log=el('div','');log.style.cssText='background:#fff;border:1px solid #cbd5e1;border-radius:4px;padding:6px 8px;max-height:140px;overflow-y:auto;font-size:11.5px;line-height:1.45';
    log.innerHTML=m.log.map(l=>`<div>${l}</div>`).join('');body.append(log);
    setTimeout(()=>{G.resize?.();drawPitch()},10);return}

  if(G.tab==='squad'){
    const bar=el('div','');bar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;align-items:center';
    const sel=(lbl,arr,val,fn)=>{const sp=el('label','');sp.style.cssText='display:flex;align-items:center;gap:4px;font-weight:700';sp.append(lbl);const s=el('select','');for(const x of arr){const o=el('option','',tr(x));o.value=x;if(x===val)o.selected=true;s.append(o)}s.onchange=()=>fn(s.value);sp.append(s);bar.append(sp)};
    sel(tr('Formation'),FORMATIONS,G.formation,setFormation);
    sel(tr('Mentality'),MENTALITIES,G.mentality,setMentality);
    sel(tr('Pressing'),PRESSINGS,G.pressing,v=>{G.pressing=v});
    sel(tr('Training'),TRAININGS,G.training,v=>{G.training=v});
    body.append(bar,el('p','',tr('Tap two players to swap Starting XI / Bench.')));
    const tbl=el('table','');tbl.innerHTML=`<tr><th>#</th><th>${tr('Name')}</th><th>${tr('Pos')}</th><th>${tr('Skill')}</th><th>${tr('Age')}</th><th>${tr('Fit')}</th><th>${tr('Goals')}</th><th>${tr('Value')}</th></tr>`;
    G.squad.forEach((p,i)=>{
      const trEl=el('tr',i===G.selIdx?'sel':i<11?'me':'');trEl.style.cursor='pointer';
      trEl.innerHTML=`<td>${i<11?'XI':'B'}${i+1}</td><td>${p.name}</td><td>${p.pos}</td><td><b>${p.skill}</b></td><td>${p.age}</td><td>${p.fit}%</td><td>${p.goals}</td><td>${fmtM(p.value)}</td>`;
      trEl.onclick=()=>{if(G.selIdx<0){G.selIdx=i;renderUI()}else swapPlayers(G.selIdx,i)};
      tbl.append(trEl)});
    body.append(tbl);return}

  if(G.tab==='table'){
    const tbl=el('table','');tbl.innerHTML=`<tr><th>#</th><th>${tr('Club')}</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>`;
    sortedTable().forEach((r,i)=>{
      const trEl=el('tr',r.id===G.clubId?'me':'');
      trEl.innerHTML=`<td>${i+1}</td><td>${clubById(r.id).n}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf-r.ga}</td><td><b>${r.pts}</b></td>`;
      tbl.append(trEl)});
    body.append(tbl);return}

  if(G.tab==='transfers'){
    const fRow=el('div','');fRow.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;align-items:center';
    for(const pf of['ALL',...POS_ORDER]){const b=el('button',G.posFilter===pf?'pri':'sec',pf);b.type='button';b.style.cssText='min-height:24px;padding:1px 8px;font-size:11px;color:'+(G.posFilter===pf?'#111':'#0f172a')+';border-color:#0b1f3a';b.onclick=()=>{G.posFilter=pf;renderUI()};fRow.append(b)}
    const yb=el('button','pri','⭐ '+tr('Promote Youth')+' (0.25M)');yb.type='button';yb.style.cssText='min-height:26px;padding:2px 9px;font-size:11px;margin-left:auto';yb.onclick=()=>promoteYouth();
    fRow.append(yb);body.append(fRow);
    const tbl=el('table','');tbl.innerHTML=`<tr><th>${tr('Name')}</th><th>${tr('Pos')}</th><th>${tr('Skill')}</th><th>${tr('Age')}</th><th>${tr('Price')}</th><th></th></tr>`;
    for(const p of G.market.filter(x=>G.posFilter==='ALL'||x.pos===G.posFilter)){
      const r=el('tr','');r.innerHTML=`<td>${p.name}</td><td>${p.pos}</td><td><b>${p.skill}</b></td><td>${p.age}</td><td>${fmtM(p.value)}</td>`;
      const td=el('td',''),b=el('button','pri',tr('Buy'));b.type='button';b.style.cssText='min-height:24px;padding:1px 8px;font-size:11px';b.onclick=()=>buyTransfer(p.id);td.append(b);r.append(td);tbl.append(r)}
    body.append(tbl);return}

  // Club & Finances tab
  body.innerHTML=`<h3>${C.n}</h3><p>${tr('Stadium')}: <b>${G.stadium}</b> · ${tr('Youth Academy')}: <b>${G.youthLvl}</b> · ${tr('Board confidence')}: <b>${G.board}%</b></p><p>🏆 ${tr('League titles')}: ${G.trophies.league} · ${tr('NM Cup titles')}: ${G.trophies.cup} · ${tr('European Cups')}: ${G.trophies.euro}</p>`;
  const acts=el('div','');acts.style.cssText='display:flex;flex-wrap:wrap;gap:6px';
  const ab=(l,cost,fn)=>{const b=el('button','pri',`${l} (${fmtM(cost)})`);b.type='button';b.onclick=()=>{if(G.budget<cost){say(tr('Not enough transfer budget'),1400);return}G.budget-=cost;fn();renderUI()};acts.append(b)};
  ab(tr('Expand Stadium +2 000'),2500000,()=>{G.stadium+=2000});
  ab(tr('Upgrade Youth Academy'),1800000,()=>{G.youthLvl=Math.min(95,G.youthLvl+5)});
  body.append(acts)}

function menu(){
  if(!st.ready)return;
  setHash('manager');S.mode='mgmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;
  if(G.uiEl)G.uiEl.style.display='none';
  const rec=store(),sv=readSaveMeta();
  card(c=>{
    c.append(el('p','over','Ullevaal Stadion · 1997'),el('h2','',tr('Football Boss')));
    c.append(el('p','',tr('Classic 1997 football management! Take Vålerenga, Lyn, Skeid or KFUM through Eliteserien, the NM Cup final at Ullevaal and European nights with a live 2D matchday pitch!')));
    if(rec.best>0)c.append(el('p','dim',tr('Best manager points')+': '+rec.best));
    const grid=el('div','');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:6px;margin:8px 0';
    for(const cl of CLUBS.filter(x=>x.playable)){
      const b=el('button','sec','');b.type='button';b.dataset.club=cl.id;
      b.style.cssText='text-align:left;padding:6px 8px;display:flex;flex-direction:column;gap:2px;font-size:11.5px;border-left:5px solid '+cl.col;
      b.append(el('b','',cl.n),el('small','',`${fmtM(cl.budget)} · ${tr(cl.desc)}`));
      b.onclick=()=>startClub(cl.id);grid.append(b)}
    c.append(grid);
    self.OSLO_RETRO?.appendBeat(c,el,'manager','',0,false,'p');
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start')));go.onclick=()=>startClub('vif');
    if(sv){const res=el('button','sec',tr('Continue')+' ('+sv.club+' '+sv.year+')');res.onclick=()=>{if(loadGame()){card(null);ensureUI();S.mode='mgplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();renderUI()}};B.append(res)}
    me.onclick=toMenu;
    B.append(go,shareBtn('manager','Football Boss',rec.best||0),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){startClub('vif');return true}}})}

function openHash(ev){if(!st.ready)return;if(ev&&CLUBS.some(c=>c.playable&&c.id===ev)){startClub(ev);return}menu()}

function tick(dt){
  if(S.mode!=='mgplay')return;
  G.animT+=dt;
  if(G.tab==='match'&&G.match){
    const prevMin=G.match.min,prevDone=G.match.done;
    stepMatch(Math.min(0.1,dt));
    if(G.match.min!==prevMin||G.match.done!==prevDone)renderUI();
    else drawPitch()}}

function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.1,.25,.85],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<55)tag('mghi','E  '+tr('Football Boss'),ENTRY.x,ENTRY.y,2.8,'stop','#0b1f3a')}}

const hint=()=>!active()&&!pl.car&&!pl.ride&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<18?'E  '+tr('Football Boss'):'';
const word=()=>!active()&&!pl.car&&!pl.ride&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<18?'Football Boss':'';
const use=()=>!active()&&!pl.car&&!pl.ride&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<18?(menu(),true):false;
const key=k=>{
  if(S.mode!=='mgplay')return false;
  if(k==='Space'&&G.match&&!G.match.done){G.match.paused=!G.match.paused;renderUI();return true}
  return false};

if($('bManager'))$('bManager').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,CLUBS,active,flying,menu,start:startClub,startClub,openHash,swapPlayers,setFormation,setMentality,buyTransfer,sellPlayer,promoteYouth,startMatch,stepMatch,finishMatchNow,makeSub,nextSeason,saveGame,loadGame,hasSave,air:()=>null,tick,frame,hud:()=>S.mode==='mgplay',mini:()=>{},map:(c,X,Y)=>{const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#0b1f3a';c.strokeStyle='#ffd23c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()},hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){if(G.uiEl)G.uiEl.style.display='none';G.match=null}}}
