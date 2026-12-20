import {selected} from './echo.mjs';
import {vocabulary} from './meaning.mjs';
import {generate,idea} from './generate.mjs';
import {illustrate} from './picture.mjs';
import {narrate} from '../talk-story/voice.mjs';

const acts=['say','ask','offer','agree','decline','unsure','greet','bye','help','unknown'];
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const bytes=s=>encoder.encode(s);
const exactly=(obj,...keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
function to64(data){
 let binary='';
 for(let i=0;i<data.length;i+=16384)binary+=String.fromCharCode(...data.subarray(i,i+16384));
 return btoa(binary);
}
const from64=text=>Uint8Array.from(atob(text),ch=>ch.charCodeAt(0));
async function body(req){
 if(!/^application\/json\b/i.test(req.headers.get('content-type')||'')||!req.body||Number(req.headers.get('content-length'))>11500)return null;
 const reader=req.body.getReader();
 let size=0,s='';
 for(;;){
  const {value,done}=await reader.read();
  if(done)break;
  if((size+=value.length)>11500){await reader.cancel();return null}
  s+=decoder.decode(value,{stream:false});
 }
 return JSON.parse(s);
}
// Opaque to edits, readable by this browser. Only generated scene text and
// a small set of lesson concepts live here, never a family ID or transcript.
async function sign(key,code,state){
 const packet=to64(bytes(JSON.stringify({...state,expires:Date.now()+30*60_000})));
 const mac=await crypto.subtle.sign('HMAC',key,bytes('chat1.'+code+'.'+packet));
 return packet+'.'+to64(new Uint8Array(mac));
}
async function unpack(key,code,token){
 if(typeof token!=='string'||token.length>10500||token.split('.').length!==2)return null;
 const [packet,sig]=token.split('.');
 if(!await crypto.subtle.verify('HMAC',key,from64(sig),bytes('chat1.'+code+'.'+packet)))return null;
 const state=JSON.parse(decoder.decode(from64(packet)));
 return state.expires>Date.now()?state:null;
}

function validReply(reply,current){
 if(exactly(reply,'example')&&reply.example===true&&current.example)return {sample:current.example,language:'en'};
 if(exactly(reply,'act','ids','language','picks')){
  const {picks,...plain}=reply;
  const extra=selected(current,picks);
  if(!extra||plain.language!=='en'||!validReply(plain,current))return null;
  return {...plain,act:plain.act==='unknown'?'say':plain.act,extra};
 }
 if(!exactly(reply,'act','ids','language')||!acts.includes(reply.act)||!['ko','mixed','en','none'].includes(reply.language)
   ||!Array.isArray(reply.ids)||reply.ids.length>6||new Set(reply.ids).size!==reply.ids.length||
   reply.ids.some(id=>typeof id!=='string'||!Object.hasOwn(vocabulary,id)))return null;
 return reply;
}
async function prepare(data,key){
 if(!data||typeof data.code!=='string'||!/^[A-Za-z0-9_-]{20,128}$/.test(data.code))return null;
 if(exactly(data,'code','level')&&['short','full'].includes(data.level)){
  return {state:{level:data.level,seed:crypto.getRandomValues(new Uint8Array(1))[0],history:[],
    progress:0,tries:0,lastPaint:0,canvas:'',thread:''},reply:null};
 }
 const state=await unpack(key,data.code,data.ticket);
 if(!state)return null;
 const {current}=state;
 if(exactly(data,'code','ticket','paint')&&data.paint===true&&state.draw&&current.art){
  return {art:current.art,draw:state.draw};
 }
 if(exactly(data,'code','ticket','speak')&&['line','example'].includes(data.speak)){
  return current[data.speak]?{line:current[data.speak]}:null;
 }
 if(!exactly(data,'code','ticket','reply')||current.end)return null;
 const reply=validReply(data.reply,current);
 if(!reply)return null;
 state.history.push({otter:current.line});
 state.history=state.history.slice(-6);
 return {state,reply};
}
function advance(state,reply,result){
 const {thread,...current}=result;
 if(reply){
  const record=state.history.at(-1);
  record.idea=idea(reply);
  if(current.coaching)record.needsEnglish=true;
  else state.progress++;
 }
 state.tries=current.coaching?state.tries+1:0;
 if(!current.coaching)state.thread=thread;
 if(current.art===state.canvas)current.art='';
 state.draw=null;
 if(current.art){
  state.draw=crypto.randomUUID();
  state.canvas=current.art;
  state.lastPaint=state.progress;
 }
 state.current=current;
 return current;
}
export function chatHandler({url,serviceKey,key,secret,fetchImpl=fetch,writeTurn=generate,speak=narrate,paint=illustrate}){
 const signing=secret?crypto.subtle.importKey('raw',bytes(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']):null;
 return async req=>{
  const origin=req.headers.get('origin')||'';
  if(origin!=='https://01chungee10.github.io'&&!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(origin))return new Response(null,{status:403});
  const headers={'Access-Control-Allow-Origin':origin,'Vary':'Origin','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
   'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type, apikey, x-client-info, authorization'};
  const empty=status=>new Response(null,{status,headers});
  if(req.method==='OPTIONS')return empty(204);
  if(req.method!=='POST')return empty(405);
  if(!key||!url||!serviceKey||!signing)return empty(503);
  const input=await body(req).catch(()=>null);
  const job=await prepare(input,await signing).catch(()=>null);
  if(!job)return empty(400);
  const stop=new AbortController();
  const signal=AbortSignal.any([stop.signal,req.signal,AbortSignal.timeout(job.draw?85000:32000)]);
  try{
   const check=await fetchImpl(url+'/rest/v1/rpc/'+(job.draw?'magic_claim_talk_art':'magic_claim_talk_turn'),{
    method:'POST',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(3000)]),
    headers:{apikey:serviceKey,Authorization:'Bearer '+serviceKey,'Content-Type':'application/json'},
    body:JSON.stringify({p_code:input.code,p_draw:job.draw})
   });
   if(!check.ok)return empty(503);
   if(await check.json()!==true)return empty(403);
   if(signal.aborted)return empty(408);
   if(job.draw){
    const webp=await paint(job.art,key,signal,fetchImpl);
    return new Response(webp,{headers:{...headers,'Content-Type':'image/webp'}});
   }
   if(job.line){
    const wav=await speak(job.line,key,signal);
    return new Response(wav,{headers:{...headers,'Content-Type':'audio/wav'}});
   }
   const {state,reply}=job;
   const current=advance(state,reply,await writeTurn(state,reply,key,signal,fetchImpl));
   const ticket=await sign(await signing,input.code,state);
   // Send the safe text first so the learner can read as the voice loads.
   const stream=new ReadableStream({
    async start(controller){
     controller.enqueue(bytes(JSON.stringify({turn:current,ticket})+'\n'));
     let wav=null;
     try{wav=to64(await speak(current.line,key,signal))}catch{}
     try{controller.enqueue(bytes(JSON.stringify({wav})+'\n'));controller.close()}catch{}
    },
    cancel(){stop.abort()}
   });
   return new Response(stream,{headers:{...headers,'Content-Type':'application/x-ndjson; charset=utf-8'}});
  }catch{return empty(503)}
 };
}
