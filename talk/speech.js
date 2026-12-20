// Microphone data stays in this tab. Never enable a remote recognition service.
const lang='en-US';
const retry='잘 들리지 않았어요. 다시 말하거나 글로 답해 주세요.';
const denied='마이크 사용을 허용하거나 글로 답해 주세요.';
const unavailable='마이크를 쓸 수 없어요. 글이나 보기로 답해 주세요.';
const release=stream=>stream?.getTracks().forEach(track=>track.stop());

async function localRecognizer(){
  const Recognizer=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
  if(typeof Recognizer?.available!=='function')return null;
  try{
    const engine=new Recognizer();
    if(!('processLocally' in engine))return null;
    if(await Recognizer.available({langs:[lang],processLocally:true})!=='available')return null;
    engine.lang=lang;
    engine.continuous=false;
    engine.interimResults=false;
    engine.maxAlternatives=1;
    engine.processLocally=true;
    return engine.processLocally===true?engine:null;
  }catch{return null}
}

export function createSpeech({onState=()=>{},onText=()=>{},onError=()=>{},recordOnly=false}={}){
  // Each asynchronous callback belongs to one capture or playback only.
  let current=null,clip=null;
  function finish(job,error){
    if(!job||job!==current)return;
    current=null;
    clearTimeout(job.timer);
    globalThis.document?.removeEventListener('visibilitychange',hide);
    try{job.engine?.abort()}catch{}
    try{if(job.recorder?.state==='recording')job.recorder.stop()}catch{}
    release(job.stream);
    if(job.player)job.player.pause();
    if(job.url)URL.revokeObjectURL(job.url);
    onState('idle');
    if(error)onError(error);
  }
  function cancel(){finish(current)}
  function clear(){clip=null;cancel()}
  function hide(){if(document.hidden)cancel()}
  function begin(state){
    const job=current={};
    globalThis.document?.addEventListener('visibilitychange',hide);
    job.timer=setTimeout(()=>finish(job,retry),10000);
    onState(state);
    return job;
  }
  function capture(job,state){
    if(job!==current||job.stopping)return;
    clearTimeout(job.timer);
    job.timer=setTimeout(stop,10000);
    onState(state);
  }
  function stop(){
    const job=current;
    if(!job||job.stopping)return;
    if(!job.engine&&!job.recorder)return cancel();
    job.stopping=true;
    clearTimeout(job.timer);
    job.timer=setTimeout(()=>finish(job,retry),2500);
    onState('processing');
    try{
      if(job.engine)job.engine.stop();
      else {
        job.recorder.stop();
        release(job.stream);
        job.stream=null;
      }
    }catch{finish(job,retry)}
  }
  async function start(){
    clear();
    const job=begin('starting');
    try{
      const engine=recordOnly?null:await localRecognizer();
      if(job!==current)return;
      if(engine){
        job.engine=engine;
        engine.onstart=()=>capture(job,'listening');
        engine.onresult=event=>{
          if(job!==current)return;
          const result=event.results[event.resultIndex||0];
          if(!result?.isFinal)return;
          const text=result[0]?.transcript?.trim();
          finish(job,text?null:retry);
          if(text)onText(text);
        };
        engine.onerror=e=>finish(job,['not-allowed','service-not-allowed'].includes(e.error)?denied:retry);
        engine.onend=()=>finish(job,retry);
        engine.start();
        return;
      }
      // WebKit cannot always decode its own fragmented MP4 with decodeAudioData.
      if(!globalThis.MediaRecorder||!navigator.mediaDevices?.getUserMedia)return finish(job,unavailable);
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(job!==current)return release(stream);
      job.stream=stream;
      const mimeType='audio/webm;codecs=opus';
      const recorder=job.recorder=new MediaRecorder(stream,MediaRecorder.isTypeSupported?.(mimeType)?{mimeType}:{});
      const parts=[];
      recorder.ondataavailable=e=>{if(job===current&&e.data.size)parts.push(e.data)};
      recorder.onerror=()=>finish(job,retry);
      recorder.onstop=()=>{
        if(job!==current)return;
        if(!parts.length)return finish(job,retry);
        clip=new Blob(parts,{type:parts[0].type||recorder.mimeType});
        finish(job);
      };
      recorder.start();
      capture(job,'recording');
    }catch(e){finish(job,e.name==='NotAllowedError'?denied:unavailable)}
  }
  async function play(){
    if(!clip)return;
    cancel();
    const job=begin('playing');
    const failed=()=>finish(job,'녹음을 들을 수 없어요. 다시 녹음해 주세요.');
    clearTimeout(job.timer);
    job.timer=setTimeout(failed,15000);
    try{
      job.url=URL.createObjectURL(clip);
      const player=job.player=new Audio(job.url);
      player.onended=()=>finish(job);
      player.onerror=failed;
      await player.play();
    }catch{failed()}
  }
  return {start,stop,cancel,play,clear,hasClip:()=>!!clip,getClip:()=>clip};
}
