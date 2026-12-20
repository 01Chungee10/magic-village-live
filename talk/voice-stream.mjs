// One short-lived credential opens a direct transcription socket. Only one
// utterance can be pending. The caller owns the microphone and the quiet gaps.
const url='wss://api.openai.com/v1/realtime?intent=transcription';
const bytesPerSecond=24000*2;
const unavailable=()=>Error('voice-unavailable');
const aborted=()=>new DOMException('Stopped','AbortError');
const noSpeech=()=>Error('no-speech');

function validSession(session){
 const input=session?.audio?.input;
 return session?.type==='transcription'&&input?.transcription?.model==='gpt-live-transcribe'&&
  input.turn_detection==null&&input.format?.type==='audio/pcm'&&input.format.rate===24000;
}
function encode(bytes){
 let data='';
 for(let i=0;i<bytes.length;i+=16384)data+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return btoa(data);
}

export async function openVoice({signal,authorize,onPartial=()=>{},onFailure=()=>{}}){
 if(signal.aborted)throw aborted();
 return new Promise((resolve,reject)=>{
  const auth=new AbortController(),finished=new Set();
  let socket,ready=false,closed=false,pending=null,bytes=0,partial='';
  let timer=setTimeout(fail,18000);
  signal.addEventListener('abort',close,{once:true});

  function reset(){
   bytes=0;pending=null;clearTimeout(timer);
   if(partial){partial='';onPartial('')}
  }
  function shutdown(error,unexpected){
   if(closed)return;
   closed=true;
   signal.removeEventListener('abort',close);
   auth.abort();
   if(socket){
    socket.onmessage=socket.onerror=socket.onclose=null;
    try{socket.close()}catch{}
   }
   if(!ready)reject(error);
   pending?.reject(error);
   finished.clear();
   reset();
   if(ready&&unexpected)onFailure(error);
  }
  function close(){shutdown(aborted(),false)}
  function fail(){shutdown(unavailable(),true)}
  function send(packet){
   if(socket.readyState!==1||socket.bufferedAmount>240000)throw unavailable();
   socket.send(JSON.stringify(packet));
  }
  function push(chunk){
   if(closed||pending||!chunk?.length)return false;
   if(!(chunk instanceof Uint8Array)||chunk.length%2||bytes+chunk.length>bytesPerSecond*15){
    fail();return false;
   }
   try{
    bytes+=chunk.length;
    send({type:'input_audio_buffer.append',audio:encode(chunk)});
    return true;
   }catch{fail();return false}
  }
  async function commit(){
   if(closed)throw aborted();
   if(pending)throw Error('voice-busy');
   if(bytes<bytesPerSecond/10){
    try{if(bytes)send({type:'input_audio_buffer.clear'})}catch{fail();throw unavailable()}
    reset();throw noSpeech();
   }
   return new Promise((resolve,reject)=>{
    pending={resolve,reject,id:null,early:new Map()};
    timer=setTimeout(fail,10000);
    try{send({type:'input_audio_buffer.commit'})}catch{fail()}
   });
  }
  function complete(id,text){
   const turn=pending;
   finished.add(id);
   reset();
   if(closed)turn.reject(aborted());
   else if(!text||text.length>160||!/[a-z가-힣]/i.test(text))turn.reject(noSpeech());
   else turn.resolve(text);
  }
  function incoming({data}){
   if(closed)return;
   try{
    if(typeof data!=='string'||data.length>65536)return fail();
    const event=JSON.parse(data);
    if(event.type==='error')return fail();
    if(event.type==='session.created'){
     if(ready||!validSession(event.session))return fail();
     clearTimeout(timer);ready=true;
     resolve({push,commit,close});return;
    }
    if(event.type==='session.updated'&&!validSession(event.session))return fail();
    if(!ready||!bytes)return;
    const id=event.item_id;
    if(finished.has(id))return;
    if(event.type==='conversation.item.input_audio_transcription.delta'){
     if(typeof event.delta!=='string'||pending?.id&&id&&pending.id!==id)return;
     partial=(partial+event.delta).slice(0,160);
     onPartial(partial);return;
    }
    if(!pending||typeof id!=='string'||!id||id.length>256)return;
    if(event.type==='input_audio_buffer.committed'){
     if(pending.id&&pending.id!==id)return fail();
     pending.id=id;
     if(pending.early.has(id))complete(id,pending.early.get(id));
     return;
    }
    if(pending.id&&pending.id!==id)return;
    if(event.type==='conversation.item.input_audio_transcription.failed')return fail();
    if(event.type!=='conversation.item.input_audio_transcription.completed')return;
    if(typeof event.transcript!=='string')return fail();
    const text=event.transcript.trim();
    // A reordered completion is never forwarded until the commit ACK binds
    // its item ID to this utterance. Ignore duplicate or unrelated finals.
    if(pending.id)complete(id,text);
    else if(!pending.early.has(id)&&pending.early.size<2)pending.early.set(id,text);
   }catch{fail()}
  }
  async function connect(){
   try{
    const token=await authorize(auth.signal);
    if(closed)return;
    if(typeof token!=='string'||!/^ek_[A-Za-z0-9_-]{10,1024}$/.test(token))return fail();
    socket=new WebSocket(url,['realtime','openai-insecure-api-key.'+token]);
    socket.onerror=socket.onclose=fail;
    socket.onmessage=incoming;
   }catch(e){
    if(!closed)shutdown(['403','412'].includes(e.message)?Error(e.message):unavailable(),true);
   }
  }
  connect();
 });
}
