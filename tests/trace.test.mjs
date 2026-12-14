import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chance,earlyItem,estimate,probability,rank} from '../platform/route-irt.js';
import {ability,readAll,recordTrace} from '../platform/trace.js';
import {nodes,subjects,fresh,begin} from '../early/path.js';
import {pickJourney,keepJourney,resume} from '../early/adaptive.js';

const journal=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 get length(){return journal.size},key:i=>[...journal.keys()][i],
 getItem:k=>journal.get(k)??null,setItem:(k,v)=>journal.set(k,v),removeItem:k=>journal.delete(k)
}});
const sample={who:'se',source:'early',subject:'math',session:'mock',itemId:'sample',b:-.1,c:.25,shownAt:Date.now()-3000,
 skill:'수 세기',prompt:'별은 모두 몇 개일까?',response:'3',solution:'4',event:'answer',correct:false};

test('All early item locations and chance floors are finite, including multi-select, order and numeric',()=>{
 const set=new Set();
 for(const [k,n] of Object.entries(nodes))for(let i=0;i<n.items.length;i++){
  const q=n.items[i],item=earlyItem(k,n,i);
  assert.ok(Number.isFinite(item.b));assert.ok(Number.isFinite(probability(0,item)));
  assert.ok(probability(1,item)>probability(-1,item));set.add(item.itemId);
  assert.equal(item.c,q.answer!=null?0:q.order?1/[1,1,2,6,24][q.order.length]:q.pick?1/6:1/q.choices.length);
 }
 assert.equal(set.size,522);assert.equal(chance({answer:0}),0);
});
test('EAP is finite, shrinks uncertainty and updates difficulty in the expected direction',()=>{
 const data=correct=>Array.from({length:24},()=>({...sample,correct}));
 const up=estimate(data(true)),down=estimate(data(false)),none=estimate([]);
 assert.deepEqual(none,{n:0,theta:0,uncertainty:1.35});
 assert.ok(up.theta>0&&down.theta<0);
 assert.ok(up.uncertainty<none.uncertainty&&down.uncertainty<none.uncertainty);
 const pool=[-3,-2,-1,0,1,2,3].map(b=>({itemId:String(b),b,c:.25}));
 assert.ok(rank(up,pool).b>rank(down,pool).b);
 assert.ok(Number.isFinite(estimate([...data(true),...data(false)]).theta));
 assert.equal(estimate([{...sample,b:null}]).n,0);
});
test('Complete local journal survives repeated practice. Evidence is independent per child, subject and activity',async()=>{
 journal.clear();
 const first=recordTrace(sample);
 assert.ok(first.saved&&first.independent&&first.thetaAfter<first.thetaBefore&&first.ms>=3000);
 recordTrace({...sample,event:'hint'});
 for(let i=0;i<12;i++)recordTrace({...sample,event:'retry',correct:true,response:'4'});
 recordTrace({...sample,correct:true});
 recordTrace({...sample,itemId:'b',event:'hint'});
 recordTrace({...sample,itemId:'b',correct:true,assisted:true});
 recordTrace({...sample,itemId:'practice',practice:true,correct:true});
 recordTrace({...sample,itemId:'practice',correct:true});
 const model=ability('se','early','math');
 assert.equal(model.n,1);assert.equal(model.theta,first.thetaAfter);
 assert.equal(ability('se','early','korean').n,0);assert.equal(ability('se','garden','math').n,0);
 const other=recordTrace({...sample,who:'tae',correct:true});
 assert.ok(other.independent&&other.thetaAfter>0);
 const rows=await readAll('se');
 assert.equal(rows.length,19);assert.equal(new Set(rows.map(r=>r.id)).size,19);
 assert.equal(rows.filter(r=>r.independent).length,1);
 assert.equal(rows.filter(r=>r.event==='retry').length,12);
 assert.equal((await readAll('tae')).length,1);
 assert.ok(rows.every(r=>r.who==='se'));
 assert.equal((await readAll('se')).length,19);
});
test('All subjects and stages have three distinct adaptive slots even with paused lessons. Recall stays reserved',()=>{
 journal.clear();
 const state=fresh('tae');
 for(const key of Object.keys(nodes))state.runs[key]=begin(key);
 for(const s of subjects)for(const g of [0,1,2]){
  let r=null;
  const seen=new Set();
  for(let step=0;step<3;step++){
   r=pickJourney('tae',s,step?2:g,state,r);
   assert.ok(r&&[0,1,2,4,5].includes(r.queue[0])&&r.key.startsWith(s.id+'-'));
   assert.equal(r.grade,g);assert.equal(r.past.length,step);
   seen.add(r.key+':'+r.queue[0]);
   assert.ok(keepJourney('tae',s.id,r));
   r=resume('tae',s.id);assert.ok(r);
   r.feedback={solo:false,ok:false};
  }
  assert.equal(seen.size,3);
 }
});
