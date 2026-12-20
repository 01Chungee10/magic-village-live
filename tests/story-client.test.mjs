import assert from 'node:assert/strict';
import {test} from 'node:test';
import {newStorySession,intent} from '../talk/story-api.js';
import {recommend,historyFor,finishStory} from '../talk/story-log.js';
import {panorama} from '../talk/panorama.js';
import {settings} from '../supabase/functions/talk-story/scenes.mjs';

function fixture(t){
 const store=new Map();
 const globals={navigator:{onLine:true},isSecureContext:true,fetch:()=>{throw Error('Unexpected network')},
  localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}};
 for(const [k,v] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,k);
  Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
  t.after(()=>{if(old)Object.defineProperty(globalThis,k,old);else delete globalThis[k]});
 }
 return store;
}
test('anonymous preview, streamed line before voice, binding to a single local pairing',async t=>{
 const store=fixture(t);
 assert.equal(newStorySession(),null);
 store.set('sparkle-family-pairing-code-v1','synthetic-testing-code-0123456');
 store.set('sparkle-cloud-state-v2',JSON.stringify({familyId:'fixture'}));
 const session=newStorySession();
 const packet={turn:{line:'Where is the squirrel?',meaning:'다람쥐가 어디 있지?'},ticket:'fixture'};
 const wav=new Uint8Array(56);wav.set([82,73,70,70]);
 const raw=Buffer.from(JSON.stringify(packet)+'\n'+JSON.stringify({wav:Buffer.from(wav).toString('base64')})+'\n');
 const sent=[];
 globalThis.fetch=async(url,init)=>{
  sent.push(JSON.parse(init.body));
  return new Response(new ReadableStream({start(c){
   for(let i=0;i<raw.length;i+=5)c.enqueue(raw.subarray(i,i+5));c.close();
  }}));
 };
 let seen;
 const input=intent("Let's share two red apples, please!",{first:'Hello.',second:'Thanks.'});
 const audio=await session.turn({ticket:'last',reply:input},new AbortController().signal,msg=>seen=msg);
 assert.equal(audio.type,'audio/wav');assert.deepEqual(seen,packet);
 assert.deepEqual(sent[0].reply,{act:'offer',ids:['share','two','red','apple']});
 assert.doesNotMatch(JSON.stringify(sent),/please|Lets|share two|familyId/);
 store.delete('sparkle-family-pairing-code-v1');
 await assert.rejects(session.speak('abc','line',new AbortController().signal));
 assert.equal(sent.length,1);
});
test('local suggestion balances scenes and adapts to unassisted completions per learner',t=>{
 const store=fixture(t),day=new Date(2026,11,20);
 const start=recommend('se',historyFor('se'),day);
 assert.equal(start.level,'short');assert.equal(recommend('tae').level,'full');
 finishStory('se',start.scene,2,0,3);
 const next=recommend('se',historyFor('se'),day);
 assert.notEqual(next.scene,start.scene);
 finishStory('se',next.scene,3,1,3);
 assert.equal(recommend('se').level,'full');
 assert.equal(historyFor('se').practice,5);assert.equal(historyFor('se').questions,1);
 assert.equal(historyFor('tae').practice,0);
 assert.equal(store.size,1);
 finishStory('se','boat',1,0,5);
 assert.equal(recommend('se').level,'short');
});
test('all scene phases are inline and do not inject dynamic text',()=>{
 for(const id of Object.keys(settings)){
  for(let phase=0;phase<=5;phase++){
   const art=panorama(id,phase,['<script>alert(1)</script>','__proto__']);
   assert.match(art,/^<svg class="panorama"/);
   assert.doesNotMatch(art,/<script|alert\(|NaN|undefined|<image|href=/);
  }
 }
});
