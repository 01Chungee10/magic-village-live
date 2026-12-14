import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,subjects,nodes,restore,submit,finish,advance} from '../early/path.js';
import {pickJourney,plans,tailored} from '../early/adaptive.js';
import {ability,recordTrace,restoreIndex,readAll,historyIndex} from '../platform/trace.js?v=60';
import {checkins,isSupport} from '../platform/study.js?v=60';
import {earlyItem,earlySubject} from '../platform/route-irt.js?v=60';

const data=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 get length(){return data.size},key:i=>[...data.keys()][i],
 getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)
}});
const who='se';
function answer(key,slot,correct,extra={}){
 return recordTrace({who,source:'early',subject:earlySubject(key),session:'test',event:'answer',
   ...earlyItem(key,nodes[key],slot),correct,...extra});
}
function withClock(action){
 const original=Date.now;
 let now=Date.parse('2026-12-15T23:59:59.950+09:00');
 Date.now=()=>now;
 try{action(()=>{now+=1000})}finally{Date.now=original}
}
test('Later unaided transfer resolves a miss, not retry, same-day solving, practice, support, same-item recall or a sibling',()=>{
 data.clear();
 withClock(nextDay=>{
  const key='ma-count-0';
  answer(key,1,false);
  answer(key,1,null,{event:'hint'});
  answer(key,1,true,{event:'retry'});
  answer(key,2,true);
  assert.equal(plans(who,'ma')[0].ready,false);
  nextDay();
  answer(key,5,true,{practice:true});
  answer(key,1,true);answer(key,4,true);
  answer(key,2,true,{who:'tae'});
  assert.equal(plans(who,'ma')[0].ready,true);
  assert.equal(plans('tae','ma').length,0);
  const next=pickJourney(who,subjects[0],0,fresh(who));
  assert.equal(next.key,key);assert.equal(next.reason,'revisit');assert.notEqual(next.queue[0],1);
  assert.equal(isSupport(next.queue[0]),false);
  answer(key,next.queue[0],true);
  assert.equal(plans(who,'ma')[0].resolved,true);
  answer(key,2,true,{assisted:true});
  assert.equal(plans(who,'ma')[0].resolved,false);
  assert.equal(plans(who,'ma')[0].ready,false);
 });
});
test('Rebuild a missing subject index twice from the same immutable rows, no new evidence',async()=>{
 data.clear();
 await restoreIndex(who);
 const key='ma-box-0';
 answer(key,1,false);answer(key,1,null,{event:'hint'});answer(key,1,true,{event:'retry'});
 const before=ability(who,'early','math');
 const indexKey='mv-trace-items-v1:se:early:math';
 assert.equal(before.n,1);
 for(let i=0;i<2;i++){
  data.delete(indexKey);
  assert.equal(ability(who,'early','math').n,0);
  await restoreIndex(who);
  assert.deepEqual(ability(who,'early','math'),before);
  const table=historyIndex(who,'early','math');
  assert.equal(table[key+':1'].answers,2);
  assert.equal(table[key+':1'].study.attempts,1);
  assert.equal(checkins(table)[0].resolved,false);
 }
 assert.equal(answer(key,1,true).independent,false);
 assert.equal((await readAll(who)).length,4);
 assert.deepEqual(ability(who,'early','math'),before);
});
test('Each of the 87 stages has a separate recovery and a later, distinct transfer prompt',()=>{
 for(const [k,n] of Object.entries(nodes)){
  data.clear();
  withClock(nextDay=>{
   answer(k,1,false);
   const start=tailored(who,k);
   assert.equal(start.queue[0],4);assert.equal(start.review,false);
   const raw=fresh(who);raw.runs[k]=start;
   assert.deepEqual(restore(raw,who).runs[k],start);
   nextDay();
   const later=tailored(who,k);
   assert.deepEqual(later.queue,[5,1]);
   for(let i=0;i<2;i++){
    const q=n.items[later.queue[i]];
    if(q.answer!==undefined)later.digits=String(q.answer);
    else later.selected=Array.from({length:q.order?.length||q.pick||1},(_,i)=>i);
    assert.equal(submit(later,q),'ok');advance(later,n);
   }
   assert.equal(finish(later).level,2);
  });
 }
});
test('20 three-question rounds per grade, subject and outcome stay varied; no repeats inside a round',()=>{
 const summary={};
 for(const s of subjects)for(const grade of [0,1,2])for(const hit of [false,true]){
  data.clear();
  const ids=[],profile=fresh(who);
  withClock(()=>{
   for(let round=0;round<20;round++){
    let r=null;
    for(let i=0;i<3;i++){
     r=pickJourney(who,s,grade,profile,r);
     const slot=r.queue[0],event=answer(r.key,slot,hit);
     assert.notEqual(slot,3);
     if(!hit){answer(r.key,slot,null,{event:'hint'});answer(r.key,slot,false,{event:'retry'})}
     ids.push(event.itemId);
     r.feedback={ok:hit,solo:hit};
    }
    assert.equal(new Set(ids.slice(-3)).size,3);
   }
  });
  const key=s.id+grade+(hit?'+':'-');
  const unique=new Set(ids.slice(-18)).size;
  summary[key]=unique;
  assert.ok(unique>=10,key+' '+unique+' unique in final 18');
 }
 console.log('distinct among final 18',JSON.stringify(summary));
});

test('Migration replays v59 rows with no index or mode, without duplicating attempts or counting a corrected retry',async()=>{
 data.clear();
 const k='ma-count-0';
 const original=[answer(k,1,false),answer(k,1,null,{event:'hint'}),answer(k,1,true,{event:'retry'})];
 data.clear();
 for(const row of original){
  delete row.tick;delete row.mode;delete row.saved;delete row.trigger;
  data.set('mv-trace-row-v1:'+row.id,JSON.stringify(row));
 }
 await restoreIndex(who);
 assert.equal(ability(who,'early','math').n,1);
 assert.equal(plans(who,'ma')[0].resolved,false);
 assert.equal((await readAll(who)).length,3);
});
test('JSON preview only accepts single-child records and ignores duplicates across five activities',async()=>{
 data.clear();
 const {preview}=await import('../review/import.js?v=60');
 const early=answer('ma-count-0',0,false);
 const rows=[early,{...early,id:'test-garden',source:'garden',itemId:'length-02'},
  {...early,id:'test-post',source:'post',itemId:'post-packing-1-hard'},
  {...early,id:'test-practice',source:'practice',itemId:'number-lab-0',b:null,independent:false,practice:true},
  {...early,id:'test-school',source:'school',itemId:'growth-math-1:q-1'}];
 const inspect=input=>preview(JSON.stringify(input),who,[]);
 const info=inspect([...rows,early]);
 assert.equal(info.skipped,1);assert.equal(info.references,1);
 assert.equal(info.rows.length,5);assert.equal(info.rows.at(-1).reference,true);
 assert.equal(preview(JSON.stringify(rows),who,info.rows).rows.length,0);
 for(const patch of [{who:'tae'},{itemId:'__proto__'},{event:'pass'},{at:'tomorrow'},{source:'external'},{correct:4},{b:666},{independent:true,practice:true}]){
  assert.throws(()=>inspect([rows[1],{...early,...patch}]));
 }
 assert.throws(()=>preview('{',who,[]));
});
