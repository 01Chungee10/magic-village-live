// Keep the public game lightweight. No network or account for unpaired play.
const key='sparkle-family-pairing-code-v1';
function connected(){
 try{return isSecureContext&&Boolean(localStorage.getItem(key))}catch{return false}
}
let starting,timer,retry;
function notify(state){dispatchEvent(new CustomEvent('magic-trace-status',{detail:{state}}))}
async function run(){
 clearTimeout(timer);
 if(!connected()){notify('local');return}
 if(!navigator.onLine){notify('pending');return}
 try{
  starting??=import('./trace-sync.js?v=68');
  const api=await starting;
  const result=await api.syncTraces();
  clearTimeout(retry);
  if(result.state==='pending'&&!document.hidden)retry=setTimeout(run,45000);
 }catch{starting=null;notify('pending')}
}
function queue(delay=950){
 if(!connected())return;
 clearTimeout(timer);timer=setTimeout(run,delay);
}
for(const type of ['sparkle-response-recorded','magic-trace-recorded'])addEventListener(type,()=>queue());
for(const type of ['online','magic-family-linked','magic-family-refresh'])addEventListener(type,()=>queue(120));
addEventListener('magic-family-unlinked',()=>{clearTimeout(timer);clearTimeout(retry);notify('local')});
addEventListener('magic-sync-request',run);
addEventListener('pageshow',()=>queue(250));
addEventListener('storage',e=>{if(e.key===key)run()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queue(250)});
if(connected()){
 notify('syncing');queue(300);
}else notify('local');
