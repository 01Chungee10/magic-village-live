import assert from 'node:assert/strict';
import {test} from 'node:test';
import {endpoint} from '../talk/endpoint.mjs';

function pcm(ms,sample=()=>0,rate=24000){
 const bytes=Buffer.alloc(2*Math.round(ms*rate/1000));
 for(let i=0;i<bytes.length/2;i++)bytes.writeInt16LE(Math.round(sample(i/rate)),i*2);
 return bytes;
}
function noise(){
 let value=31;
 return ()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/2147483648-1};
}
// A breathy, quiet two-vowel utterance. Model changing pitch and formants,
// and leave some hiss at the start of the first vowel and after the second.
function quietVoice(rate=24000){
 const random=noise();
 return pcm(400,t=>{
  const phase=2*Math.PI*(245*t+50*t*t);
  const envelope=Math.max(0,Math.sin(2*Math.PI*t/.36-.3))+
                 .8*Math.max(0,Math.sin(2*Math.PI*(t-.18)/.36-.3));
  const vowel=t<.2?Math.sin(3*phase)+.45*Math.sin(4*phase):
                      .7*Math.sin(2*phase)+.5*Math.sin(7*phase);
  return 90*envelope*(Math.sin(phase)+vowel)+18*random();
 },rate);
}

test('a quiet utterance and a short word can each begin a turn',()=>{
 const detector=endpoint();
 assert.equal(detector.push(pcm(600)),'quiet');
 const speech=quietVoice();
 assert.equal(detector.push(speech.subarray(0,4800)),'speech');
 for(let i=4800;i<speech.length;i+=4800)assert.notEqual(detector.push(speech.subarray(i,i+4800)),'quiet');
 assert.equal(detector.push(pcm(100)),'pause');
 assert.equal(detector.push(pcm(1300)),'end');
 assert.equal(detector.push(speech),'end');
 assert.equal(endpoint().push(speech.subarray(0,4800)),'speech');
});

test('a 600 ms thinking pause keeps the turn open and another word restarts the pause',()=>{
 const detector=endpoint(),word=quietVoice().subarray(0,4800);
 assert.equal(detector.push(word),'speech');
 assert.equal(detector.push(pcm(600)),'pause');
 assert.equal(detector.push(word),'speech');
 assert.equal(detector.push(pcm(1140)),'pause');
 assert.equal(detector.push(pcm(20)),'end');
});

test('silence, DC offset, mains hum, static and sharp transients do not start speech',()=>{
 const random=noise(),detector=endpoint();
 for(const input of [
  pcm(2000),pcm(2000,()=>1200),
  ...[50,60].map(hz=>pcm(1600,t=>500*Math.sin(2*Math.PI*hz*t)+30*random())),
  pcm(2000,()=>2000*random()),pcm(800),
  pcm(100,t=>t===0?32000:0),pcm(100,t=>t<.012?22000*random():0),pcm(1600)
 ])assert.equal(detector.push(input),'quiet');
 assert.equal(detector.push(quietVoice().subarray(0,4800)),'speech');
});

test('speech above background and a click during the pause',()=>{
 const random=noise(),detector=endpoint({pauseMs:800});
 const ambient=ms=>pcm(ms,()=>100*random());
 assert.equal(detector.push(ambient(1000)),'quiet');
 const voice=pcm(200,t=>290*Math.sin(2*Math.PI*235*t)+100*random());
 assert.equal(detector.push(voice),'speech');
 assert.equal(detector.push(ambient(400)),'pause');
 assert.equal(detector.push(pcm(100,t=>t===0?32000:100*random())),'pause');
 assert.equal(detector.push(ambient(300)),'end');
});

test('end timing follows audio samples across packet splits, offsets and PCM rates',()=>{
 for(const rate of [16000,24000,48000]){
  const detector=endpoint({rate,pauseMs:500});
  const sound=quietVoice(rate).subarray(0,rate/5);
  const bytes=Buffer.concat([Buffer.alloc(1),sound,pcm(480,undefined,rate)]);
  for(let i=1;i<bytes.length;i+=522)detector.push(bytes.subarray(i,i+522));
  assert.equal(detector.push(new Uint8Array()),'pause');
  assert.equal(detector.push(pcm(20,undefined,rate)),'end');
 }
});
