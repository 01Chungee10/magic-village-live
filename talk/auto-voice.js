import {pairing} from './next.js?v=74';
import {authorize} from './cloud-voice.js?v=77';
import {primeAudio,capturePCM} from './pcm-capture.js?v=75';
import {endpoint} from './endpoint.mjs?v=77';
import {openVoice} from './voice-stream.mjs?v=77';
import {openDevice} from './device-stream.mjs?v=77';

const dispose=stream=>stream?.getTracks().forEach(t=>t.stop());
const unavailable='음성 연결이 끊겼어. 다시 시작하거나 글로 이야기해 줘.';
const idle='잠시 조용해서 마이크를 껐어. 준비되면 다시 시작해 줘.';

// One explicit gesture owns the microphone, one recognition session, and a
// succession of alternating turns. Never submit a partial or capture the guide.
export function conversationMic({onState,onPartial,onText,onReady,onError,short=false}){
 let job=null;
 function enable(j,value){
  j.stream?.getTracks().forEach(track=>{track.enabled=value});
 }
 function active(j){
  if(job!==j||!j)return false;
  if(document.hidden||pairing()!==j.code){close(j);return false}
  return true;
 }
 function close(j,reason){
  if(!j||j!==job)return;
  job=null;
  clearTimeout(j.limit);clearTimeout(j.timer);
  enable(j,false);
  j.abort.abort();
  dispose(j.stream);
  if(j.context?.state!=='closed')j.context?.close().catch(()=>{});
  j.recognizer?.close();j.lead=[];
  onPartial('');onState('off');
  if(reason)onError(reason);
 }
 const stop=()=>close(job);
 function state(j,next){j.phase=next;onState(next)}
 function timeout(j,ms,fn){
  clearTimeout(j.timer);
  j.timer=setTimeout(()=>{if(active(j))fn()},ms);
 }
 function listen(j){
  if(!active(j))return;
  j.detector=endpoint({pauseMs:short?1450:1150});
  j.lead=[];j.heard=false;j.ms=0;
  state(j,'listening');enable(j,true);
  timeout(j,20000,()=>close(j,idle));
 }
 // A playback end event is required before every new listening window.
 function afterVoice(){
  const j=job;
  if(!active(j)||j.phase!=='speaking')return;
  timeout(j,360,()=>listen(j));
 }
 function speaking(){
  const j=job;
  if(!active(j)||j.phase!=='waiting')return;
  state(j,'speaking');
  timeout(j,38000,()=>close(j,unavailable));
 }
 async function commit(j){
  if(!active(j)||j.phase!=='listening'||!j.heard)return;
  enable(j,false);state(j,'transcribing');
  timeout(j,j.cloud?12000:29000,()=>close(j,unavailable));
  try{
   const text=await j.recognizer.commit();
   if(!active(j))return;
   j.retries=0;
   onPartial('');state(j,'waiting');
   timeout(j,40000,()=>close(j,unavailable));
   onText(text);
  }catch(e){
   if(!active(j))return;
   if(e.message==='no-speech'&&j.retries++<1){listen(j);return}
   close(j,e.message==='no-speech'?'잘 들리지 않아서 잠시 멈췄어.':unavailable);
  }
 }
 function packet(j,chunk){
  if(j.phase!=='listening'||!active(j))return;
  const phase=j.detector.push(chunk);
  if(!j.heard){
   // Only a short pre-roll is held locally. Waiting-room silence is not
   // streamed, and a stray click cannot by itself submit an answer.
   j.lead.push(chunk);
   if(j.lead.length>5)j.lead.shift();
   if(phase==='quiet')return;
   clearTimeout(j.timer);j.heard=true;
   timeout(j,11500,()=>commit(j));
   for(const part of j.lead){
    if(!j.recognizer.push(part))return close(j,unavailable);
    j.ms+=part.length/48;
   }
   j.lead=[];
  }else{
   if(!j.recognizer.push(chunk))return close(j,unavailable);
   j.ms+=chunk.length/48;
  }
  if(phase==='end'||j.ms>=11500)commit(j);
 }
 async function start(mode){
  if(job||document.hidden||!['cloud','device'].includes(mode))return;
  const code=pairing(),cloud=mode==='cloud';
  if(cloud&&!code)return onError('가족 연결을 확인해 줘.');
  const j=job={code,cloud,abort:new AbortController(),retries:0,lead:[]};
  const {signal}=j.abort;
  const failure=()=>close(j,unavailable);
  window.addEventListener('pagehide',stop,{signal});
  window.addEventListener('offline',stop,{signal});
  window.addEventListener('magic-family-unlinked',stop,{signal});
  window.addEventListener('magic-family-linked',stop,{signal});
  window.addEventListener('storage',()=>active(j),{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},{signal});
  j.limit=setTimeout(()=>close(j,'5분이 지나 마이크를 껐어. 이어서 대화하려면 다시 시작해 줘.'),300000);
  state(j,'starting');timeout(j,cloud?30000:95000,failure);
  try{
   j.context=primeAudio();
   if(!cloud)j.recognizer=await openDevice({signal});
   if(!active(j))return;
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1},video:false});
   if(!active(j))return dispose(stream);
   j.stream=stream;enable(j,false);
   stream.getTracks().forEach(t=>t.addEventListener?.('ended',failure,{once:true,signal}));
   if(cloud)j.recognizer=await openVoice({signal,authorize:s=>authorize(code,s),onFailure:failure,
    onPartial:text=>{if(active(j))onPartial(text)}});
   if(!active(j))return;
   await capturePCM(stream,chunk=>packet(j,chunk),signal,failure,j.context);
   if(!active(j))return;
   state(j,'waiting');timeout(j,40000,failure);onReady();
  }catch(e){
   close(j,e.name==='NotAllowedError'?'마이크를 허용한 뒤 다시 시작해 줘.':
    e.message==='403'?'가족 연결과 오늘의 사용 한도를 확인해 줘.':
    e.message==='412'?'보호자가 클라우드 설정을 확인해야 해.':
    cloud?unavailable:'기기에서 영어 인식을 준비할 수 없어. 글로 이야기해 줘.');
  }
 }
 return {start,stop,speaking,afterVoice,active:()=>active(job)};
}
