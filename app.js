// The game as an app: the button that gets it, and the copy that works without a network (sw.js).
(()=>{
const $=i=>document.getElementById(i),UA=navigator.userAgent,IOS=/iPhone|iPad|iPod/.test(UA)||/Mac/.test(UA)&&navigator.maxTouchPoints>1,PHONE=matchMedia('(pointer:coarse)').matches;
const app=()=>self.OSLO_APP||navigator.standalone||matchMedia('(display-mode:standalone)').matches||matchMedia('(display-mode:fullscreen)').matches;
// always the newest one: see android/ in README.md
const APK='https://github.com/AndersGravirImenes/Oslosim/releases/latest/download/oslosim.apk',DROID=/Android/.test(UA),M=$('appMsg');
let ask=null;const show=()=>{$('bApp').style.display=app()?'none':''},add=(t,s,c)=>{const e=document.createElement(t);e.textContent=s;if(c)e.className=c;M.append(e);return e};
addEventListener('beforeinstallprompt',e=>{if(!PHONE)return;e.preventDefault();ask=e;if(M.firstChild)fill()});
addEventListener('appinstalled',()=>{ask=null;$('bApp').style.display='none';M.textContent=''});
const fill=()=>{M.textContent='';
  if(!IOS){const a=add('a','Download for Android (64 MB)','sec');a.href=APK;a.rel='noopener';add('p',DROID?'Open the file when it has arrived. The first time, the phone asks you to allow installing from the browser.':'Open oslosim.no on the phone to install it there.')}
  // on iPhone and iPad only the person can do it, from the browser's own menu
  if(IOS)add('p','Tap Share in the browser, and then “Add to Home Screen”.');else if(!DROID)add('p','iPhone and iPad: open oslosim.no in Safari, tap Share, and then “Add to Home Screen”.');
  if(ask)add('button','Only put it on the home screen','sec').onclick=async()=>{const a=ask;ask=null;try{await a.prompt();await a.userChoice}catch(e){console.warn(e.message)}if(M.firstChild)fill()}};
$('bApp').onclick=()=>{const on=!M.firstChild;if(on)fill();else M.textContent='';$('bApp').setAttribute('aria-expanded',on);if(on)M.scrollIntoView({block:'center'})};
show();
// in the apps (ios/, android/) the whole city is there already, and the log-in cannot find its way back yet
if(self.OSLO_APP){$('account').style.display='none';return}
const gone=()=>self.OSLO?.say('No network. The parts of the city you have been to still work',4200);addEventListener('offline',gone);
// not while working on the game on one's own computer, unless the address ends with ?app
const own=/^(localhost|127\.|\[::1\])/.test(location.hostname)&&!/[?&]app\b/.test(location.search);
if(own||!('serviceWorker'in navigator)||!isSecureContext)return;
if(app())navigator.storage?.persist?.().catch(()=>{});
navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(r=>{
  // once the city stands, so that nothing competes with loading it
  const send=()=>{if(!self.OSLO?.st.ready)return setTimeout(send,2000);if(!navigator.onLine)gone();r.active?.postMessage({keep:[location.href,...performance.getEntriesByType('resource').map(e=>e.name)]})};send()}).catch(e=>console.warn('offline copy',e.message));
})();
