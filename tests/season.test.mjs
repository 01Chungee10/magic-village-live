import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
 chapters,getChapter,getTask,free,solutions,limit,valid,ready,accepts,blank,select,
 describe,feedback,scope,subjectOf,itemId,fresh,restore,variantFor,finish
} from '../festival/season/engine.js?v=62';
import {schoolDay} from '../festival/rules.js?v=61';
import {recordTrace,readAll,ability,historyIndex,activityKind,storyFields} from '../platform/trace.js?v=62';
import {preview} from '../review/import.js?v=62';

const tasks=[];
for(const {number:n,missions} of chapters)for(const [i,m] of missions.entries()){
 for(const g of [0,1,2])for(const v of [0,1]){
  const t=getTask(n,i,g,v);
  tasks.push({n,i,g,v,t,m,id:itemId(n,i,g,v,t)});
 }
}
const range=n=>Array.from({length:n},(_,i)=>i);
const copy=x=>JSON.parse(JSON.stringify(x));
const answer=t=>free(t)?range(limit(t)).map(i=>i%t.options.length):solutions(t)[0].slice();
const sorted=a=>[...a].sort((x,y)=>x-y);
const text=s=>typeof s==='string'&&s.trim().length>0;
function play(t,p){
 let a=blank(t);
 if(t.mode==='assign'){
  for(const [i,bin] of p.entries())for(let j=0;j<=bin;j++)a=select(t,a,i);
 }else for(const i of p)a=select(t,a,i);
 return a;
}

test('Five chapters offer six buildings, three stages and two distinct scenes with unique IDs',()=>{
 assert.deepEqual(chapters.map(x=>x.number),[2,3,4,5,6]);
 for(const c of chapters){
  assert.equal(getChapter(c.number),c);
  assert.equal(c.missions.length,6);
  assert.ok([c.title,c.intro,c.outro].every(text));
 }
 assert.equal(new Set(tasks.map(x=>x.id)).size,180);
 assert.deepEqual([...new Set(tasks.map(x=>x.t.mode))].sort(),['assign','build','choose','design','order','pick']);
 for(const {n,i,g,v,t,m,id} of tasks){
  assert.deepEqual(t,getTask(n,i,g,v),id);
  if(v)assert.notEqual(t.clue,getTask(n,i,g,0).clue,id);
  assert.ok([m.title,t.prompt,t.clue,t.hint,t.explain,t.product].every(text),id);
  assert.ok(t.prompt.length<=52&&t.clue.length<=90&&t.product.length<=14,id);
  assert.ok(t.options.length>=2&&t.options.length<=8,id);
  assert.equal(new Set(t.options.map(o=>JSON.stringify(o))).size,t.options.length,id);
  const cards=(list,maxDetail)=>list.every(o=>text(o.icon)&&text(o.label)&&o.label.length<=14&&
   (o.detail===undefined||text(o.detail)&&o.detail.length<=maxDetail));
  assert.ok(cards(t.options,26),id);
  if(t.scene)assert.ok(t.scene.length>=1&&t.scene.length<=6&&cards(t.scene,32),id);
  if(t.slots)assert.equal(t.slots.length,limit(t),id);
  if(t.values)assert.equal(t.values.length,t.options.length,id);
  if(t.mode==='assign')assert.ok(t.bins.length>=2&&t.bins.length<=4&&t.bins.every(text),id);
  if(t.mode==='design')assert.ok(t.size>=2&&t.size<=6,id);
  if(t.mode==='choose'||t.outcomes){
   assert.equal(t.outcomes.length,t.options.length,id);
   assert.ok(t.outcomes.every(text),id);
  }
  if(t.familyPicks){
   assert.equal(t.familyPicks.length,t.options.length,id);
   for(const picks of t.familyPicks){
    assert.ok(picks.length>0&&picks.every(k=>t.scene[k]),id);
    assert.equal(new Set(picks).size,picks.length,id);
   }
  }
  assert.equal(free(t),solutions(t).length===0,id);
  for(const p of solutions(t)){
   assert.ok(accepts(t,p),id);
   assert.deepEqual(play(t,p),p,id);
   assert.ok(text(describe(t,p)),id);
  }
 }
});

