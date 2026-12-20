import test from 'node:test';
import assert from 'node:assert/strict';
import {narrate} from '../supabase/functions/talk-story/voice.mjs';

const token='test-only';
const line="Let's find 2 red apples. Can you help?";
const spoken='Let’s find two red apples! Can you help?';
function mock(t){
 const original=globalThis.WebSocket,sockets=[];
 globalThis.WebSocket=class {
  sent=[];closed=0;
  constructor(url,protocols){
   assert.equal(url,'wss://api.openai.com/v1/realtime?model=gpt-realtime-2.1-mini');
   assert.deepEqual(protocols,['realtime','openai-insecure-api-key.'+token]);
   sockets.push(this);
  }
  send(msg){this.sent.push(JSON.parse(msg))}
  close(){this.closed++;this.onclose?.()}
  emit(type,props={}){this.onmessage({data:JSON.stringify({type,...props})})}
  begin(){this.emit('session.created');this.emit('session.updated');this.emit('response.created',{response:{id:'one'}})}
  audio(data='AQI='){this.emit('response.output_audio.delta',{delta:data})}
  transcript(text=spoken){this.emit('response.output_audio_transcript.delta',{delta:text})}
  done(status='completed',text=spoken){this.emit('response.done',{response:{id:'one',status,output:[{content:[{transcript:text}]}]}})}
 };
 t.after(()=>{globalThis.WebSocket=original});
 return sockets;
}
test('exact normalized transcript creates one little-endian mono PCM WAV',async t=>{
 const sockets=mock(t);
 const rendering=narrate(line,token);
 const [ws]=sockets;
 ws.begin();
 assert.deepEqual(ws.sent.map(v=>v.type),['session.update','conversation.item.create','response.create']);
 assert.deepEqual(ws.sent[0].session.audio.output.format,{type:'audio/pcm',rate:24000});
 assert.equal(ws.sent[1].item.content[0].text,line);
 assert.doesNotMatch(JSON.stringify(ws.sent),/test-only/);
 ws.audio();ws.transcript('Let’s find two red ');ws.audio('AwQ=');ws.transcript('apples! Can you help?');
 ws.emit('response.output_audio_transcript.done',{transcript:spoken});
 ws.done();ws.onerror();
 const bytes=await rendering,header=new DataView(bytes.buffer);
 assert.ok(bytes instanceof Uint8Array);
 assert.equal(bytes.length,48);
 const tag=(start,len)=>new TextDecoder().decode(bytes.slice(start,start+len));
 assert.equal(tag(0,4),'RIFF');assert.equal(tag(8,8),'WAVEfmt ');assert.equal(tag(36,4),'data');
 assert.equal(header.getUint32(4,true),40);assert.equal(header.getUint32(40,true),4);
 assert.equal(header.getUint16(20,true),1);assert.equal(header.getUint16(22,true),1);
 assert.equal(header.getUint32(24,true),24000);assert.equal(header.getUint32(28,true),48000);
 assert.equal(header.getUint16(32,true),2);assert.equal(header.getUint16(34,true),16);
 assert.deepEqual([...bytes.slice(44)],[1,2,3,4]);
 assert.equal(ws.closed,1);
});
test('improvised, missing, oversized, truncated or invalid voice output is discarded',async t=>{
 const sockets=mock(t);
 for(const send of [
  w=>{w.audio();w.transcript('Let us buy two blue apples.');w.done()},
  w=>{w.audio();w.transcript();w.done('completed','Something else!')},
  w=>{w.audio();w.transcript();w.done('incomplete')},
  w=>{w.audio();w.done()},w=>{w.transcript();w.done()},
  w=>{w.audio('AQ==');w.transcript();w.done()},
  w=>w.emit('response.output_audio_transcript.done',{transcript:'Unrelated.'}),
  w=>w.audio('A'.repeat(1024004)),w=>w.audio('!not base64!'),
  w=>w.emit('error',{error:{message:token}}),w=>w.onclose(),w=>w.onerror(),
  w=>w.onmessage({data:'no-json'}),w=>w.emit('session.updated'),
  w=>w.emit('response.output_audio.delta',{response_id:'other',delta:'AQI='})
 ]){
  const rendering=narrate(line,token),ws=sockets.at(-1);
  ws.begin();send(ws);
  await assert.rejects(rendering,/^Error: Voice unavailable$/);
  assert.equal(ws.closed,1);
 }
});
test('invalid input never opens a socket and abort discards late audio',async t=>{
 const sockets=mock(t);
 const c=new AbortController();
 for(const input of ['',null,'한글입니다','https://example.org','1','a'.repeat(201),'a '.repeat(31),'one\ntwo']){
  await assert.rejects(narrate(input,token),/^Error: Voice unavailable$/);
 }
 await assert.rejects(narrate(line,''),/^Error: Voice unavailable$/);
 assert.equal(sockets.length,0);
 const rendering=narrate(line,token,c.signal),ws=sockets[0];
 ws.begin();c.abort();ws.audio();ws.transcript();ws.done();
 await assert.rejects(rendering,/^Error: Voice unavailable$/);
 await assert.rejects(narrate(line,token,c.signal),/^Error: Voice unavailable$/);
 assert.equal(sockets.length,1);assert.equal(ws.closed,1);
});
test('unresponsive session times out, and connection errors never leak authentication',async t=>{
 const sockets=mock(t);
 t.mock.timers.enable({apis:['setTimeout']});
 const rendering=narrate(line,token);
 t.mock.timers.tick(10000);
 await assert.rejects(rendering,/^Error: Voice unavailable$/);
 assert.equal(sockets[0].closed,1);
 globalThis.WebSocket=class{constructor(){throw Error(token)}};
 await assert.rejects(narrate(line,token),/^Error: Voice unavailable$/);
});
