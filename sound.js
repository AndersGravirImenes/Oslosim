// Procedural sound with Web Audio: wind, footsteps, bike freewheel, engines, tram bell, ferry horn and variometer. No audio files.
const Sound=(()=>{
const $=i=>document.getElementById(i);let on=true;try{on=localStorage.getItem('oslo-sound')!=='0'}catch(e){}
let ctx=null,out=null,noise=null,wind=null,windF=null,hum=null,humG=null,humF=null;
function ui(){const b=$('bSound');if(b)b.firstChild.textContent=(self.OSLO_LANG?.t(on?'Sound':'Muted'))||(on?'Sound':'Muted')}
function init(){
  if(ctx||!on)return;const AC=self.AudioContext||self.webkitAudioContext;if(!AC)return;
  ctx=new AC();out=ctx.createGain();out.gain.value=.55;out.connect(ctx.destination);
  const sr=ctx.sampleRate,buf=ctx.createBuffer(1,sr*2,sr),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noise=buf;
  const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
  windF=ctx.createBiquadFilter();windF.type='bandpass';windF.frequency.value=420;windF.Q.value=.75;
  wind=ctx.createGain();wind.gain.value=0;src.connect(windF);windF.connect(wind);wind.connect(out);src.start();
  hum=ctx.createOscillator();hum.type='sawtooth';hum.frequency.value=55;
  humF=ctx.createBiquadFilter();humF.type='lowpass';humF.frequency.value=180;
  humG=ctx.createGain();humG.gain.value=0;hum.connect(humF);humF.connect(humG);humG.connect(out);hum.start();
}
const wake=()=>{if(!on)return;if(!ctx)init();if(ctx?.state==='suspended')ctx.resume().catch(()=>{})};
for(const e of['pointerdown','keydown'])addEventListener(e,wake,{passive:true});
addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend().catch(()=>{});else if(on)ctx.resume().catch(()=>{})});
function toggle(){on=!on;try{localStorage.setItem('oslo-sound',on?'1':'0')}catch(e){}ui();if(!on&&ctx)ctx.suspend().catch(()=>{});else wake();return on}

function tone(f,dur,vol=.12,type='sine',when=0,slide=0){
  if(!ctx||!on||ctx.state!=='running')return;const t=ctx.currentTime+when,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.02)}
function burst(dur,freq,q,vol=.08,type='bandpass',when=0){
  if(!ctx||!on||ctx.state!=='running'||!noise)return;const t=ctx.currentTime+when,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  s.buffer=noise;f.type=type;f.frequency.setValueAtTime(freq,t);f.Q.setValueAtTime(q,t);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*1.5,dur+.03)}
const bell=()=>{for(const[w,v]of[[0,.11],[.13,.13]]){tone(1380,.28,v,'sine',w);tone(2960,.16,v*.55,'sine',w);tone(4180,.09,v*.25,'triangle',w)}};
const horn=()=>{tone(131,.55,.11,'sawtooth',0,-4);tone(165,.55,.08,'triangle',.02,-4)};