// Enumerate every subset, every placement in bins, and every full sequence.
// This covers reversed picks, repeated designs, and orders with duplicate cards.
function* candidates(t){
 const n=t.options.length;
 if(t.mode==='pick'){
  for(let mask=1;mask<2**n;mask++)yield range(n).filter(i=>mask&(1<<i)).reverse();
  return;
 }
 const base=t.mode==='assign'?t.bins.length:n;
 const places=range(limit(t));
 for(let k=0;k<base**places.length;k++)yield places.map(j=>Math.floor(k/base**j)%base);
}
test('All complete choices match the declared rules, including alternative answers and free creations',ctx=>{
 let checked=0;
 for(const {t,id} of tasks){
  const key=p=>(t.mode==='pick'||t.unordered?sorted(p):p).join(',');
  const expected=new Set(solutions(t).map(key));
  const found=new Set();
  let right=0,wrong=0;
  for(const p of candidates(t)){
   checked++;
   const ok=accepts(t,p);
   assert.equal(ok,free(t)||expected.has(key(p)),id+' '+p);
   if(ok){
    right++;
    if(!free(t))found.add(key(p));
    assert.deepEqual(play(t,p),p,id);
   }else if(ready(t,p)){
    if(!wrong++)assert.ok(text(feedback(t,p)),id);
   }
  }
  assert.deepEqual(found,expected,id);
  assert.ok(right>0&&(free(t)?wrong===0:wrong>0),id);
 }
 ctx.diagnostic(checked+' candidate responses across '+tasks.length+' tasks');
});

test('Academy answers follow the actual sums, remainders, bridge and wreath constraints',()=>{
 const totals={2:[5,4,9,8,14-3,16-2],3:[4,5,6,7],6:[5,4,11,11-3,16,16-2]};
 for(const {n,i,g,v,t,id} of tasks){
  if(i!==2||!totals[n])continue;
  for(const p of candidates(t)){
   let ok;
   if(n===3&&g===2&&!v){
    const [a,b,c,d]=p.map(x=>x+2);
    ok=a+b===8&&c+d===8&&Math.min(a,b)!==Math.min(c,d);
   }else if(n===3&&g===2){
    const flowers=[1,2,3,4,6,8].filter((_,i)=>p[i]===0);
    ok=flowers.length===3&&flowers.reduce((s,x)=>s+x,0)===12;
   }else{
    const sizes=p.map(x=>t.values[x]);
    ok=sizes.reduce((s,x)=>s+x,0)===totals[n][2*g+v];
    if(n===3&&g===1&&!v)ok&&=sizes[0]!==sizes[1];
    if(n===6&&g===2&&!v)ok&&=sizes.includes(5);
   }
   assert.equal(accepts(t,p),ok,id+' '+p);
  }
 }
});

test('Incomplete, repeated, malformed and out-of-range input cannot finish a task',()=>{
 for(const {t,id} of tasks){
  const empty=blank(t),p=answer(t);
  assert.ok(valid(t,empty)&&!ready(t,empty),id);
  assert.ok(!accepts(t,empty)&&!accepts(t,p.slice(0,-1)),id);
  for(const i of [-2,1.5,null,'0',false,t.options.length]){
   assert.deepEqual(select(t,empty,i),empty,id);
  }
  for(const bad of [null,{},'0',[-2],[0.5],['0'],[null],[false],[...p,99],Array(limit(t)+1).fill(0)]){
   assert.equal(valid(t,bad),false,id);
   assert.equal(accepts(t,bad),false,id);
  }
  if(t.mode==='pick'||t.mode==='order'){
   assert.equal(valid(t,[0,0]),false,id);
   assert.deepEqual(select(t,select(t,empty,0),0),empty,id);
  }
  if(t.mode==='assign'){
   assert.equal(valid(t,[t.bins.length,...p.slice(1)]),false,id);
   assert.equal(ready(t,[-1,...p.slice(1)]),false,id);
  }
  const s={run:fresh(t,0,'incomplete'),keeps:[]};
  assert.equal(finish(s,t,10),false,id);
  assert.equal(s.keeps.length,0,id);
 }
});

