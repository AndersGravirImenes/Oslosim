// The game as an app on the home screen: the button that puts it there, and the copy that works without a network (sw.js).
(()=>{
const $=i=>document.getElementById(i),UA=navigator.userAgent,IOS=/iPhone|iPad|iPod/.test(UA)||/Mac/.test(UA)&&navigator.maxTouchPoints>1,PHONE=matchMedia('(pointer:coarse)').matches;
const app=()=>self.OSLO_APP||navigator.standalone||matchMedia('(display-mode:standalone)').matches||matchMedia('(display-mode:fullscreen)').matches;
let ask=null;const show=()=>{$('bApp').style.display=PHONE&&!app()&&(IOS||ask)?'':'none'};
addEventListener('beforeinstallprompt',e=>{if(!PHONE)return;e.preventDefault();ask=e;show()});
addEventListener('appinstalled',()=>{ask=null;$('bApp').style.display='none';$('appMsg').textContent=''});
$('bApp').onclick=async()=>{
  // on iPhone and iPad only the person can do it, from the browser's own menu
  if(!ask){$('appMsg').textContent='Tap Share in the browser, and then “Add to Home Screen”.';$('appMsg').scrollIntoView({block:'center'});return}
  const a=ask;ask=null;try{await a.prompt();await a.userChoice}catch(e){console.warn(e.message)}show()};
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
