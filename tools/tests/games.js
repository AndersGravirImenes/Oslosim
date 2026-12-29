// Opens every mini-game in Chrome (desktop + mobile in Norwegian) and checks that each starts and ticks without errors.
// On mobile (390x844), also verifies that the 11 full-screen management/sport games keep pinned top-bar controls on screen
// and leave at least 26 px clearance at the bottom for the © OpenStreetMap / ©Kartverket credit line.
// Run: node tools/tests/games.js          (CHROME=path to the browser, if not found automatically. Node 22+, no packages)
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'../..'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const CHROME=[process.env.CHROME,'/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&fs.existsSync(p));
if(!CHROME){console.error('Chrome was not found. Say where it is with CHROME=');process.exit(1)}
const TYPE={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const web=http.createServer((q,a)=>{
  const f=path.join(ROOT,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));
  if(!f.startsWith(ROOT+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){a.writeHead(404);return a.end()}
  a.writeHead(200,{'Content-Type':TYPE[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(a)});

// Skip WebGL draw calls so software rendering doesn't stall loading while all game JS/DOM/2D canvas runs normally.
const still=`window.testDraws=false;for(const n of['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const P=WebGL2RenderingContext.prototype,f=P[n];P[n]=function(...a){if(window.testDraws)f.apply(this,a)}}`;

const MODES=[
  {k:'Po',kind:'service'},
  {k:'Am',kind:'service'},
  {k:'Fi',kind:'service'},
  {k:'Ty',kind:'full',top:'tycTop',bot:'tycBot',stats:'tycStats'},
  {k:'Stw',kind:'full',top:'stTop',bot:'stBot',stats:'stStats'},
  {k:'Sm',kind:'full',top:'simTop',bot:'simBot',stats:'simStats'},
  {k:'Rc',kind:'full',top:'rcTop',bot:'rcBot',stats:'rcStats'},
  {k:'Ho',kind:'full',top:'hoTop',bot:'hoBot',stats:'hoStats'},
  {k:'Ha',kind:'full',top:'haTop',bot:'haBot',stats:'haStats'},
  {k:'Rt',kind:'full',top:'rtTop',bot:'rtBot',stats:'rtStats'},
  {k:'Mg',kind:'full',top:'mgTop',bot:'mgWrap',stats:'mgStats'},
  {k:'Fe',kind:'full',top:'feTop',bot:'feBot',stats:'feStats'},
  {k:'Nm',kind:'full',top:'nmTop',bot:'nmBot',stats:'nmStats'},
  {k:'Bi',kind:'full',top:'biTop',bot:'biBot',stats:'biStats'},
  {k:'Bg',kind:'arcade'},
  {k:'Sd',kind:'arcade'},
  {k:'Sk',kind:'arcade'},
  {k:'Cg',kind:'arcade'},
  {k:'Cn',kind:'arcade'},
  {k:'Pb',kind:'arcade'},
  {k:'Ul',kind:'arcade'},
  {k:'Oa',kind:'arcade'},
  {k:'Nt',kind:'arcade'}
];

async function runProfile(name,w,h,mobile){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'oslo-games-')),errors=[];
  const p=spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost',`--window-size=${w},${h}`,'about:blank'],{stdio:'ignore'});
  own.add(p);let ws;
  try{
    const file=path.join(dir,'DevToolsActivePort');for(let i=0;i<150&&!(fs.existsSync(file)&&fs.readFileSync(file,'utf8').includes('\n'));i++)await wait(100);
    const port=fs.readFileSync(file,'utf8').split('\n')[0],tab=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type==='page');
    ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=()=>no(new Error('no contact with Chrome'))});
    let n=0;const asked=new Map(),send=(method,params={})=>new Promise((ok,no)=>{asked.set(++n,[ok,no]);ws.send(JSON.stringify({id:n,method,params}))});
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const[ok,no]=asked.get(m.id);asked.delete(m.id);m.error?no(new Error(m.error.message)):ok(m.result)}
      else if(m.method==='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push((d.exception?.description||d.text).split('\n').slice(0,2).join(' '))}
      else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value??a.description).join(' '))};
    const run=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error((r.exceptionDetails.exception?.description||r.exceptionDetails.text).split('\n').slice(0,2).join(' '));return r.result.value};
    const until=async(what,expression,s)=>{for(const end=Date.now()+s*1e3;Date.now()<end;await wait(250)){if(errors.length)throw new Error(errors[0]);if(await run(expression))return}throw new Error('waited '+s+' s for '+what)};
    await send('Runtime.enable');await send('Page.enable');await send('Page.addScriptToEvaluateOnNewDocument',{source:still});
    await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:mobile?2:1,mobile});
    if(mobile)await send('Emulation.setTouchEmulationEnabled',{enabled:true});
    await send('Page.navigate',{url:`http://localhost:${web.address().port}/`});
    await until('the city to load',"!!(window.OSLO&&OSLO.st.ready&&window.OSLO_RACE)",100);
    await run(`localStorage.setItem('oslo-lang','nb');OSLO_LANG?.set?.('nb');OSLO_RULES?.set(false);try{OSLO_RACE.setName?.('Test')}catch(e){}`);
    await wait(200);
    await run(`OSLO.begin()`);
    await wait(150);

    const issues=[];
    for(const m of MODES){
      errors.length=0;
      if(m.kind==='service'){
        await run(`OSLO_RACE.toMenu();OSLO_RACE[${JSON.stringify(m.k)}].brief()`);
        await until(`${m.k} start button`,"!!document.querySelector('#card button.pri:not([disabled])')",5).catch(()=>{});
      }
      const res=await run(`(()=>{
        const R=window.OSLO_RACE,g=R[${JSON.stringify(m.k)}];
        if(!g)return{err:'missing OSLO_RACE.${m.k}'};
        if(${JSON.stringify(m.kind)}==='service'){
          const btn=document.querySelector('#card button.pri:not([disabled])');
          if(btn)btn.click();else if(g.start)g.start();
          g.tick?.(0.05);g.tick?.(0.05);
          return{ok:true,mode:R.S?.mode||''};
        }
        R.toMenu();
        g.menu?.();
        let started=false;
        const pri=document.querySelector('#card button.pri');
        if(pri&&!pri.disabled){pri.click();started=true}
        if((!g.G?.uiEl||g.G.uiEl.style.display!=='flex')&&${JSON.stringify(m.kind)}==='full'){
          if(g.start)try{g.start();started=true}catch(e){}
          if(!g.G?.uiEl||g.G.uiEl.style.display!=='flex'){
            const anyBtn=[...document.querySelectorAll('#card button')].find(b=>!b.disabled&&/Start|Play|Spill|Open|Åpne|New|Ny/i.test(b.textContent));
            if(anyBtn)anyBtn.click();
          }
        }
        if(${JSON.stringify(m.kind)}==='arcade'){
          if(!started&&g.start)try{g.start()}catch(e){}
        }
        g.tick?.(0.05);g.tick?.(0.05);
        const ui=g.G?.uiEl||null;
        const shown=ui?getComputedStyle(ui).display==='flex':true;
        const topEl=${m.top?`document.getElementById(${JSON.stringify(m.top)})`:'null'};
        const botEl=${m.bot?`document.getElementById(${JSON.stringify(m.bot)})`:'null'};
        let maxRight=0,botPad=0,badCtrl='';
        if(topEl&&${mobile}){
          const kids=[...topEl.children].filter(el=>el.id!==${JSON.stringify(m.stats||'')}&&getComputedStyle(el).display!=='none');
          for(const k of kids){const r=k.getBoundingClientRect();if(r.width>0&&r.right>maxRight){maxRight=r.right;badCtrl=(k.textContent||k.tagName).trim().slice(0,24)}}
        }
        if(botEl&&${mobile}){
          botPad=parseFloat(getComputedStyle(botEl).paddingBottom)||0;
        }
        return{ok:true,shown,maxRight:Math.round(maxRight*10)/10,badCtrl,botPad:Math.round(botPad*10)/10,mode:R.S?.mode||''};
      })()`);
      await wait(60);
      if(errors.length)issues.push(`${m.k}: error: ${errors[0]}`);
      else if(res.err)issues.push(`${m.k}: ${res.err}`);
      else if(m.kind==='full'){
        if(!res.shown)issues.push(`${m.k}: uiEl did not open (display!=flex, mode=${res.mode})`);
        else if(mobile){
          if(res.maxRight>w+1)issues.push(`${m.k}: top bar control clips right edge (${res.maxRight} > ${w}: "${res.badCtrl}")`);
          if(res.botPad<26)issues.push(`${m.k}: bottom clearance too small (${res.botPad}px < 26px)`);
        }
      }
      await run(`OSLO_RACE.toMenu()`);
      const after=await run(`(()=>{
        const ct=document.getElementById('count'),cr=document.getElementById('credit'),ui=window.OSLO_RACE[${JSON.stringify(m.k)}]?.G?.uiEl||null;
        return{
          ctOp:ct?parseFloat(getComputedStyle(ct).opacity||'0'):0,
          crOk:!!cr&&getComputedStyle(cr).display!=='none'&&getComputedStyle(cr).visibility!=='hidden',
          uiHidden:!ui||getComputedStyle(ui).display==='none'
        };
      })()`);
      if(after.ctOp!==0)issues.push(`${m.k}: #count opacity not cleared after toMenu (${after.ctOp})`);
      if(!after.crOk)issues.push(`${m.k}: #credit hidden after toMenu`);
      if(m.kind==='full'&&!after.uiHidden)issues.push(`${m.k}: uiEl still visible after toMenu`);
    }
    // Direct #hash switch without calling toMenu() in between
    errors.length=0;
    await run(`location.hash='#festival';window.dispatchEvent(new HashChangeEvent('hashchange'))`);
    await wait(250);
    const sw1=await run(`(()=>{const ui=window.OSLO_RACE.Fe?.G?.uiEl;return{ok:!!(ui&&getComputedStyle(ui).display==='flex')||document.getElementById('card').style.display==='block'}})()`);
    await run(`location.hash='#biathlon';window.dispatchEvent(new HashChangeEvent('hashchange'))`);
    await wait(250);
    const sw2=await run(`(()=>{const feUi=window.OSLO_RACE.Fe?.G?.uiEl,biUi=window.OSLO_RACE.Bi?.G?.uiEl;return{feHidden:!feUi||getComputedStyle(feUi).display==='none',biShown:!!(biUi&&getComputedStyle(biUi).display==='flex')||document.getElementById('card').style.display==='block'}})()`);
    await run(`OSLO_RACE.toMenu()`);
    if(errors.length)issues.push(`hash-switch: error: ${errors[0]}`);
    if(!sw1.ok)issues.push(`hash-switch: #festival did not open`);
    if(!sw2.feHidden)issues.push(`hash-switch: #festival uiEl stayed visible after switching to #biathlon`);
    if(!sw2.biShown)issues.push(`hash-switch: #biathlon did not open`);
    // Targeted Track 5 regressions: Ul keeper lunge parity, Bg touch stride wiggle, Nm portrait tap/flying
    errors.length=0;
    const ulChk=await run(`(()=>{
      const R=window.OSLO_RACE,T=window.OSLO.touch;
      R.toMenu();R.Ul.startEvent('keeper');
      T.x=0.8;const v0=R.Ul.G.gkV;R.Ul.tick(0.05);const v1=R.Ul.G.gkV;R.Ul.use();const v2=R.Ul.G.gkV;T.x=0;
      R.toMenu();
      return{dTick:v1-v0,dLunge:v2-v1};
    })()`);
    if(!(ulChk.dTick<0&&ulChk.dLunge<0))issues.push(`Ul keeper lunge parity failed (dTick=${ulChk.dTick}, dLunge=${ulChk.dLunge})`);
    const bgChk=await run(`(()=>{
      const R=window.OSLO_RACE,T=window.OSLO.touch;
      R.toMenu();R.Bg.startEvent('longjump');
      for(let i=0;i<6;i++){T.x=i%2?0.8:-0.8;R.Bg.tick(0.05)}
      const vu=R.Bg.G.vu;T.x=0;R.toMenu();
      return{vu};
    })()`);
    if(!(bgChk.vu>2))issues.push(`Bg touch stride wiggle failed (vu=${bgChk.vu})`);
    if(mobile){
      const nmChk=await run(`(()=>{
        const R=window.OSLO_RACE;
        R.toMenu();R.Nm.start('sunday');
        const fly=!!R.Nm.flying(),cv=document.getElementById('nmCanvas');
        if(cv){const r=cv.getBoundingClientRect();cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.left+r.width/2,clientY:r.top+r.height/2,bubbles:true}))}
        R.toMenu();
        return{fly,ok:!!cv};
      })()`);
      if(!nmChk.ok||!nmChk.fly)issues.push(`Nm portrait check failed (ok=${nmChk.ok}, fly=${nmChk.fly})`);
    }
    if(errors.length)issues.push(`track5-checks: error: ${errors[0]}`);
    if(issues.length)throw new Error(issues.join('\n  '));
    console.log(`ok: ${name} (${w}x${h}, nb): all ${MODES.length} games opened, ticked, torn down & hash-switched without errors`);
  }finally{ws?.close();const gone=new Promise(r=>p.once('exit',r));p.kill();await Promise.race([gone,wait(5000)]);try{fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch(e){}}
}

const own=new Set();process.on('exit',()=>{for(const p of own)p.kill()});for(const s of['SIGINT','SIGTERM'])process.on(s,()=>process.exit(1));
setTimeout(()=>{console.error('GAMES TEST TIMEOUT: not finished in 4 minutes');process.exit(1)},24e4).unref();
web.listen(0,'localhost',async()=>{
  const R=await Promise.allSettled([runProfile('computer',1280,800,false),runProfile('phone',390,844,true)]);
  web.closeAllConnections();web.close();
  R.forEach((r,i)=>{if(r.status==='rejected'){console.error(`FAILED GAMES TEST, ${['computer','phone'][i]}:\n  ${r.reason.message}`);process.exitCode=1}});
});
