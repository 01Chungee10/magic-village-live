// Synthetic events only. No authorization, browser media or network access.
import test from 'node:test';
import assert from 'node:assert/strict';
import {openVoice} from '../talk/voice-stream.mjs';

const value='ek_test_only_012345';
const pcm=new Uint8Array(4800).fill(8);
const created=()=>({type:'session.created',session:{type:'transcription',audio:{input:{
 format:{type:'audio/pcm',rate:24000},turn_detection:null,transcription:{model:'gpt-live-transcribe'}
}}}});
const ack=item_id=>({type:'input_audio_buffer.committed',item_id});
const final=(item_id,transcript)=>({type:'conversation.item.input_audio_transcription.completed',item_id,transcript});
const delta=(item_id,delta)=>({type:'conversation.item.input_audio_transcription.delta',item_id,delta});

function fixture(t,authorize=async()=>value){
 const abort=new AbortController(),errors=[],partial=[],sockets=[],sent=[],tokens=[];
 const original=Object.getOwnPropertyDescriptor(globalThis,'WebSocket');
 globalThis.WebSocket=class{
  readyState=1;bufferedAmount=0;
  constructor(url,protocols){sockets.push(this);this.url=url;this.protocols=protocols}
  send(data){sent.push(JSON.parse(data))}
  emit(event){this.onmessage?.({data:JSON.stringify(event)})}
  close(){this.readyState=3}
 };
 t.after(()=>{
  abort.abort();
  if(original)Object.defineProperty(globalThis,'WebSocket',original);
  else delete globalThis.WebSocket;
 });
 const opening=openVoice({signal:abort.signal,authorize:signal=>{tokens.push(signal);return authorize(signal)},
  onFailure:e=>errors.push(e),onPartial:s=>partial.push(s)});
 const ready=async()=>{
  await Promise.resolve();
  const ws=sockets[0];ws.emit(created());
  return {ws,api:await opening};
 };
 return {abort,errors,partial,sockets,sent,tokens,opening,ready};
}
test('one approved socket transcribes sequential Korean and English turns without cross-turn events',async t=>{
 const {ready,errors,tokens,sent,sockets,partial}=fixture(t);
 const {ws,api}=await ready();
 assert.equal(ws.url,'wss://api.openai.com/v1/realtime?intent=transcription');
 assert.deepEqual(ws.protocols,['realtime','openai-insecure-api-key.'+value]);
 assert(api.push(pcm));
 ws.emit(delta('a','나는'));
 const one=api.commit();
 assert.equal(api.push(pcm),false);
 await assert.rejects(api.commit(),/voice-busy/);
 ws.emit(ack('a'));
 ws.emit(final('stale','Wrong session'));
 ws.emit(final('a','  나는 달팽이가 좋아  '));
 assert.equal(await one,'나는 달팽이가 좋아');
 assert(api.push(pcm));
 ws.emit(delta('a','Old delta'));
 ws.emit(delta('b','Can we'));
 const two=api.commit();
 ws.emit(ack('a'));ws.emit(final('a','Old utterance'));
 ws.emit(ack('b'));ws.emit(final('a','Old utterance'));
 ws.emit(final('b','Can we ride a train?'));
 ws.emit(final('b','Duplicate'));
 assert.equal(await two,'Can we ride a train?');
 assert.deepEqual(partial,['나는','','Can we','']);
 assert.equal(tokens.length,1);assert.equal(sockets.length,1);
 assert.deepEqual(sent.map(e=>e.type),Array(2).fill(['input_audio_buffer.append','input_audio_buffer.commit']).flat());
 assert.deepEqual(Buffer.from(sent[0].audio,'base64'),Buffer.from(pcm));
 assert.ok(!JSON.stringify(sent).includes(value));
 api.close();api.close();
 assert.equal(ws.readyState,3);assert.deepEqual(errors,[]);
});
test('a reordered final cannot resolve until the matching commit is acknowledged',async t=>{
 const {api,ws}=await fixture(t).ready();
 api.push(pcm);
 const result=api.commit();let delivered=false;
 result.then(()=>{delivered=true});
 ws.emit(final('other','Other'));ws.emit(final('a','A blue kite!'));
 ws.emit(final('a','Duplicate'));
 await Promise.resolve();await Promise.resolve();assert.equal(delivered,false);
 ws.emit(ack('a'));
 assert.equal(await result,'A blue kite!');
});
test('no speech fails promptly without inventing an answer or combining utterances',async t=>{
 const {ready,sent}=fixture(t);
 const {api,ws}=await ready();
 await assert.rejects(api.commit(),/no-speech/);assert.equal(sent.length,0);
 api.push(pcm.slice(0,1000));
 await assert.rejects(api.commit(),/no-speech/);
 assert.equal(sent.at(-1).type,'input_audio_buffer.clear');
 for(const text of ['','   ','!?','a'.repeat(161)]){
  api.push(pcm);const result=api.commit();
  ws.emit(ack(text+'id'));ws.emit(final(text+'id',text));
  await assert.rejects(result,/no-speech/);
 }
 api.push(pcm);const result=api.commit();ws.emit(ack('ok'));ws.emit(final('ok','Yes!'));
 assert.equal(await result,'Yes!');
});
test('abort during authorization ignores the credential even if it arrives later',async t=>{
 let release;
 const {opening,abort,sockets,tokens,errors}=fixture(t,()=>new Promise(resolve=>{release=resolve}));
 abort.abort();release(value);
 await assert.rejects(opening,{name:'AbortError'});
 assert.equal(tokens[0].aborted,true);assert.equal(sockets.length,0);assert.deepEqual(errors,[]);
});
for(const action of ['abort','close','disconnect','error','timeout']){
 test('pending turn is cleared on '+action,async t=>{
  if(action==='timeout')t.mock.timers.enable({apis:['setTimeout']});
  const {ready,abort,errors,partial}=fixture(t);
  const {api,ws}=await ready();
  const stale=ws.onmessage,disconnect=ws.onclose;
  api.push(pcm);ws.emit(delta('a','Hello'));
  const result=api.commit();ws.emit(ack('a'));
  if(action==='abort')abort.abort();
  if(action==='close')api.close();
  if(action==='disconnect')ws.onclose();
  if(action==='error')ws.emit({type:'error',error:{message:'private details'}});
  if(action==='timeout')t.mock.timers.tick(10001);
  disconnect();
  stale({data:JSON.stringify(final('a','Late'))});
  const expected=['abort','close'].includes(action);
  await assert.rejects(result,expected?{name:'AbortError'}:/^Error: voice-unavailable$/);
  assert.equal(errors.length,expected?0:1);
  assert.deepEqual(partial,['Hello','']);
  assert.equal(api.push(pcm),false);assert.equal(ws.readyState,3);
 });
}
for(const change of [
 s=>s.type='realtime',s=>s.audio.input.transcription.model='other',
 s=>s.audio.input.format.rate=16000,s=>s.audio.input.turn_detection={type:'server_vad'}
]){
 test('reject unapproved session before sending PCM '+change.toString(),async t=>{
  const {sockets,opening,sent}=fixture(t);
  await Promise.resolve();
  const event=created();change(event.session);sockets[0].emit(event);
  await assert.rejects(opening,/voice-unavailable/);
  assert.equal(sockets[0].readyState,3);assert.equal(sent.length,0);
 });
}
test('only an ephemeral credential enters the protocol list',async t=>{
 const {opening,sockets}=fixture(t,async()=>'long-lived-key');
 await assert.rejects(opening,/voice-unavailable/);
 assert.equal(sockets.length,0);
});
test('close on sustained network backpressure',async t=>{
 const {ready,sent,errors}=fixture(t);
 const {api,ws}=await ready();
 ws.bufferedAmount=250000;
 assert.equal(api.push(pcm),false);assert.equal(sent.length,0);
 assert.equal(ws.readyState,3);assert.equal(errors.length,1);
});
test('limit each utterance to fifteen seconds of PCM',async t=>{
 const {ready,sent,errors}=fixture(t);
 const {api,ws}=await ready();
 for(let i=0;i<150;i++)assert.equal(api.push(pcm),true);
 assert.equal(api.push(pcm),false);assert.equal(sent.length,150);
 assert.equal(ws.readyState,3);assert.equal(errors.length,1);
});
