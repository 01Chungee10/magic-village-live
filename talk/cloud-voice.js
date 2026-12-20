// Single, user-initiated microphone turn. The relay has no media endpoint.
// A new session per turn prevents a sibling's audio from becoming context.
import {CLOUD_CONFIG} from '../platform/cloud-config.js';
import {pairing} from './next.js?v=74';
import {primeAudio,capturePCM} from './pcm-capture.js?v=75';

const endpoint=CLOUD_CONFIG.url+'/functions/v1/talk-listen';
const url='wss://api.openai.com/v1/realtime?intent=transcription';
const model='gpt-live-transcribe';
const net={cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'};
const apikey=CLOUD_CONFIG.publishableKey;
const release=stream=>stream?.getTracks().forEach(t=>t.stop());
const retry='소리가 잘 안 들렸어. 말하기를 눌러 한 번 더 말해 봐.';
const unavailable='지금은 OpenAI 받아쓰기에 연결할 수 없어. 다시 시도하거나 글이나 보기로 답해 줘.';
const denied='마이크 사용을 허용하거나 글이나 보기로 답해 줘.';
export async function voiceStatus(){
 if(!pairing())return 'local';
 if(!globalThis.WebSocket||!globalThis.AudioWorkletNode||!navigator.mediaDevices?.getUserMedia)return 'unsupported';
 try{
  const res=await fetch(endpoint,{...net,headers:{apikey},signal:AbortSignal.timeout(5500)});
  if(!res.ok)return 'offline';
  return (await res.json()).ready===true&&pairing()?'cloud':'pending';
 }catch{return 'offline'}
}
export async function authorize(code,signal){
 const res=await fetch(endpoint,{...net,method:'POST',signal,
  headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({code})});
 if(!res.ok)throw Error(String(res.status));
 const {value,expires_at}=await res.json();
 if(typeof value!=='string'||!/^ek_[A-Za-z0-9_-]{10,1024}$/.test(value)||
    !Number.isInteger(expires_at)||Date.now()>=expires_at*1000)throw Error('unavailable');
 return value;
}
export function cloudSpeech({onState,onText,onPartial,onError}){
 let job;
 function done(j,error){
  if(!j||job!==j)return;
  job=null;clearTimeout(j.timer);
  document.removeEventListener('visibilitychange',hide);
  window.removeEventListener('pagehide',cancel);
  window.removeEventListener('offline',cancel);
  window.removeEventListener('storage',check);
  window.removeEventListener('magic-family-unlinked',cancel);
  j.abort.abort();
  release(j.stream);
  if(j.context?.state!=='closed')j.context?.close().catch(()=>{});
  if(j.socket){
   j.socket.onmessage=j.socket.onerror=j.socket.onclose=null;
   try{j.socket.close()}catch{}
  }
  onPartial('');
  onState('idle');
  if(error)onError(error);
 }
 function check(){if(job&&job.code!==pairing())cancel()}
 function hide(){if(document.hidden)cancel()}
 function cancel(){done(job)}
 function valid(j){
  if(j!==job)return false;
  if(document.hidden||j.code!==pairing()){done(j);return false}
  return true;
 }
 function timeout(j,ms,callback){
  clearTimeout(j.timer);j.timer=setTimeout(()=>{if(job===j)callback()},ms);
 }
 function send(j,packet){
  if(j.socket.readyState!==1||j.socket.bufferedAmount>240000)throw Error('socket');
  j.socket.send(JSON.stringify(packet));
 }
 async function stop(){
  const j=job;
  if(!j||j.committed||j.stopping)return;
  if(!j.capture)return cancel();
  j.stopping=true;
  onState('processing');
  timeout(j,9000,()=>done(j,retry));
  try{
   const drain=j.capture.stop();
   release(j.stream);j.stream=null;
   await drain;
   if(!valid(j))return;
   if(j.bytes<4800)return done(j,retry);
   j.committed=true;
   send(j,{type:'input_audio_buffer.commit'});
  }catch{done(j,unavailable)}
 }
 async function incoming(j,message){
  if(!valid(j))return;
  try{
   const event=JSON.parse(message.data);
   switch(event.type){
    case 'session.created': {
     const input=event.session?.audio?.input;
     if(j.opened||event.session?.type!=='transcription'||input?.transcription?.model!==model||
       input.turn_detection!=null||input.format?.type!=='audio/pcm'||input.format.rate!==24000)return done(j,unavailable);
     j.opened=true;
     for(const track of j.stream.getTracks())track.enabled=true;
     j.capture=await capturePCM(j.stream,chunk=>{
      if(!valid(j)||j.committed)return;
      j.bytes+=chunk.length;
      if(j.bytes>500000)return done(j,retry);
      send(j,{type:'input_audio_buffer.append',audio:btoa(String.fromCharCode(...chunk))});
     },j.abort.signal,()=>done(j,unavailable),j.context);
     if(!valid(j))return;
     onState('listening');timeout(j,10000,stop);
     break;
    }
    case 'input_audio_buffer.committed':
     if(j.committed)j.item=event.item_id;
     break;
    case 'conversation.item.input_audio_transcription.delta':
     if(typeof event.delta==='string'&&j.opened){
      j.partial=(j.partial+event.delta).slice(0,160);
      onPartial(j.partial);
     }
     break;
    case 'conversation.item.input_audio_transcription.completed': {
     if(!j.committed||!j.item||event.item_id!==j.item||typeof event.transcript!=='string')return done(j,retry);
     const text=event.transcript.trim();
     if(!text||text.length>160||!/[a-z가-힣]/i.test(text))return done(j,retry);
     done(j);onText(text);break;
    }
    case 'conversation.item.input_audio_transcription.failed':done(j,retry);break;
    case 'error':done(j,unavailable);break;
   }
  }catch{done(j,unavailable)}
 }
 async function start(){
  cancel();
  const code=pairing();
  if(!code||document.hidden)return onError(unavailable);
  const j=job={code,abort:new AbortController(),bytes:0,partial:''};
  document.addEventListener('visibilitychange',hide);
  window.addEventListener('pagehide',cancel);
  window.addEventListener('offline',cancel);
  window.addEventListener('storage',check);
  window.addEventListener('magic-family-unlinked',cancel);
  onState('starting');timeout(j,18000,()=>done(j,unavailable));
  try{
   j.context=primeAudio();
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1},video:false});
   if(!valid(j))return release(stream);
   j.stream=stream;
   for(const track of stream.getTracks())track.enabled=false;
   const credential=await authorize(code,j.abort.signal);
   if(!valid(j))return;
   const ws=j.socket=new WebSocket(url,['realtime','openai-insecure-api-key.'+credential]);
   ws.onerror=ws.onclose=()=>done(j,unavailable);
   ws.onmessage=message=>incoming(j,message);
  }catch(e){
   done(j,e.name==='NotAllowedError'?denied:e.message==='403'?'가족 연결이나 오늘의 사용 한도를 보호자와 확인해 줘.':unavailable);
  }
 }
 return {start,stop,cancel,clear:cancel,hasClip:()=>false,getClip:()=>null};
}