let stepN=0,clickT=0,varT=0,chopT=0,bellT=0,lastCnt='',lastMode='',lastRide=null,lastDone=0,lastJobs=0,lastPen=0,wasWet=false,lastSh=0;
function tick(dt,O){
  ui();if(!ctx||!on||ctx.state!=='running'||!O?.pl)return;
  const{st,pl,city,world,inp}=O,R=self.OSLO_RACE,S=R?.S,t=ctx.currentTime;
  if(!st.playing||st.map||Homes.on){wind.gain.setTargetAtTime(0,t,.08);humG.gain.setTargetAtTime(0,t,.08);return}
  const v=Math.hypot(pl.vx,pl.vy),air=!!st.air,ride=pl.ride;
  // wind and rushing air
  const wg=air?Math.min(.16,.02+v*.0045):Math.min(.10,Math.max(0,v-3)*.0032);
  wind.gain.setTargetAtTime(pl.tun||pl.sub?wg*.45:wg,t,.08);windF.frequency.setTargetAtTime(air?340+v*18:280+v*24,t,.1);
  // engine, electric motor or hull hum
  let hg=0,hf=55,lp=180,ht='sawtooth';
  if(ride){const m=ride.l.m;hg=m==='f'?.045:.035+Math.min(.04,v*.002);hf=m==='f'?44+v*2.2:m==='T'?65+v*5:58+v*4;lp=m==='f'?140:260;ht=m==='f'?'sawtooth':'triangle'}
  else if(pl.car&&!air){const ty=pl.car.ty;if(ty<8){hg=.022+Math.min(.055,v*.0018)+(inp.up?.012:0);hf=42+v*2.8+(ty===7?-10:0);lp=160+v*9;ht='sawtooth'}
    else if(ty===9&&v>.4){hg=Math.min(.035,v*.004);hf=190+v*28;lp=520;ht='sine'}}
  else if(R?.He?.on){const r=R.He.G.rot;hg=.05*r;hf=38+14*r;lp=210;if((chopT-=dt)<=0&&r>.2){chopT=.085/r;burst(.06,120,.9,.11*r,'lowpass')}}
  if(hum.type!==ht)hum.type=ht;hum.frequency.setTargetAtTime(hf,t,.07);humF.frequency.setTargetAtTime(lp,t,.08);humG.gain.setTargetAtTime(hg,t,.07);
  // footsteps on asphalt, snow or shallow water, and bicycle freewheel clicks
  if(!pl.car&&!ride&&!air&&!st.hold&&v>.45&&pl.z<.35&&!pl.hurt){const k=Math.floor(pl.ph/Math.PI);if(k!==stepN){stepN=k;
    if(world.wet(pl.x,pl.y)>.4)burst(.08,950,1.4,.055);else if(st.sn>.5)burst(.065,2400,1.1,.045,'highpass');else burst(.04,190,.9,.05,'lowpass')}}
  if(pl.car?.ty===8&&!air&&!pl.hurt&&v>2.2&&!inp.up){if((clickT-=dt)<=0){clickT=clamp(.22/v,.028,.11);tone(2400,.014,.022,'square')}}
  // variometer while paragliding
  if(R?.Fl?.active()&&S?.mode==='fly'){const vs=R.Fl.G.vs;varT-=dt;
    if(vs>.25&&varT<=0){const p=clamp(.44-vs*.06,.11,.44);varT=p;tone(520+Math.min(6,vs)*105,p*.55,.075,'triangle',0,25)}
    else if(vs<-3.3&&varT<=0){varT=.28;tone(Math.max(145,245+(vs+3.3)*26),.24,.055,'sawtooth')}}
  // nearby trams starting from a stop ring their bell
  bellT-=dt;if(!pl.tun&&!air&&bellT<=0)for(const c of city.svc)if(c.l.m==='t'&&c.v>.2&&c.v<2.2&&!c.w?.stop&&Math.hypot(c.x-pl.x,c.y-pl.y)<48){bellT=7;bell();break}
  // boarding trams or ferries
  if(ride!==lastRide){if(ride?.l.m==='t')bell();else if(ride?.l.m==='f')horn();lastRide=ride}
  // countdown, courier orders, finishes, speed camera and impacts
  const cnt=$('count')?.style.opacity>'0.2'?$('count').textContent:'';
  if(cnt&&cnt!==lastCnt){if(/^[123]$/.test(cnt))tone(440,.11,.09,'triangle');else tone(880,.22,.12,'triangle')}lastCnt=cnt;
  if(S){
    if(S.mode!==lastMode){
      if((S.mode==='done'||S.mode==='fdone'&&!R.Fl.G.why||S.mode==='cdone'&&R.Co.G.pay>0)){tone(523.25,.18,.1,'triangle',0);tone(659.25,.2,.1,'triangle',.09);tone(783.99,.32,.12,'triangle',.18)}
      lastMode=S.mode}
    if(S.pen>lastPen){burst(.035,3200,1.6,.12,'highpass');tone(1200,.04,.06,'square',.02)}lastPen=S.pen;
    const cg=R.Co?.G;if(cg?.on){const nj=cg.jobs.filter(j=>j.st==='go').length,nd=cg.done.length;
      if(nd>lastDone){tone(587.33,.11,.09,'triangle',0);tone(880,.18,.11,'triangle',.08)}else if(nj>lastJobs){tone(523.25,.09,.08,'sine',0);tone(659.25,.12,.08,'sine',.06)}
      lastDone=nd;lastJobs=nj}else{lastDone=0;lastJobs=0}}
  if(pl.shake>lastSh+.22){burst(.14,140,.8,Math.min(.18,pl.shake*.16),'lowpass');tone(85,.12,.1,'triangle',0,-35)}lastSh=pl.shake;
  if(!!pl.wet&&!wasWet){burst(.32,720,1.1,.14);burst(.45,280,.8,.12,'lowpass',.05)}wasWet=!!pl.wet;
}
return{tick,toggle,ui,bell,horn,get on(){return on}}})();