const reload=(s,n,i,g)=>restore(copy({...s,version:1}),n,i,g);
test('Profile, stage and room keys are isolated. Mid-play and completed states survive reload',()=>{
 const saves=new Map();
 for(const who of ['tae','se'])for(const {n,i,g,v,t,id} of tasks){
  const key=scope(who,g,n,i),s=restore(saves.get(key),n,i,g);
  const day=21000+v;
  assert.equal(variantFor(s,day),v,id);
  s.run=fresh(t,v,who+'-'+id);
  assert.deepEqual(sorted(s.run.order),range(t.options.length),id);
  if(t.shuffle===false)assert.deepEqual(s.run.order,range(t.options.length),id);
  s.run.p=select(t,s.run.p,0);
  assert.deepEqual(reload(s,n,i,g),s,id);
  assert.equal(variantFor(s,day+30),v,id);
  s.run.p=play(t,answer(t));
  assert.equal(finish(s,t,day),true,id);
  assert.equal(s.review.solo,!free(t),id);
  assert.equal(s.review.due,day+(v&&!free(t)?3:1),id);
  assert.equal(variantFor(s,day),v,id);
  assert.equal(variantFor(s,s.review.due),1-v,id);
  assert.equal(s.keeps.length,v+1,id);
  const saved=copy({...s,version:1});
  assert.equal(finish(s,t,day),false,id);
  assert.deepEqual(restore(saved,n,i,g),s,id);
  saves.set(key,saved);
 }
 assert.equal(saves.size,180);
 for(const who of ['tae','se'])for(const {n,i,g,v,id} of tasks)if(v){
  assert.equal(saves.get(scope(who,g,n,i)).run.session,who+'-'+id);
 }
});

test('Korean midnight changes the review scene. Hints and retries delay independent recall',()=>{
 const start=schoolDay(Date.parse('2026-12-15T23:59:59+09:00'));
 const next=schoolDay(Date.parse('2026-12-16T00:00:00+09:00'));
 assert.equal(next,start+1);
 for(const patch of [{hinted:true},{tries:1}]){
  const s=restore(null,2,0,1);
  for(const [day,delay] of [[start,1],[next,1],[next+1,3],[next+4,7]]){
   const v=variantFor(s,day),t=getTask(2,0,1,v);
   s.run={...fresh(t,v,'test'),p:answer(t),...(day===start?patch:{})};
   assert.equal(finish(s,t,day),true);
   assert.equal(s.review.solo,day!==start);
   assert.equal(s.review.due,day+delay);
  }
  assert.equal(s.keeps.length,2);
 }
});

test('Restore filters corrupt saves, unsupported versions, dangling reviews and forged completions',()=>{
 const t=getTask(2,0,0,0),r=fresh(t,0,'session');
 const load=raw=>restore(raw,2,0,0);
 const clean=load(null),review={day:10,due:11,level:1,variant:0,solo:true};
 assert.deepEqual(load({version:2,run:r}),clean);
 assert.deepEqual(load({version:1,done:true,review,keeps:[null,{v:0,p:[99]},{v:2,p:answer(t)}]}),clean);
 for(const patch of [{v:2},{p:[9]},{p:['0']},{session:'<bad>'},{tries:-1},{shownAt:Infinity},
  {order:[]},{order:r.order.map(()=>0)},{solved:true},{hinted:1},{solved:true,p:[0,1]}]){
  assert.deepEqual(load({version:1,run:{...r,...patch}}),clean,JSON.stringify(patch));
 }
 const s=load({version:1,keeps:[{v:0,p:answer(t),label:'other'}],review:{...review,due:9},run:{...r,notice:'other'}});
 assert.deepEqual(s.keeps,[{v:0,p:answer(t)}]);
 assert.equal(s.review,null);
 assert.equal(s.run.notice,'');
});

const store=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 get length(){return store.size},key:i=>[...store.keys()][i],
 getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)
}});
const who='se';
const check=(rows,existing=[])=>preview(JSON.stringify(rows),who,existing);
function log({m,t,id},p,event='answer'){
 const hint=event==='hint';
 return recordTrace({who,source:'season',subject:subjectOf(m),skill:m.title,itemId:id,
  session:'sample',event,practice:true,b:null,c:0,prompt:t.prompt,context:t.clue,
  correct:hint||free(t)?null:accepts(t,p),selection:hint?null:p,
  response:hint?'':describe(t,p),options:t.options.map(o=>o.label)});
}

