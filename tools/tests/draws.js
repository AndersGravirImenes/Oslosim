// Opens the game in Chrome and looks at the picture: is the city drawn, and does the code run without errors?
// Run: node tools/tests/draws.js          (CHROME=path to the browser, if it is not found by itself. Node 22 or later, no packages)
// The other checks only read the code, so a game that was all black once passed them and was published.
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'../..'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const CHROME=[process.env.CHROME,'/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&fs.existsSync(p));
if(!CHROME){console.error('Chrome was not found. Say where it is with CHROME=');process.exit(1)}
const TYPE={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const web=http.createServer((q,a)=>{
  const f=path.join(ROOT,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));
  if(!f.startsWith(ROOT+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){a.writeHead(404);return a.end()}
  a.writeHead(200,{'Content-Type':TYPE[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(a)});

// Without a graphics card one picture can take seconds, so the city would never finish loading. All the code of the game runs as usual, but nothing is painted until look() asks for it
const still=`window.testDraws=false;for(const n of['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const P=WebGL2RenderingContext.prototype,f=P[n];P[n]=function(...a){if(window.testDraws)f.apply(this,a)}}`;
// runs in the page. Two pictures, since the first may use shadows from the one before it. It has to be read right after it is drawn, before the browser clears it
const look=`(()=>{testDraws=true;try{OSLO.frame(.016);OSLO.frame(.016)}finally{testDraws=false}const v=document.getElementById('view'),c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.drawImage(v,0,0,64,64);
  const d=x.getImageData(0,0,64,64).data,s=new Set();let sum=0;for(let i=0;i<d.length;i+=4){s.add(d[i]>>4<<8|d[i+1]>>4<<4|d[i+2]>>4);sum+=d[i]+d[i+1]+d[i+2]}return{colours:s.size,light:Math.round(sum/64/64/3)}})()`;

async function open(name,phone){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'oslo-draws-')),errors=[];
  // drawn by the processor, since the machines at GitHub have no graphics card. No address but this one can be reached, so nothing is sent to the servers of the game
  const p=spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost','--window-size=640,480','about:blank'],{stdio:'ignore'});
  own.add(p);let ws;
  try{
    const file=path.join(dir,'DevToolsActivePort');for(let i=0;i<150&&!(fs.existsSync(file)&&fs.readFileSync(file,'utf8').includes('\n'));i++)await wait(100);
    const port=fs.readFileSync(file,'utf8').split('\n')[0],tab=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type==='page');
    ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=()=>no(new Error('no contact with Chrome'))});
    let n=0;const asked=new Map(),send=(method,params={})=>new Promise((ok,no)=>{asked.set(++n,[ok,no]);ws.send(JSON.stringify({id:n,method,params}))});
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const[ok,no]=asked.get(m.id);asked.delete(m.id);m.error?no(new Error(m.error.message)):ok(m.result)}
      else if(m.method==='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push((d.exception?.description||d.text).split('\n').slice(0,2).join(' '))}
      // got() and the workers in main.js catch their own errors and write them here
      else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value??a.description).join(' '))};
    const run=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error((r.exceptionDetails.exception?.description||r.exceptionDetails.text).split('\n').slice(0,2).join(' '));return r.result.value};
    const until=async(what,expression,s)=>{for(const end=Date.now()+s*1e3;Date.now()<end;await wait(250)){if(errors.length)throw new Error(errors[0]);if(await run(expression))return}throw new Error('waited '+s+' s for '+what)};
    await send('Runtime.enable');await send('Page.enable');await send('Page.addScriptToEvaluateOnNewDocument',{source:still});
    // a phone draws in its own way: smaller shadows, no smoothing of edges, and the power saver
    if(phone){await send('Emulation.setDeviceMetricsOverride',{width:375,height:667,deviceScaleFactor:1,mobile:true});await send('Emulation.setTouchEmulationEnabled',{enabled:true})}
    await send('Page.navigate',{url:`http://localhost:${web.address().port}/`});
    await until('the city to load',"!!(window.OSLO&&OSLO.st.ready)",100);
    if(phone&&!await run("OSLO.st.eco&&matchMedia('(pointer:coarse)').matches"))throw new Error('this was not drawn as on a phone');
    await run("OSLO.begin()");
    for(const[view,set]of[['day',''],['tilted',"OSLO.act.view()"],['the next light',"OSLO.act.time()"]]){
      if(set)await run(set);await until('the streets around',"OSLO.st.need===0&&[...OSLO.tiles.values()].some(Boolean)",100);
      await wait(1500);const t=Date.now(),r=await run(look);if(errors.length)throw new Error(errors[0]);
      if(r.colours<25)throw new Error(`${view}: the picture is almost empty, ${r.colours} colours and light ${r.light} of 255`);
      console.log(`ok: ${name}, ${view}: ${r.colours} colours, light ${r.light} of 255 (${((Date.now()-t)/1e3).toFixed(1)} s to draw)`)}
  }finally{ws?.close();const gone=new Promise(r=>p.once('exit',r));p.kill();await Promise.race([gone,wait(5000)]);try{fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch(e){}}
}
const own=new Set();process.on('exit',()=>{for(const p of own)p.kill()});for(const s of['SIGINT','SIGTERM'])process.on(s,()=>process.exit(1));
setTimeout(()=>{console.error('NOT DRAWN: not finished in 4 minutes');process.exit(1)},24e4).unref();
web.listen(0,'localhost',async()=>{
  const R=await Promise.allSettled([open('computer',false),open('phone',true)]);web.closeAllConnections();web.close();
  R.forEach((r,i)=>{if(r.status==='rejected'){console.error(`NOT DRAWN, ${['computer','phone'][i]}: ${r.reason.message}`);process.exitCode=1}})});
