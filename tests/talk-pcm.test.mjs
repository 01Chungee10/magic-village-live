import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PCMEncoder} from '../talk/pcm-worker.js';
import {capturePCM,primeAudio} from '../talk/pcm-capture.js';

function encode(rate,data,step=128){
 const packets=[];
 const encoder=new PCMEncoder(rate,p=>packets.push(p));
 for(let i=0;i<data.length;i+=step)encoder.push([data.subarray(i,i+step)]);
 encoder.flush();
 for(const p of packets.slice(0,-1))assert.equal(p.byteLength,4800);
 return Buffer.concat(packets);
}

test('mono PCM16 little endian, channel average, clipping, last partial quantum',()=>{
 const packets=[];
 const encoder=new PCMEncoder(24000,p=>packets.push(p));
 encoder.push([Float32Array.of(-2,0,1,.5,.25),Float32Array.of(-2,0,1,0,-.25)]);
 encoder.flush();
 assert.equal(Buffer.concat(packets).toString('hex'),'00800000ff7f00200000');
});
test('sample counts and bytes are invariant to input quantum size at common device rates',()=>{
 for(const rate of [16000,24000,44100,48000,96000]){
  const n=Math.round(rate*.321);
  const data=Float32Array.from({length:n},(_,i)=>.5*Math.sin(i*2*Math.PI*440/rate));
  const raw=encode(rate,data);
  assert.equal(raw.length,2*Math.round(n*24000/rate));
  assert.deepEqual(raw,encode(rate,data,371));
  const restored=Array.from({length:raw.length/2},(_,i)=>raw.readInt16LE(i*2)/32768);
  const peak=Math.max(...restored.slice(25,-25).map((v,i)=>Math.abs(v-.5*Math.sin((i+25)*2*Math.PI*440/24000))));
  assert.ok(peak<.001,rate+' Hz '+peak);
 }
});
test('filter suppresses above-band tones before downsampling',()=>{
 for(const rate of [44100,48000]){
  const data=Float32Array.from({length:rate/5},(_,i)=>.8*Math.sin(i*2*Math.PI*16000/rate));
  const raw=encode(rate,data);
  for(let i=64;i<raw.length-64;i+=2)assert.ok(Math.abs(raw.readInt16LE(i))<60);
 }
});
function setup(t){
 const saved=['AudioContext','AudioWorkletNode'].map(k=>[k,globalThis[k]]);
 const f={chunks:[],errors:[],abort:new AbortController(),closed:0};
 class Context{
  state='suspended';
  audioWorklet={addModule:async()=>{}};
  resume(){this.state='running';return Promise.resolve()}
  createMediaStreamSource(){return {connect(){},disconnect(){}}}
  close(){f.closed++;this.state='closed';return Promise.resolve()}
 }
 class Worklet{
  constructor(){f.node=this}
  connect(){}
  disconnect(){}
  port={close(){},postMessage:m=>f.request=m};
 }
 Object.assign(globalThis,{AudioContext:Context,AudioWorkletNode:Worklet});
 t.after(()=>{for(const [k,v] of saved)if(v)globalThis[k]=v;else delete globalThis[k]});
 f.context=primeAudio();
 f.start=()=>capturePCM({},data=>f.chunks.push(data),f.abort.signal,err=>f.errors.push(err),f.context);
 return f;
}
test('stop flushes delayed samples, abort drops late messages, both release context',async t=>{
 const f=setup(t),a=await f.start(),deliver=f.node.port.onmessage;
 deliver({data:Uint8Array.of(1,2)});
 const done=a.stop();
 assert.equal(a.stop(),done);
 assert.equal(f.request,'stop');
 deliver({data:Uint8Array.of(3,4)});deliver({data:'stopped'});
 await done;
 deliver({data:Uint8Array.of(5,6)});
 assert.equal(f.closed,1);assert.equal(f.chunks.length,2);
 const g=setup(t);await g.start();const late=g.node.port.onmessage;
 g.abort.abort();late({data:Uint8Array.of(1,2)});
 assert.equal(g.closed,1);assert.equal(g.chunks.length,0);
});
test('setup cancellation before module load and processor failure release resources',async t=>{
 const f=setup(t),pending=f.start();
 f.abort.abort();
 await assert.rejects(pending,{name:'AbortError'});
 assert.equal(f.closed,1);
 const g=setup(t);await g.start();g.node.onprocessorerror();
 assert.equal(g.closed,1);assert.equal(g.errors.length,1);
});
