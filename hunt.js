// Treasure hunt («Oppdag byen»): explore Oslo with no time pressure, follow small hints to 6 landmarks, and collect stars on a diploma card.
function Hunt(X){
const{O,S,el,card,km,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,cam,say}=O,$=i=>document.getElementById(i);
const PLACES=[
  {id:'opera',n:'Opera House roof',x:150,y:-279,r:38,hint:'White marble sloping right into the fjord near Oslo S'},
  {id:'mono',n:'Monolith',x:-2858,y:1970,r:32,hint:'Tall stone column carved with figures in Frogner Park'},
  {id:'palace',n:'Royal Palace',x:-1264,y:796,r:46,hint:'The King\'s grand yellow palace at the top of Karl Johan'},
  {id:'kollen',n:'Holmenkollen ski jump',x:-4691,y:6076,r:55,hint:'Huge white ski jump high on the hill in the north-west'},
  {id:'sorenga',n:'Sørenga sjøbad',x:232,y:-746,r:34,hint:'Wooden floating pool and diving tower across from the Opera'},
  {id:'hoved',n:'Hovedøya',x:-1032,y:-1660,r:110,hint:'Green island in the fjord — take a ferry, boat or swim there'}];
const G={on:false,found:new Set(),cur:0,showDip:false};
const active=()=>S.mode==='hunt'||S.mode==='hbrief'||S.mode==='hdone';
const tr=s=>self.OSLO_LANG?.t(s)||s;
const sync=()=>{const L=Array.isArray(mem.hunt)?mem.hunt:[];G.found=new Set(L.filter(id=>PLACES.some(p=>p.id===id)))};
const save=()=>{mem.hunt=[...G.found];keep()};
const nextIdx=()=>{const i=PLACES.findIndex(p=>!G.found.has(p.id));return i<0?0:i};
const tgt=()=>G.found.size<PLACES.length?PLACES[G.cur]:null;

function diploma(isDone=false){
  card(c=>{
    c.append(el('p','over',tr('Discover Oslo')),el('h2','',isDone?tr('All 6 stars collected!'):G.found.size+' / '+PLACES.length+' '+tr('stars')));
    c.append(el('p','rules',isDone?tr('Amazing explorer! You visited all the landmarks and earned your Oslo diploma.'):tr('Travel on foot, by tram, boat, car or helicopter. No rush — enjoy the city!')));
    const L=el('div','res one');
    PLACES.forEach((p,i)=>{
      const got=G.found.has(p.id),r=el('div','who'+(got?' me':''));
      r.append(el('b','',got?'★':'☆'),el('span','',tr(p.n)),el('em','',got?tr('Stamp!'):tr(p.hint)));
      r.style.cursor='pointer';
      r.onclick=()=>{G.cur=i;card(null);S.mode='hunt';st.hold=false;say(tr(p.n)+': '+tr(p.hint),3400)};
      L.append(r)});
    c.append(L);
    const B=el('div','btns');
    const go=el('button','pri',isDone?tr('Explore freely'):G.found.size?tr('Keep exploring'):tr('Start hunt'));
    go.onclick=()=>{card(null);S.mode='hunt';st.hold=false;const t=tgt();if(t)say(tr('Hint')+': '+tr(t.hint),4000)};
    const rs=el('button','sec',tr('Reset stamps'));
    rs.onclick=()=>{G.found.clear();G.cur=0;save();diploma(false)};
    const me=el('button','sec',tr('Menu'));me.onclick=toMenu;
    B.append(go,rs,me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){go.click();return true}}})}

function brief(){
  if(!st.ready)return;sync();G.on=true;G.cur=nextIdx();S.mode='hbrief';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;
  if(!pl.car&&!pl.swim)pl.place(O.MARK[0][1]-90,O.MARK[0][2]+95);
  diploma(G.found.size===PLACES.length)}

