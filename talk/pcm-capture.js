// Called directly from the microphone button before async permission/session
// setup. The caller closes this context if setup fails before capturePCM().
export function primeAudio(){
 const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
 const context=new Context();
 if(!context.audioWorklet){
  context.close().catch(()=>{});
  throw Error('AudioWorklet unavailable');
 }
 if(context.state!=='running')context.resume().catch(()=>{});
 return context;
}

// The caller owns the supplied stream and stops its tracks. This function
// owns the audio graph. stop() drains it; abort drops all queued samples.
export async function capturePCM(stream,onChunk,signal,onFailure,context=primeAudio()){
 const aborted=()=>new DOMException('Capture canceled','AbortError');
 let source,node,finished=false,stopping,timer,resolveStop,rejectStop;
 function close(error){
  if(finished)return;
  finished=true;
  clearTimeout(timer);
  signal.removeEventListener('abort',cancel);
  if(node){
   node.port.onmessage=node.onprocessorerror=null;
   node.port.close();
   node.disconnect();
  }
  source?.disconnect();
  context.close().catch(()=>{});
  if(error)rejectStop?.(error);
  else resolveStop?.();
 }
 function cancel(){close(aborted())}
 function fail(){
  if(finished)return;
  const error=Error('Microphone audio unavailable');
  close(error);
  if(!stopping)onFailure?.(error);
 }
 try{
  signal.addEventListener('abort',cancel,{once:true});
  if(signal.aborted)throw aborted();
  await context.audioWorklet.addModule(new URL('./pcm-worker.js?v=75',import.meta.url).href);
  if(finished)throw aborted();
  if(context.state!=='running')await context.resume();
  if(finished)throw aborted();
  source=context.createMediaStreamSource(stream);
  node=new AudioWorkletNode(context,'harbor-pcm',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
  node.onprocessorerror=fail;
  node.port.onmessage=({data})=>{
   if(finished||signal.aborted)return;
   if(data==='stopped'){close();return}
   try{onChunk(data)}catch{fail()}
  };
  source.connect(node);
  node.connect(context.destination);
 }catch(error){
  close(error);
  throw error;
 }
 function stop(){
  if(stopping)return stopping;
  if(finished)return Promise.resolve();
  stopping=new Promise((resolve,reject)=>{resolveStop=resolve;rejectStop=reject});
  timer=setTimeout(fail,1200);
  try{node.port.postMessage('stop')}catch{fail()}
  return stopping;
 }
 return {stop};
}
