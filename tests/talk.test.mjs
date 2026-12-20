import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {plan,scenes,rounds,vocabulary} from '../supabase/functions/talk-turn/lessons.mjs';
import {routes} from '../talk/routes.js';
import {requests,mission} from '../talk/missions.js';
import {clips} from '../talk/audio/index.js';
import {interpret,routeKey,practiceKey,readBook} from '../talk/practice.js';

test('a prepared OpenAI decision for every reachable follow-up, no repeated prompts',()=>{
 const visited=new Set();
 let endings=0;
 function step(scene,level,path){
  const state=plan(scene,level,path);
  assert.equal(state.pairs.length,path.length);
  assert.equal(new Set(state.pairs.map(p=>p.q.id)).size,path.length);
  if(path.length===rounds(level)){
   assert.deepEqual(state.choices,[]);endings++;return;
  }
  if(path.length){
   const k=routeKey(scene,level,path);
   assert.ok(state.options.some(o=>o.id===routes[k]),k);
   visited.add(k);
  }
  state.choices.forEach((q,index)=>{
   for(const [i,a] of q.answers.entries()){
    assert.equal(interpret(q,a[level]),i,a[level]);
    step(scene,level,[...path,index*2+i]);
   }
  });
 }
 for(const id of Object.keys(scenes))for(const level of ['short','full'])step(id,level,[]);
 assert.equal(endings,480);
 assert.deepEqual([...visited].sort(),Object.keys(routes).sort());
 assert.equal(plan('cream','full',[2]),null);
 assert.equal(plan('constructor','full',[1]),null);
 assert.equal(plan('lost','short',[1,2,3,0]),null);
});
test('local answers, repair prompts and ambiguity',()=>{
 const [first,,portion,topping]=scenes.cream.steps;
 assert.equal(interpret(first,"I'd like some CHOCOLATE, please!"),1);
 assert.equal(interpret(first,'I do not want chocolate.'),'retry');
 assert.equal(interpret(first,'Both chocolate and strawberry.'),'retry');
 assert.equal(interpret(first,'chocolatey'),'retry');
 assert.equal(interpret(first,'Please repeat it.'),'repeat');
 assert.equal(interpret(first,'What does it mean?'),'hint');
 assert.equal(interpret(portion,'2 scoops.'),1);
 assert.equal(interpret(topping,"No, I don't want sprinkles."),1);
 assert.equal(interpret(topping,'Yes or no?'),'retry');
 assert.equal(interpret(first,'This is my phone number.'),'retry');
 assert.notEqual(practiceKey('se'),practiceKey('tae'));
 assert.deepEqual(readBook({lost:1,boat:-1,cream:'yes',text:'secret'}),{lost:1,boat:0,cream:0});
});
test('every guide, acknowledgment, and model answer has a published voice clip',()=>{
 assert.equal(Object.keys(clips).length,vocabulary().length+requests.length);
 for(const text of [...vocabulary(),...requests]){
  const id=clips[text];
  assert.equal(id,createHash('sha256').update(text).digest('hex').slice(0,16));
  assert.ok(readFileSync(new URL('../talk/audio/'+id+'.mp3',import.meta.url)).length>1400);
 }
});

test('all requests have two spoken alternatives and change on retry',()=>{
 for(const story of Object.values(scenes)){
  for(let seed=0;seed<32;seed++){
   const task=mission(story,seed),next=mission(story,(seed+13)%32);
   assert.notEqual(task[story.steps[0].id].index,next[story.steps[0].id].index);
   for(const q of story.steps){
    const {index,text}=task[q.id];
    assert.ok(q.answers[index]&&clips[text]);
    assert.notEqual(text,mission(story,31-seed)[q.id].text);
   }
  }
 }
});
