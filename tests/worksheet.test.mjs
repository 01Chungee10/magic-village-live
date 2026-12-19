import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nodes,subjects,fresh} from '../early/path.js?v=65';
import {pickJourney,journeyPlan} from '../early/adaptive.js';
import {recordTrace} from '../platform/trace.js?v=60';
import {earlyItem,posterior,informationGain,rank,probability} from '../platform/route-irt.js?v=60';
import {printItem,copy,paperAnswer,numeral} from '../early/paper.js';

test('Printed prompts, clues and explanations preserve the question keys and shuffled replies',()=>{
 let count=0;
 for(const [k,n] of Object.entries(nodes))for(const [i,q] of n.items.entries()){
  const id=k+':'+i, printed=printItem(k,i,q);
  assert.ok(copy[id],id);
  for(const field of ['q','hint','why'])assert.ok(printed[field].trim(),id);
  for(const field of ['hint','why'])assert.notEqual(printed[field],q[field],id);
  assert.notEqual(printed.hint,printed.why,id);
  if(printed.lead)assert.ok(printed.text&&!printed.text.includes('|'),id);
  for(const key of ['pick','order','choices','art','answer'])assert.equal(printed[key],q[key],id);
  if(q.answer!=null)assert.equal(paperAnswer(printed,{}),String(q.answer),id);
  else {
   const options=(q.choices||q.order).map((_,i)=>i).reverse();
   const result=paperAnswer(printed,{options});
   for(const j of options)assert.equal(result.includes(numeral(j)),options[j]<(q.pick||q.order?.length||1),id);
  }
  count++;
 }
 assert.equal(count,522);
 assert.equal(Object.keys(copy).length,count);
});

test('Information agrees with explicitly recalculating the variance after both possible responses',()=>{
 const first=[{b:.3,c:.25,correct:true},{b:1,c:0,correct:false},{b:0,c:0,correct:true}];
 const belief=posterior(first);
 for(const item of [{b:-2,c:0},{b:.6,c:.25},{b:1.3,c:.5}]){
  const p=belief.grid.reduce((sum,[t,w])=>sum+w*probability(t,item),0);
  const after=correct=>posterior([...first,{...item,correct}]).variance;
  const expected=1-(p*after(true)+(1-p)*after(false))/belief.variance;
  assert.ok(Math.abs(informationGain(belief,item)-expected)<1e-10);
 }
 const options=[{b:belief.theta-Math.log(1.5),c:.25},{b:belief.theta-Math.log(7/3),c:0}];
 assert.ok(Math.abs(probability(belief.theta,options[0])-.7)<1e-10);
 assert.ok(Math.abs(probability(belief.theta,options[1])-.7)<1e-10);
 assert.equal(rank(belief,options,{},.7,belief),options[1]);
});

test('A three-item checkpoint preserves both independent evidence and the need for support',t=>{
 const db=new Map(), old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  get length(){return db.size},key:i=>[...db.keys()][i],getItem:k=>db.get(k)??null,
  setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)
 }});
 t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage});
 let tick=1700000000000;
 t.mock.method(Date,'now',()=>tick++);
 const math=subjects.find(s=>s.id==='ma'),state=fresh('tae');
 for(const assisted of [false,true]){
  db.clear();
  let r=null,last;
  const visited=new Set();
  for(let i=0;i<4;i++){
   const prior=r;
   r=pickJourney('tae',math,2,state,prior);
   const meta=earlyItem(r.key,nodes[r.key],r.queue[0]);
   assert.ok(!visited.has(meta.itemId));
   visited.add(meta.itemId);
   if(i===3){
    assert.equal(r.continuous,true);
    assert.equal(r.blocks,1);
    assert.equal(r.past.length,0);
    assert.notEqual(prior.session,r.session);
    assert.equal(r.key,last.key);
    assert.equal(r.reason,'support');
    assert.ok(meta.b<last.b);
    assert.equal(journeyPlan('tae',math,2).n,assisted?2:3);
    break;
   }
   r.continuous=true;
   const row={who:'tae',source:'early',subject:'math',session:r.session,...meta};
   if(assisted&&i===2)recordTrace({...row,event:'hint'});
   recordTrace({...row,event:'answer',correct:i<2||assisted,assisted:i===2&&assisted});
   r.feedback={solo:i<2,ok:i<2||assisted};
   last=meta;
  }
 }
});
