// Independent test profiles; no connection credentials or browser storage.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fisherInformation,varianceReduction} from '../platform/item-information.js';
import * as IRT from '../platform/irt.js';
import * as Progress from '../platform/progress.js';
import {plan} from '../platform/learning-director.js';
import {preparePlayableGame} from '../platform/catalog.js';
import {expandIndex} from '../platform/learning-data.js';

const read=file=>JSON.parse(readFileSync(new URL('../games/'+file,import.meta.url)));
const catalog=read('catalog.json');
const bank=await expandIndex(read('irt-compact.json'),catalog);
const db=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 get length(){return db.size},key:i=>[...db.keys()][i],getItem:k=>db.get(k)??null,
 setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)
}});
const game=id=>preparePlayableGame(read(id+'/game.json'),catalog.find(e=>e.id===id));
function setup(){
 db.clear();
 Progress.configureCatalog(catalog);
 Progress.configureIrtBank(bank);
 Progress.selectLearner('tae');
}
function submit(g,r,correct=true){
 const q=g.questions.find(q=>q.id===r.ids[r.index]);
 const i=q.interaction;
 const answer=i?.order??i?.pairs??i?.target??q.answer;
 const value=i?.type==='numeric'?String(answer):answer;
 return Progress.answerQuestion(g,correct?value:(value+1)%q.choices.length);
}
function complete(g,round){
 while(!round.finished){
  const prefix=round.ids.slice(0,round.index+1);
  assert.ok(submit(g,round).correct);
  round=Progress.nextQuestion(g.id,g);
  assert.deepEqual(round.ids.slice(0,prefix.length),prefix);
 }
 return round;
}
test('Guess-adjusted Fisher information matches a numerical derivative; marginal gain shrinks with uncertainty',()=>{
 for(const c of [0,.2,1/3])for(const theta of [-2,.7,2.3]){
  const item={b:.7,c},p=IRT.predicted(theta,item),eps=1e-5;
  const slope=(IRT.predicted(theta+eps,item)-IRT.predicted(theta-eps,item))/(2*eps);
  const info=slope**2/(p*(1-p));
  assert.ok(Math.abs(fisherInformation(p,c)-info)<1e-9);
  assert.ok(varianceReduction(p,c,1.3)>varianceReduction(p,c,.5));
  assert.ok(Math.abs(varianceReduction(p,c,1.3)-(1-1/(1+1.3**2*info)))<1e-9);
 }
 assert.equal(fisherInformation(.5,0),.25);
 assert.equal(varianceReduction(.3,.3,1),0);
 assert.equal(varianceReduction(NaN,0,1),0);
});
test('A fresh learner observation breaks an equal-probability tie in favor of the more informative question',()=>{
 const item=(id,b,c)=>({gameId:'bank',subject:'math',skill:'length',id,b,c,stage:1});
 const seen=item('seen',-2.2,0);
 const answer={at:5,assisted:false,correct:true};
 const profile={games:{bank:{records:{seen:{seen:1,firstAttempt:answer}}}}};
 const theta=IRT.estimate([{item:seen,correct:true}],-2.2).theta;
 const sameP=c=>theta-Math.log((.75-c)/.25);
 // Candidate order and editorial features are identical, except for chance.
 const items=[seen,item('a',sameP(1/3),1/3),item('z',sameP(0),0)];
 IRT.configureBank({version:1,items});
 const game={id:'bank',subject:'math',questions:items};
 assert.ok(Math.abs(IRT.predicted(theta,items[1])-IRT.predicted(theta,items[2]))<1e-10);
 const pick=IRT.selectQuestions({game,candidates:items.slice(1),profile,size:1,stage:1});
 assert.deepEqual(pick,['z']);
});
test('Review fillers and hints cannot increase ability or the independent-item count',()=>{
 setup();
 const g=game('growth-math-4');
 let r=Progress.beginRound(g,{strategy:'review',purpose:'review'});
 const original=[...r.ids];
 r=complete(g,r);
 assert.deepEqual(r.ids,original);
 assert.equal(Progress.ability('math').n,0);
 assert.equal(Progress.ability('math').theta,IRT.STAGE_DIFFICULTY[4]);
 const another=game('growth-korean-4');
 const start=Progress.beginRound(another);
 Progress.markHint(another.id);submit(another,start);
 assert.equal(Progress.ability('korean').n,0);
 assert.ok(IRT.responseTrend(Progress.exportRecords().platform.profiles.tae.games,'korean',4).support);
});
test('After a complete core set, first offer a fresh current-stage application, then a different one',()=>{
 setup();
 const g=game('growth-math-4');
 const first=complete(g,Progress.beginRound(g));
 const before=Progress.ability('math');
 assert.equal(before.n,5);
 const next=plan(catalog,{who:'tae',preferredSubject:'math'}).missions[0];
 assert.equal(next.kind,'challenge');
 const other=game(next.gameId);
 assert.notEqual(other.id,g.id);
 const applied=complete(other,Progress.beginRound(other));
 assert.ok(applied.ids.every(id=>IRT.itemAt(other.id,id).stage===4));
 const after=Progress.ability('math');
 assert.equal(after.n,10);
 assert.ok(after.theta>before.theta);
 assert.ok(after.uncertainty<before.uncertainty);
 const nextAgain=plan(catalog,{who:'tae',preferredSubject:'math'}).missions[0];
 assert.notEqual(nextAgain.gameId,other.id);
 assert.notEqual(nextAgain.gameId,g.id);
 const remaining=Progress.beginRound(g);
 assert.ok(remaining.ids.slice(0,3).every(id=>!first.ids.includes(id)));
 assert.equal(Progress.ability('math','se').n,0);
});
test('Reranking preserves an answered prefix, active save and teacher-specified order',()=>{
 setup();
 const g=game('growth-math-4');
 const first=Progress.beginRound(g);
 const prefix=first.ids[0];
 submit(g,first,false);
 const resumed=Progress.beginRound(g);
 assert.deepEqual(resumed.ids,first.ids);
 const after=Progress.nextQuestion(g.id,g);
 assert.equal(after.ids[0],prefix);
 assert.ok(IRT.itemAt(g.id,after.ids[1]).b<IRT.itemAt(g.id,prefix).b);
 assert.deepEqual(Progress.beginRound(g).ids,after.ids);
 setup();
 const order=g.questions.slice(0,5).reverse().map(q=>q.id);
 const fixed=complete(g,Progress.beginRound(g,{questionIds:order}));
 assert.deepEqual(fixed.ids,order);
});
test('A Hanja question in the locked prefix excludes both its sound and its meaning',()=>{
 setup();
 const g=game('hanja-h8');
 const first=g.questions[0],family=IRT.itemAt(g.id,first.id).family;
 const sibling=g.questions.find(q=>q.id!==first.id&&IRT.itemAt(g.id,q.id).family===family);
 assert.ok(sibling);
 const unrelated=g.questions.find(q=>IRT.itemAt(g.id,q.id).family!==family);
 const ids=IRT.selectQuestions({game:g,candidates:[sibling,unrelated],profile:{games:{}},size:1,
  stage:1,who:'tae',exclude:[first.id],positionOffset:1,roundSize:2});
 assert.deepEqual(ids,[unrelated.id]);
});

test('Four successive strong rounds rotate to 20 new items in each of math and English',()=>{
 for(const [subject,base,expectedStages] of [['math',4,[4,4,4,4]],['english',3,[3,3,4,4]]]){
  setup();
  let id='growth-'+subject+'-'+base;
  const seen=new Set();
  for(const stage of expectedStages){
   const g=game(id),prior=Progress.ability(subject);
   const round=complete(g,Progress.beginRound(g));
   for(const qid of round.ids){
    assert.equal(IRT.itemAt(g.id,qid).stage,stage);
    assert(!seen.has(id+':'+qid));seen.add(id+':'+qid);
   }
   const model=Progress.ability(subject);
   assert.equal(model.n,seen.size);
   assert.ok(model.theta>prior.theta);
   assert.ok(model.uncertainty<prior.uncertainty);
   const mission=plan(catalog,{preferredSubject:subject}).missions[0];
   assert.equal(mission.subject,subject);
   id=mission.gameId;
  }
  assert.equal(seen.size,20);
  assert.equal(Progress.stageSelection(subject),base);
  assert.equal(Progress.ability(subject,'se').n,0);
 }
});