function tick(){
  if(!G.on||S.mode!=='hunt')return;
  for(let i=0;i<PLACES.length;i++){
    const p=PLACES[i];if(G.found.has(p.id))continue;
    if(Math.hypot(p.x-pl.x,p.y-pl.y)<p.r){
      G.found.add(p.id);save();self.Sound?.magic?.();
      if(G.found.size===PLACES.length){S.mode='hdone';st.hold=true;diploma(true);return}
      G.cur=nextIdx();const nx=tgt();
      say('★ '+tr(p.n)+'! ('+G.found.size+'/'+PLACES.length+')'+(nx?' · '+tr('Next')+': '+tr(nx.n):''),4200);
      return}}}

function frame({add,li,see}){
  if(!G.on||!active())return;
  for(let i=0;i<PLACES.length;i++){
    const p=PLACES[i];if(G.found.has(p.id))continue;
    const isCur=i===G.cur;
    if(see(p.x,p.y)){
      add(12,p.x,p.y,Math.sin(S.t*3+i)*.4+1.6,S.t*1.6,isCur?[1,.82,.1]:[.95,.7,.2],0,0,0,0,0);
      add(11,p.x,p.y,0,0,isCur?[1,.85,.15]:[.9,.65,.2],0);
      if(st.L.night>.05)li.push(p.x-cam.x,p.y-cam.y,22,0,1.2*st.L.night,.95*st.L.night,.2*st.L.night,0)}
    if(isCur)tag('ht'+p.id,'★ '+tr(p.n)+' · '+km(Math.hypot(p.x-pl.x,p.y-pl.y)),p.x,p.y,7,'way','#e0a800',true)}}

function mini(c,X,Y){
  if(!G.on||!active())return;
  for(let i=0;i<PLACES.length;i++){
    const p=PLACES[i],got=G.found.has(p.id),x=X(p.x),y=Y(p.y);
    if(x<-20||y<-20||x>400||y>400)continue;
    c.save();c.fillStyle=got?'#27ae60':i===G.cur?'#ffd23c':'#f39c12';c.strokeStyle='#16181c';c.lineWidth=2.5;
    c.beginPath();c.arc(x,y,i===G.cur?12:9,0,7);c.fill();c.stroke();
    c.fillStyle=got?'#fff':'#16181c';c.font='900 13px Overpass,sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.translate(x,y);c.rotate(-(c._rot||0));c.fillText(got?'✓':'★',0,1);c.restore()}}

function map(c,X,Y){
  if(!G.on||!active())return;
  for(let i=0;i<PLACES.length;i++){
    const p=PLACES[i],got=G.found.has(p.id),x=X(p.x),y=Y(p.y),t=(got?'✓ ':'★ ')+tr(p.n);
    c.fillStyle=got?'#27ae60':i===G.cur?'#ffd23c':'#f39c12';c.strokeStyle='#16181c';c.lineWidth=2;
    c.beginPath();c.arc(x,y,11,0,7);c.fill();c.stroke();
    const w=c.measureText(t).width+16;c.fillStyle=got?'#27ae60':'#16181c';c.beginPath();c.roundRect(x+15,y-12,w,24,5);c.fill();
    c.fillStyle='#fff';c.fillText(t,x+23,y+1.5)}}

function hud(){
  const on=G.on&&S.mode==='hunt';if(!on)return false;
  const t=tgt();$('rh').style.display='';$('rhLeg').textContent=tr('Discover Oslo')+' · '+G.found.size+'/'+PLACES.length+' ★';
  $('rhT').textContent=t?km(Math.hypot(t.x-pl.x,t.y-pl.y)):'★';
  $('rhS').textContent=t?tr('Hint')+': '+tr(t.hint):tr('All 6 stars collected!');
  const bj=$('bJobs');if(bj){bj.style.display='';bj.firstChild.textContent=tr('Diploma')}
  return true}

function key(k){if(S.mode==='hunt'&&k==='KeyO'){diploma(G.found.size===PLACES.length);return true}return false}
if($('bHunt'))$('bHunt').onclick=e=>{e.currentTarget.blur();brief()};
return{G,PLACES,active,brief,diploma,tick,frame,mini,map,hud,key,stop(){G.on=false}}}
