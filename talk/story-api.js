import {CLOUD_CONFIG} from '../platform/cloud-config.js';
import {pairing} from './next.js?v=74';
import {understand} from '../supabase/functions/talk-story/ideas.mjs?v=74';

function base64Voice(raw){
 if(!raw||typeof raw!=='string'||raw.length>1080000)return null;
 const wav=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));
 return wav.length>44&&wav[0]===82&&wav[1]===73?new Blob([wav],{type:'audio/wav'}):null;
}
export function intent(input,turn){
 const normal=text=>text.toLowerCase().replace(/[^a-z가-힣0-9]/g,'');
 const normalized=normal(input);
 const example=[turn.first,turn.second].findIndex(line=>line&&normal(line)===normalized);
 return example<0?understand(input):{example};
}
export const newStorySession=()=>session('talk-story');
export const newChatSession=()=>session('talk-chat');
function session(endpoint){
 const code=pairing();
 if(!code)return null;
 async function send(data,signal){
  if(code!==pairing()||signal.aborted)throw Error('disconnected');
  const r=await fetch(CLOUD_CONFIG.url+'/functions/v1/'+endpoint,{
   method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',
   headers:{apikey:CLOUD_CONFIG.publishableKey,'Content-Type':'application/json'},
   body:JSON.stringify({code,...data}),signal:AbortSignal.any([signal,AbortSignal.timeout(data.paint?90000:35500)])
  });
  if(!r.ok)throw Error(r.status===403?'limited':r.status===400?'expired':'unavailable');
  if(code!==pairing()||signal.aborted)throw Error('disconnected');
  return r;
 }
 return {
  async picture(ticket,signal){
   const r=await send({ticket,paint:true},signal);
   if(r.headers.get('content-type')!=='image/webp')throw Error('picture');
   const blob=await r.blob();
   if(blob.size<26||blob.size>2097152||code!==pairing()||signal.aborted)throw Error('picture');
   return blob;
  },
  async speak(ticket,speak,signal){
   const result=await send({ticket,speak},signal);
   if(!result.headers.get('content-type')?.startsWith('audio/wav'))throw Error('voice');
   const audio=await result.blob();
   if(audio.size>800000||audio.size<44)throw Error('voice');
   return audio;
  },
  async turn(payload,signal,show){
   const r=await send(payload,signal);
   const reader=r.body.getReader(),decoder=new TextDecoder();
   let text='',prompt=false;
   try{
    for(;;){
     const {value,done}=await reader.read();
     if(signal.aborted||code!==pairing())throw Error('disconnected');
     if(done)break;
     text+=decoder.decode(value,{stream:true});
     if(text.length>1150000)throw Error('invalid');
     while(text.includes('\n')){
      const i=text.indexOf('\n'),packet=JSON.parse(text.slice(0,i));
      text=text.slice(i+1);
      if(!prompt){
       if(!packet.ticket||!packet.turn?.line)throw Error('invalid');
       prompt=true;show(packet);
      }else return base64Voice(packet.wav);
     }
    }
    if(!prompt)throw Error('invalid');
    return null;
   }finally{reader.cancel().catch(()=>{})}
  }
 };
}
