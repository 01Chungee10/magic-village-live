import test from 'node:test';
import assert from 'node:assert/strict';
import {planNext,traceGarden,suggestPercentages} from '../fairy-math-garden/garden-irt.js';
import {QUESTIONS} from '../fairy-math-garden/questions.js';
import {ability} from '../platform/trace.js?v=59';

const data=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  get length(){return data.size},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,
  setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)
}});
const courses=['length','weight','distance','mix'];
function run(who,course,{level=1,miss=[],hint=[]}={}){
  const s={traceId:'garden-test-123',course,level,index:0,answers:[],ids:[]};
  const p={level,records:{},active:s,paused:{}};
  for(;s.index<5;s.index++){
    const before=s.ids.slice(0,s.index);
    planNext(who,p,s);
    assert.deepEqual(s.ids.slice(0,s.index),before);
    assert.equal(s.ids.length,5);assert.equal(new Set(s.ids).size,5);
    const q=QUESTIONS.find(q=>q.id===s.ids[s.index]);
    assert.equal(q.course,course);assert.equal(q.level,level);
    const correct=!miss.includes(s.index);
    if(hint.includes(s.index))traceGarden(who,s,q,Date.now(),'hint',null,'도움');
    traceGarden(who,s,q,Date.now(),'answer',correct?q.answer:(q.answer+1)%3);
    if(!correct)traceGarden(who,s,q,Date.now(),'retry',q.answer);
    s.answers.push({id:q.id,correct});
    p.records[q.id]={seen:1,best:correct?10:2};
  }
  s.finished=true;
  return s;
}

test('Unit garden begins with a larger conversion for Tae on each path and preserves the opening for Se',()=>{
  const starts=['length-03','weight-01','distance-03','mix-03'];
  for(const [i,course] of courses.entries()){
    data.clear();
    const tae=run('tae',course);
    assert.equal(tae.ids[0],course+'-09');
    assert.equal(ability('se','garden','math').n,0);
    const se=run('se',course);
    assert.equal(se.ids[0],starts[i]);
    assert.equal(suggestPercentages('se',se),false);
    assert.equal(suggestPercentages('tae',tae),true);
    assert.equal(tae.level,1);
  }
});

test('An error leads to a whole-or-empty check, and advancement needs independent answers',()=>{
  for(const course of courses){
    data.clear();
    const repaired=run('tae',course,{miss:[0]});
    assert.ok(['-07','-08'].some(s=>repaired.ids[1].endsWith(s)));
    assert.ok(suggestPercentages('tae',repaired));
    const repeat=run('tae',course);
    assert.equal(suggestPercentages('tae',repeat),false);
    data.clear();
    assert.equal(suggestPercentages('tae',run('tae',course,{miss:[1,2]})),false);
    data.clear();
    assert.equal(suggestPercentages('tae',run('tae',course,{hint:[0,1]})),false);
    data.clear();
    assert.equal(suggestPercentages('tae',run('tae',course,{miss:[4]})),false);
    data.clear();
    assert.equal(suggestPercentages('tae',run('tae',course,{level:2})),false);
  }
});

test('Reviewing a worked solution after success keeps the independent results intact',()=>{
  data.clear();
  const s=run('tae','weight');
  for(const id of s.ids){
    const q=QUESTIONS.find(item=>item.id===id);
    traceGarden('tae',s,q,Date.now(),'hint',null,'풀이 1');
  }
  assert.ok(suggestPercentages('tae',s));
});
