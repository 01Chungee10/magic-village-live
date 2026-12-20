import {CLOUD_CONFIG} from '../platform/cloud-config.js';
import {routes} from './routes.js';
import {routeKey} from './practice.js';

// The authoring build covers every path. Only enable live mode after deploying
// the dedicated quota RPC, function and its server-side secret.
export const liveEnabled=true;
export function pairing(){
 try{
  if(!liveEnabled||!CLOUD_CONFIG.enabled||!isSecureContext||!navigator.onLine)return null;
  const code=localStorage.getItem('sparkle-family-pairing-code-v1');
  if(/^[A-Za-z0-9_-]{20,128}$/.test(code||'')&&JSON.parse(localStorage.getItem('sparkle-cloud-state-v2'))?.familyId)return code;
 }catch{}
 return null;
}
export const connected=()=>!!pairing();
export async function followup(scene,level,path,options,signal){
 const code=pairing();
 const find=id=>options.findIndex(o=>o.id===id);
 const fallback={index:Math.max(0,find(routes[routeKey(scene,level,path)])),source:code?'backup':'prepared'};
 if(!code||signal.aborted)return fallback;
 const controller=new AbortController(),stop=()=>controller.abort();
 const timer=setTimeout(stop,10500);
 signal.addEventListener('abort',stop,{once:true});
 try{
  const response=await fetch(CLOUD_CONFIG.url+'/functions/v1/talk-turn',{
   method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',
   headers:{apikey:CLOUD_CONFIG.publishableKey,'Content-Type':'application/json'},
   body:JSON.stringify({code,scene,level,path}),signal:controller.signal
  });
  if(!response.ok)return fallback;
  const index=find((await response.json()).id);
  return !controller.signal.aborted&&index>=0&&code===pairing()?{index,source:'live'}:fallback;
 }catch{return fallback}
 finally{clearTimeout(timer);signal.removeEventListener('abort',stop)}
}
