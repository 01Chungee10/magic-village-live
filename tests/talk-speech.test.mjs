import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSpeech} from '../talk/speech.js';

function setup(t,Recognition){
  const states=[],errors=[],texts=[],recorders=[],players=[];
  let released=0;
  const stream={getTracks:()=>[{stop:()=>released++}]};
  const devices={getUserMedia:async()=>stream};
  const globals={
    SpeechRecognition:Recognition,webkitSpeechRecognition:undefined,navigator:{mediaDevices:devices},
    MediaRecorder:class {
      constructor(){recorders.push(this)}
      start(){this.state='recording'}
      stop(){this.state='inactive'}
      deliver(){
        this.ondataavailable({data:new Blob(['recording'],{type:'audio/mp4'})});
        this.onstop();
      }
    },
    Audio:class {
      constructor(url){this.url=url;players.push(this)}
      play(){assert.match(this.url,/^blob:/)}
      pause(){this.paused=true}
    }
  };
  for(const [key,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>previous?Object.defineProperty(globalThis,key,previous):delete globalThis[key]);
  }
  const speech=createSpeech({onText:t=>texts.push(t),onError:e=>errors.push(e),onState:s=>states.push(s)});
  t.after(speech.clear);
  return {states,errors,texts,recorders,players,devices,stream,speech,released:()=>released};
}

test('only a verified local English recognizer may return one final transcript',async t=>{
  const engines=[];
  class Local{
    constructor(){engines.push(this)}
    processLocally=false;
    static async available(args){this.query=args;return 'available'}
    start(){this.onstart()}
    stop(){this.stopped=true}
    abort(){this.aborted=true}
    result(text,isFinal=true){this.onresult({results:[{0:{transcript:text},isFinal}]})}
  }
  const {speech,states,texts,errors,recorders}=setup(t,Local);
  await speech.start();
  assert.deepEqual(Local.query,{langs:['en-US'],processLocally:true});
  const [first]=engines;
  assert.equal(first.processLocally,true);
  assert.equal(first.lang,'en-US');
  first.result('ignore',false);
  speech.cancel();
  assert.equal(first.aborted,true);
  await speech.start();
  first.result('stale');
  speech.stop();
  assert.equal(engines[1].stopped,true);
  engines[1].result('  Two apples, please. ');
  engines[1].result('duplicate');
  engines[1].onend();
  assert.deepEqual(states,['starting','listening','idle','starting','listening','processing','idle']);
  assert.deepEqual(texts,['Two apples, please.']);
  assert.equal(recorders.length,0);
  assert.equal(errors.length,0);
});

test('unverified recognizers use a replayable local recording, never a cloud transcript',async t=>{
  let recognitions=0;
  class Remote{static async available(){return 'available'} start(){recognitions++}}
  const {speech,states,texts,recorders,players,released}=setup(t,Remote);
  await speech.start();
  speech.stop();
  assert.equal(released(),1);
  recorders[0].deliver();
  assert.ok(speech.hasClip());
  await speech.play();
  const [player]=players;
  assert.equal((await fetch(player.url)).headers.get('content-type'),'audio/mp4');
  player.onended();
  await assert.rejects(fetch(player.url));
  assert.deepEqual(states,['starting','recording','processing','idle','playing','idle']);
  assert.ok(speech.hasClip());
  speech.clear();
  assert.ok(!speech.hasClip());
  Remote.prototype.processLocally=false;
  Remote.available=async()=>'downloadable';
  await speech.start();
  speech.cancel();
  recorders[1].deliver();
  assert.equal(released(),2);
  assert.equal(recognitions,0);
  assert.equal(speech.hasClip(),false);
  assert.deepEqual(texts,[]);
});

test('permission denial and late permission resolution leave no live tracks',async t=>{
  const {speech,devices,stream,errors,recorders,released,states}=setup(t);
  devices.getUserMedia=async()=>{throw new DOMException('blocked','NotAllowedError')};
  await speech.start();
  assert.match(errors[0],/허용/);
  let grant;
  devices.getUserMedia=()=>new Promise(resolve=>{grant=resolve});
  const pending=speech.start();
  await Promise.resolve();
  speech.clear();
  grant(stream);
  await pending;
  assert.equal(states.at(-1),'idle');
  assert.equal(released(),1);
  assert.equal(recorders.length,0);
  assert.equal(errors.length,1);
});

test('ten second limit turns off the microphone even if the recorder never finishes',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {speech,states,released,errors}=setup(t);
  await speech.start();
  t.mock.timers.tick(10000);
  assert.equal(released(),1);
  assert.equal(states.at(-1),'processing');
  t.mock.timers.tick(2500);
  assert.equal(states.at(-1),'idle');
  assert.equal(errors.length,1);
});
