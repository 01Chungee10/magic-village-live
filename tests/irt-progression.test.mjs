import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nodes,subjects,fresh} from '../early/path.js?v=65';
import {pickJourney,journeyPlan} from '../early/adaptive.js';
import {recordTrace} from '../platform/trace.js?v=60';
import {earlyItem,earlySubject} from '../platform/route-irt.js?v=60';
import {expandIndex} from '../platform/learning-data.js';
import * as IRT from '../platform/irt.js';
import * as Progress from '../platform/progress.js';
import {plan} from '../platform/learning-director.js';
import {recommendVillageRoutes} from '../platform/village-adaptive.js';

const read=file=>JSON.parse(readFileSync(new URL('../games/'+file,import.meta.url),'utf8'));
const catalog=read('catalog.json');
Progress.configureCatalog(catalog);
Progress.configureIrtBank(await expandIndex(read('irt-compact.json'),catalog));
const db=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 get length(){return db.size},key:i=>[...db.keys()][i],getItem:k=>db.get(k)??null,
 setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)
}});
function timed(run){
 const original=Date.now;
 let tick=Date.parse('2026-12-15T00:00:00+09:00');
 Date.now=()=>tick++;
 try{run(()=>{tick+=86400000})}finally{Date.now=original}
}
function answer(key,slot,fields={}){
 return recordTrace({who:'se',source:'early',subject:earlySubject(key),session:'test',
   ...earlyItem(key,nodes[key],slot),event:'answer',correct:true,...fields});
}
const math=subjects[0];
test('A fresh preschool sequence starts with a concrete example, then opens grades one at a time in every subject',()=>{
 for(const s of subjects)timed(()=>{
  db.clear();
  const state=fresh('se');
  const seen=[0,0,0];
  let r=null;
  for(let i=0;i<23;i++){
   if(i%3===0)r=null;
   const before=journeyPlan('se',s.id,0);
   r=pickJourney('se',s,0,state,r);
   const grade=nodes[r.key].g,slot=r.queue[0];
   if(!i){assert.equal(slot,0);assert.equal(before.target,.78)}
   if(!seen[1])assert(grade<2);
   assert.equal(r.grade,0);
   if(i<6)assert.equal(grade,0);
   if(grade===2){assert(i>=14);assert(seen[1]>=6)}
   seen[grade]++;
   answer(r.key,slot);
   r.feedback={solo:true,ok:true};
  }
  assert(seen.every(n=>n>0),s.id+' '+seen);
  const after=journeyPlan('se',s,0);
  assert(after.target<.70);
  assert.equal(after.ceiling,2);
  assert.equal(journeyPlan('tae',s,1).n,0);
  assert.equal(state.grade,0);
 });
});

test('Replaying, assistance and practice never unlock the next grade or turn a miss into model success',()=>{
 timed(()=>{
  db.clear();
  const key='ma-count-0';
  answer(key,1,{correct:false});
  for(let i=0;i<16;i++){
   answer(key,1,{event:'retry'});
   answer(key,1);
  }
  for(const slot of [0,2,3,4,5])answer(key,slot,{assisted:true});
  for(const slot of [0,1,2,3,4,5])answer('ma-data-0',slot,{practice:true});
  const p=journeyPlan('se',math,0);
  assert.equal(p.n,1);assert.equal(p.ceiling,0);assert.equal(p.streak,0);
  assert.equal(p.support,true);assert(p.theta<0);
 });
});
test('A difficult last item carries a support prompt across sessions, then an independent check on a different day',()=>{
 timed(nextDay=>{
  db.clear();
  const key='ma-compare-0';
  answer(key,1,{correct:false});answer(key,1,{event:'retry'});
  const r=pickJourney('se',math,0,fresh('se'));
  assert.equal(r.reason,'support');assert.equal(r.key,key);
  assert([0,4].includes(r.queue[0]));
  assert(earlyItem(r.key,nodes[r.key],r.queue[0]).b<earlyItem(key,nodes[key],1).b);
  nextDay();
  const next=pickJourney('se',math,0,fresh('se'));
  assert.equal(next.reason,'revisit');assert.equal(next.key,key);
  assert([2,5].includes(next.queue[0]));
 });
});

let at=0;
function add(games,stage,count,fields={}){
 const entry=catalog.find(e=>e.id==='growth-math-'+stage);
 const game=games[entry.id]??={records:{}};
 for(const id of entry.questionIds.filter(id=>!game.records[id]).slice(0,count)){
  at++;
  const attempt={id:'evt-'+at,roundId:'rnd-'+Math.ceil(at/3),at,correct:true,assisted:false,...fields};
  game.records[id]={seen:1,firstAttempt:attempt,attempts:[attempt],best:attempt.correct?10:2};
 }
}
test('The school bank, daily plan and village use the earned ceiling, without changing the saved stage',()=>{
 db.clear();at=0;
 const games={};
 add(games,1,6);
 assert.equal(IRT.challengeStage(games,'math',1),2);
 add(games,1,2);add(games,2,6);
 assert.equal(IRT.challengeStage(games,'math',1),3);
 add(games,2,2);add(games,3,8);
 assert.equal(IRT.challengeStage(games,'math',1),4);
 const state={version:1,profiles:{tae:{games:{}},se:{games}}};
 db.set(Progress.KEY,JSON.stringify(state));
 const routes=recommendVillageRoutes(catalog,{who:'se',subject:'math',grade:'K'});
 assert.equal(routes.ceiling,4);assert.equal(routes.stage,1);
 assert.equal(Progress.stageSelection('math','se'),1);
 assert.equal(recommendVillageRoutes(catalog,{who:'se',subject:'english'}).ceiling,1);
 const next=plan(catalog,{who:'se',now:100,preferredSubject:'math'});
 assert.equal(next.missions.find(m=>m.kind==='challenge').gameId,'growth-math-4');
 assert.equal(Progress.stageSelection('math','se'),1);
 assert.equal(Progress.ability('math','tae').n,0);
});
test('An assisted answer pauses the school preview without changing ability or rewarding an easier repeat',()=>{
 const games={};at=0;
 add(games,1,8);
 const prior=IRT.estimateSubject(games,'math',1);
 add(games,2,1,{assisted:true});
 const next=IRT.responseTrend(games,'math',1);
 assert.equal(next.n,prior.n);assert.equal(next.theta,prior.theta);
 assert.equal(next.ceiling,1);assert.equal(next.consecutive,0);assert(next.support>0);
 add(games,2,1);
 assert.equal(IRT.responseTrend(games,'math',1).consecutive,1);
 assert.equal(IRT.challengeStage(games,'math',1),1);
});
