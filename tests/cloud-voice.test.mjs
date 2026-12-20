import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cloudSpeech,voiceStatus} from '../talk/cloud-voice.js';
const code='synthetic-pairing-code-0000',value='ek_mock_0123456789';
function setup(t){
 const events=[],results=[],errors=[],transient=[],tracks=[],calls=[],sent=[],sockets=[];
 const mock={paired:true,ready:true};
 const capture=async()=>{
  const track={enabled:true,stop(){this.stopped=true}};
  tracks.push(track);
  return {getTracks:()=>[track]};
 };
 const objects={
  window:new EventTarget(),document:new EventTarget(),navigator:{onLine:true,mediaDevices:{getUserMedia:capture}},
  isSecureContext:true,localStorage:{getItem:k=>!mock.paired?null:k.includes('pairing')?code:JSON.stringify({familyId:'dummy'})},
  fetch:async (url,init)=>{
   calls.push({url,init});
   return init.method==='POST'?Response.json({value,expires_at:Math.floor(Date.now()/1000)+15}):Response.json({ready:mock.ready});
  },
  WebSocket:class{
   constructor(url,protocols){
    assert.equal(url,'wss://api.openai.com/v1/realtime?intent=transcription');
    assert.deepEqual(protocols,['realtime','openai-insecure-api-key.'+value]);
    this.readyState=1;this.bufferedAmount=0;sockets.push(this);
   }
   send(raw){sent.push(JSON.parse(raw))}
   close(){this.readyState=3}
   emit(data){return this.onmessage?.({data:JSON.stringify(data)})}
  },
  AudioContext:class{
   state='running';audioWorklet={addModule:async()=>{}};
   createMediaStreamSource(){return {connect(){},disconnect(){}}}
   async close(){this.state='closed'}
  },
  AudioWorkletNode:class{
   connect(){mock.sendPCM=()=>this.port.onmessage?.({data:new Uint8Array(4800)})}
   disconnect(){}
   port={close(){},postMessage:()=>queueMicrotask(()=>this.port.onmessage?.({data:'stopped'}))};
  }
 };
 for(const [k,v] of Object.entries(objects)){
  const old=Object.getOwnPropertyDescriptor(globalThis,k);
  Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
  t.after(()=>old?Object.defineProperty(globalThis,k,old):delete globalThis[k]);
 }
 const api=cloudSpeech({onState:s=>events.push(s),onText:s=>results.push(s),onError:e=>errors.push(e),onPartial:s=>transient.push(s)});
 const begin=async()=>{
  await api.start();
  const ws=sockets.at(-1);
  await ws.emit({type:'session.created',session:{type:'transcription',audio:{input:{
   format:{type:'audio/pcm',rate:24000},turn_detection:null,transcription:{model:'gpt-live-transcribe'}
  }}}});
  return ws;
 };
 t.after(api.cancel);
 return {api,begin,mock,events,results,errors,transient,tracks,sockets,calls,sent};
}
test('only an eligible paired page offers cloud voice; status never sends the code',async t=>{
 const {calls,mock}=setup(t);
 mock.paired=false;assert.equal(await voiceStatus(),'local');assert.equal(calls.length,0);
 mock.paired=true;mock.ready=false;assert.equal(await voiceStatus(),'pending');
 mock.ready=true;assert.equal(await voiceStatus(),'cloud');
 assert.equal(calls.length,2);
 assert.equal(JSON.stringify(calls).includes(code),false);
});
test('only mic PCM on the direct socket, only a family code on the relay, one confirmed turn',async t=>{
 const {api,begin,mock,events,results,transient,tracks,calls,sent}=setup(t);
 const ws=await begin();mock.sendPCM();
 await ws.emit({type:'conversation.item.input_audio_transcription.delta',delta:'I like '});
 assert.equal(transient.at(-1),'I like ');assert.deepEqual(results,[]);
 await api.stop();
 assert.equal(tracks[0].stopped,true);
 await ws.emit({type:'input_audio_buffer.committed',item_id:'sample'});
 await ws.emit({type:'conversation.item.input_audio_transcription.completed',item_id:'sample',transcript:'I like apples.'});
 assert.equal(calls.length,1);assert.deepEqual(JSON.parse(calls[0].init.body),{code});
 assert.deepEqual(sent.map(e=>e.type),['input_audio_buffer.append','input_audio_buffer.commit']);
 assert.deepEqual(results,['I like apples.']);assert.equal(transient.at(-1),'');
 assert.deepEqual(events,['starting','listening','processing','idle']);assert.equal(ws.readyState,3);
});
test('cancel, hidden tab, unlink and stale completions never leak a draft or keep the microphone',async t=>{
 const {api,begin,results,tracks}=setup(t);
 for(const event of ['cancel','visibilitychange','magic-family-unlinked','pagehide','offline']){
  const ws=await begin(),old=ws.onmessage;
  if(event==='cancel')api.clear();
  else if(event==='visibilitychange'){document.hidden=true;document.dispatchEvent(new Event(event));document.hidden=false}
  else window.dispatchEvent(new Event(event));
  assert.equal(ws.readyState,3);
  await old({data:JSON.stringify({type:'conversation.item.input_audio_transcription.completed',item_id:'old',transcript:'late'})});
 }
 assert.ok(tracks.every(track=>track.stopped));
 assert.deepEqual(results,[]);
});
test('a changed session or model cannot receive any microphone data',async t=>{
 const {api,sockets,errors,tracks,sent}=setup(t);
 await api.start();
 assert.equal(tracks[0].enabled,false);
 await sockets[0].emit({type:'session.created',session:{type:'realtime'}});
 assert.equal(tracks[0].stopped,true);
 assert.equal(errors.length,1);assert.deepEqual(sent,[]);
});
