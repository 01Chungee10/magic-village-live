// Same-origin, opt-in Whisper tiny.en. A disposable module worker owns WASM,
// so release() also frees the model on iOS and can interrupt a slow decode.
if(typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope){
 let model;
 self.onmessage=async ({data})=>{
  try{
   if(data==='load'){
    const {configureWasm,initWhisper}=await import('../vendor/whisper-tiny/index.js');
    configureWasm({worker:false,threads:false});
    model=await initWhisper({
     filePath:new URL('../vendor/whisper-tiny/tiny.en.bin',import.meta.url).href,
     maxModelBytes:32166155,modelCacheName:'magic-whisper-tiny-en-v1',useGpu:false
    });
    self.postMessage(true);
    return;
   }
   const {result,segments}=await model.transcribeData(data,{
    language:'en',audioCtx:Math.max(512,Math.ceil((data.length/16000+2)*50/64)*64),maxThreads:1,temperature:0,temperatureInc:0,
    maxContext:0,singleSegment:true,maxTokens:24
   }).promise;
   // Never submit an ASR guess. The learner confirms the editable draft.
   const uncertain=segments.every(s=>s.noSpeechProb>.75||s.avgLogprob < -1.5);
   const text=result.replace(/\[[^\]]*\]|\([^)]*\)/g,'').trim();
   // Short pauses sometimes make tiny.en repeat the final utterance.
   const parts=text.match(/[^.!?]+[.!?]*/g)||[],seen=new Set(),words=[];
   for(const part of parts){
    const key=part.replace(/[^a-z0-9]/gi,'').toLowerCase();
    if(!key||seen.has(key))break;
    seen.add(key);words.push(part.trim());
   }
   self.postMessage(uncertain?'':words.join(' '));
  }catch{self.postMessage(null)}
 };
}

let worker,ready,pending;
export function release(){
 worker?.terminate();
 worker=ready=null;
 pending?.(null);
}
function request(data,ms){
 if(pending)throw Error('음성 인식 중이에요.');
 return new Promise((resolve,reject)=>{
  const failed=()=>{if(pending===finish)release()};
  const timer=setTimeout(failed,ms);
  function finish(value){
   clearTimeout(timer);
   pending=null;
   if(value===null)reject(Error('음성 인식을 시작할 수 없어요. 글이나 보기로 답해 주세요.'));
   else resolve(value);
  }
  pending=finish;
  worker.onmessage=e=>{if(pending===finish)e.data===null?failed():finish(e.data)};
  worker.onerror=worker.onmessageerror=failed;
  try{worker.postMessage(data,data.buffer?[data.buffer]:[])}catch{failed()}
 });
}
export async function prepare(){
 if(!ready){
  worker=new Worker(import.meta.url,{type:'module',name:'magic-whisper'});
  ready=request('load',90000);
 }
 await ready;
}
export async function transcribe(blob){
 const job=ready;
 if(!job)throw Error('먼저 음성 인식을 켜 주세요.');
 await job;
 const ctx=new OfflineAudioContext(1,1,16000);
 const buffer=await ctx.decodeAudioData(await blob.arrayBuffer());
 if(job!==ready||buffer.duration>13||buffer.duration<.18)return '';
 const samples=buffer.getChannelData(0).slice();
 if(!samples.some(v=>Math.abs(v)>.005))return '';
 return request(samples,25000);
}
