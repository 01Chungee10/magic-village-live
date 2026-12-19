// Disposable learner histories. No real answers, family codes or network.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,nodes,subjects,edges,nextKey,begin,submit,advance,finish} from '../early/path.js?v=65';
import {tailored,pickJourney,journeyPlan,keepJourney,resume} from '../early/adaptive.js';
import {earlyItem,earlySubject} from '../platform/route-irt.js?v=60';
import {recordTrace} from '../platform/trace.js?v=60';
import {isSupport} from '../platform/study.js?v=60';

const db=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 get length(){return db.size},key:i=>[...db.keys()][i],getItem:k=>db.get(k)??null,
 setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)
}});
function clock(fn){
 const real=Date.now;
 let now=Date.parse('2026-12-19T09:00:00+09:00');
 db.clear();
 Date.now=()=>now++;
 try{fn(()=>{now+=86400000})}finally{Date.now=real}
}
const item=(key,slot)=>earlyItem(key,nodes[key],slot);
const transfer=slot=>slot===2||slot===5;
function answer(r,correct=true,assisted=false){
 const event=recordTrace({who:'tae',source:'early',session:'quiz',subject:earlySubject(r.key),
  ...item(r.key,r.queue[0]),event:'answer',correct,assisted});
 r.feedback={solo:correct&&!assisted,ok:correct};
 return event;
}
function solve(lesson,node){
 const q=node.items[lesson.queue[lesson.i]];
 if(q.answer!=null)lesson.digits=String(q.answer);
 else lesson.selected=Array.from({length:q.order?.length||q.pick||1},(_,i)=>i);
 assert.equal(submit(lesson,q),'ok');
}

test('Each grade-two opening calls for application, with a separate core check needed for mastery',()=>{
 for(const s of subjects)clock(()=>{
  const state=fresh('tae'),key=nextKey(state,s,2),node=nodes[key];
  assert(!edges[node.p.id]);
  const run=tailored('tae',key),[probe,core]=run.queue;
  assert(transfer(probe));assert.equal(core,1);
  assert.ok(item(key,probe).b>item(key,core).b);
  assert.deepEqual(tailored('se',key).queue,[1,2]);
  assert.equal(journeyPlan('tae',s,2).n,0);
  run.hint=true;solve(run,node);
  assert.deepEqual(run.queue,[probe,0,1]);
  while(!advance(run,node))solve(run,node);
  assert.equal(finish(run).level,1);
  const solo=tailored('tae',key);
  do{solve(solo,node)}while(!advance(solo,node));
  assert.equal(finish(solo).level,2);
  assert.equal(tailored('tae',key,{level:2,due:1}).queue[0],3);
 });
});

test('A correct mixed set uses two or more applications, with no unnecessary scaffold or repeat',()=>{
 for(const s of subjects)clock(()=>{
  const state=fresh('tae'),keys=new Set(),slots=[];
  let r=null;
  for(let i=0;i<6;i++){
   r=pickJourney('tae',s,2,state,i%3?r:null);
   assert.equal(nodes[r.key].g,2);
   if(i===0){
    assert(transfer(r.queue[0]));assert(!edges[nodes[r.key].p.id]);
    assert.ok(item(r.key,r.queue[0]).b>item(r.key,1).b);
   }
   const event=answer(r);
   assert.equal(event.independent,true);
   keys.add(event.itemId);slots.push(r.queue[0]);
  }
  assert.equal(keys.size,6);
  assert.ok(slots.slice(0,3).filter(transfer).length>=2,s.id);
  assert.ok(!slots.some(isSupport));assert.ok(!slots.includes(3));
  assert.equal(journeyPlan('tae',s,2).n,6);
  assert.equal(journeyPlan('se',s,0).n,0);
 });
});

test('A saved lower grade remains selected and a correct grade-one start invites a same-grade application',()=>{
 for(const s of subjects)clock(()=>{
  const state=restore({...fresh('tae'),grade:1,subject:s.id},'tae');
  const first=pickJourney('tae',s,state.grade,state);
  assert.equal(first.queue[0],1);
  answer(first);
  const next=pickJourney('tae',s,state.grade,state,first);
  assert.equal(nodes[next.key].g,1);
  assert.ok(transfer(next.queue[0]),s.id);
  assert.equal(state.grade,1);
  assert.equal(journeyPlan('tae',s,1).ceiling,1);
  assert.deepEqual(tailored('tae',nextKey(state,s,0)).queue,[0,1,2]);
  const se=pickJourney('se',s,0,fresh('se'));
  assert.equal(se.queue[0],0);assert.equal(nodes[se.key].g,0);
 });
});

test('A missed or assisted opening still gets help and a separate next-day check across all five subjects',()=>{
 for(const s of subjects)for(const assisted of [false,true])clock(nextDay=>{
  const state=fresh('tae'),r=pickJourney('tae',s,2,state);
  const event=answer(r,assisted,assisted);
  const plan=journeyPlan('tae',s,2);
  assert.equal(plan.target,.85);assert.equal(plan.n,assisted?0:1);
  const help=pickJourney('tae',s,2,state,r);
  assert.equal(help.reason,'support');assert.equal(help.key,r.key);
  assert(isSupport(help.queue[0]));assert.ok(item(help.key,help.queue[0]).b<event.b);
  nextDay();
  const review=pickJourney('tae',s,2,state);
  assert.equal(review.key,r.key);assert.equal(review.reason,'revisit');
  assert(!isSupport(review.queue[0]));assert.notEqual(review.queue[0],r.queue[0]);
 });
});

test('Existing ordinary and adaptive runs keep their questions, options and current answers',()=>{
 clock(()=>{
  const state=fresh('tae'),s=subjects[0],key='ma-count-2',old=begin(key);
  old.digits='7';state.runs[key]=old;state.last=key;
  const loaded=restore(JSON.parse(JSON.stringify(state)),'tae');
  assert.equal(nextKey(loaded,s,2),key);
  assert.deepEqual(loaded.runs[key],old);
  const different=pickJourney('tae',s,2,loaded);
  assert.notEqual(different.key,key);
  const pending={...begin(key),roaming:true,grade:2,past:[],key,queue:[1],digits:'7'};
  assert.ok(keepJourney('tae',s.id,pending));
  assert.deepEqual(resume('tae',s.id),pending);
  assert.equal(resume('se',s.id),null);
 });
});

test('After all nine Hanja prompts, repeating at the current grade creates no extra stars or IRT observations',()=>{
 clock(()=>{
  const state=fresh('tae'),s=subjects.find(x=>x.id==='hj');
  let r=null;
  for(let i=0;i<15;i++){
   r=pickJourney('tae',s,2,state,i%3?r:null);
   assert(!isSupport(r.queue[0]));
   const event=answer(r);
   if(i>=9){assert.equal(event.independent,false);assert.equal(event.earned,0)}
  }
  assert.equal(journeyPlan('tae',s,2).n,9);
 });
});