test('Mixed story, scored, family and festival records round-trip without cross-profile or IRT leakage',async()=>{
 store.clear();
 recordTrace({who,source:'post',subject:'math',itemId:'post-family-make',event:'answer',practice:true,correct:null});
 recordTrace({who,source:'festival',subject:'life',itemId:'festival-closet-0-0',event:'answer',
  practice:true,correct:null,artwork:[0,1,0,1,0,1]});
 recordTrace({who,source:'festival',subject:'math',itemId:'festival-academy-1-0',event:'answer',
  b:0,c:.2,correct:true,artwork:[5,3,3]});
 for(const task of tasks){
  const {t,id,n,i,g,v}=task,p=answer(t);
  const row=log(task,p);
  assert.ok(row.saved&&row.practice&&!row.independent,id);
  assert.deepEqual(storyFields(row),{n,i,g,v,mode:t.mode,creative:free(t)},id);
  assert.equal(row.correct,free(t)?null:true,id);
  assert.equal(activityKind(row),free(t)?(t.mode==='choose'?'choice':'creation'):'',id);
  if(free(t))assert.equal(row.attempt,null,id);
  assert.deepEqual([row.expected,row.uncertainty,row.thetaBefore,row.thetaAfter],[null,null,null,null],id);
 }
 const sample=tasks[0],wrong=[sample.t.options.findIndex((_,i)=>!accepts(sample.t,[i]))];
 assert.equal(log(sample,wrong).correct,false);
 assert.equal(log(sample,null,'hint').correct,null);
 assert.equal(log(sample,answer(sample.t),'retry').assisted,true);
 const rows=await readAll(who);
 assert.equal(rows.length,186);
 assert.equal((await readAll('tae')).length,0);
 const restored=check(rows).rows;
 assert.equal(restored.length,rows.length);
 assert.deepEqual(check(restored).rows,restored);
 assert.equal(check(restored,restored).skipped,rows.length);
 assert.equal(check([...rows,...rows]).skipped,rows.length);
 assert.throws(()=>preview(JSON.stringify(rows),'tae',[]));
 store.clear();
 for(const row of restored)store.set('mv-trace-row-v1:'+row.id,JSON.stringify(row));
 const reread=await readAll(who);
 const byId=a=>a.slice().sort((x,y)=>x.id.localeCompare(y.id));
 assert.deepEqual(byId(reread),byId(rows));
 for(const subject of new Set(tasks.map(x=>subjectOf(x.m)))){
  assert.equal(ability(who,'season',subject).n,0);
  assert.deepEqual(historyIndex(who,'season',subject),{});
 }
 assert.equal(ability(who,'festival','math').n,1);
 assert.equal(ability(who,'post','math').n,0);
 assert.equal(ability('tae','festival','math').n,0);
});

test('Preview rejects mismatched selections, subjects, scores and malformed story rows before merging',()=>{
 store.clear();
 const row=log(tasks[0],answer(tasks[0].t));
 const flag=tasks.find(x=>x.t.mode==='design'),art=log(flag,answer(flag.t));
 const hint=log(tasks[0],null,'hint');
 const before=new Map(store);
 for(const patch of [{itemId:'story-7-0-0-0-pick'},{itemId:'story-2-0-0-0-build'},
  {subject:'science'},{mode:'festival'},{practice:false},{correct:null},{correct:false},{independent:true},
  {b:0},{c:.1},{selection:undefined},{selection:[]},{selection:[-1]},{selection:[0,0]},
  {selection:[null]},{selection:[99]},{artwork:[1]},{who:'tae'}]){
  assert.throws(()=>check([art,{...row,...patch}]),undefined,JSON.stringify(patch));
 }
 assert.throws(()=>check([{...art,correct:true}]));
 assert.throws(()=>check([{...art,selection:art.selection.slice(1)}]));
 assert.throws(()=>check([{...hint,selection:[0]}]));
 assert.throws(()=>recordTrace({...row,practice:false}));
 assert.throws(()=>recordTrace({...art,correct:true}));
 assert.deepEqual(store,before);
});
