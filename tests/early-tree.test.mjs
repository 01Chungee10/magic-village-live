import test from 'node:test';
import assert from 'node:assert/strict';
import {
  subjects, paths, ids, grades, roles, groups, edges, nodes, subjectOf, keyOf, before, after,
  fresh, restore, day, recordKey, mode, mix, correct, prepare, begin, submit, advance, finish, nextKey, links
} from '../early/path.js';
import {beyond} from '../early/beyond.js';

const keys = Object.keys(nodes);
const items = keys.flatMap(k => nodes[k].items);
const today = day(Date.parse('2026-12-14T08:00:00+09:00'));
const copy = obj => JSON.parse(JSON.stringify(obj));
const math = subjects.find(s => s.id === 'ma');
const range = n => Array.from({length:n}, (_,i) => i);
const cards = item => item.order ?? item.choices ?? [];
const distinct = list => new Set(list).size;
const text = (s, max, where) => {
  assert.equal(typeof s, 'string', where);
  assert.ok(s.trim().length && Array.from(s).length <= max, where + ' ' + s);
  assert.doesNotMatch(s, /<\/?[a-z][^>]*>/i, where);
};

test('six banks expose 29 distinct routes, each with three stages and six lesson roles', () => {
  assert.deepEqual(grades, ['유치','초1','초2']);
  assert.equal(distinct(roles), 6);
  assert.deepEqual(Object.fromEntries(subjects.map(s => [s.id, s.paths.length])), {ma:12, kr:5, lf:5, en:4, hj:3});
  assert.equal(paths.length, 29);
  assert.equal(distinct(paths.map(p=>p.id)), 29);
  assert.equal(keys.length, 87);
  assert.equal(items.length, 522);
  assert.equal(distinct(items.map(q => q.q.normalize('NFC').replace(/\s+/g,' ').trim())), 522);
  assert.deepEqual(Object.keys(groups).sort(), math.paths.map(p=>p.id).sort());
  for (const s of subjects) for (const p of s.paths) {
    assert.equal(subjectOf(p), s);
    assert.equal(ids[p.id], p);
    assert.match(p.id, /^[a-z]{2}-[a-z-]+$/);
    text(p.title, 45, p.id);
    assert.equal(p.future.length, 4, p.id);
    p.future.forEach(t => text(t, 65, p.id));
    assert.equal(p.nodes.length, grades.length);
    for (const [g,n] of p.nodes.entries()) {
      const k = keyOf(p,g);
      assert.equal(nodes[k].p, p);
      assert.equal(nodes[k].g, g);
      text(n.title, 48, k);
      assert.equal(n.items.length, roles.length, k);
    }
  }
});

test('every prompt has one response contract and its own hint and rationale', () => {
  const totals = {one:0, multi:0, order:0, number:0};
  for (const k of keys) for (const [i,q] of nodes[k].items.entries()) {
    const tag = k + '/' + i;
    text(q.q,46,tag);
    text(q.hint,42,tag);
    text(q.why,54,tag);
    if (q.text !== undefined) {
      text(q.text,72,tag);
      assert.ok(q.text.split('\n').length<=2,tag);
    }
    assert.equal(['order','choices','answer'].filter(a=>Object.hasOwn(q,a)).length,1,tag);
    if (q.pick !== undefined) {
      assert.equal(q.pick,2,tag);
      assert.equal(q.choices?.length,4,tag);
    }
    const kind = mode(q);
    totals[kind]++;
    if ('answer' in q) {
      assert.equal(kind,'number');
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 99999,tag);
    } else {
      const c = cards(q);
      assert.ok(Array.isArray(c) && c.length >= (q.order ? 3 : 2) && c.length <= 4,tag);
      assert.equal(distinct(c.map(v=>v.trim())), c.length,tag);
      c.forEach(v=>text(v, q.order ? 12 : 18, tag));
    }
  }
  assert.equal(Object.values(totals).reduce((a,b)=>a+b,0),522);
  assert.ok(Object.values(totals).every(n=>n>0));
});

test('quantity pictures, patterns, rulers, clocks and graphs have valid drawing inputs', () => {
  const pictures = new Set('cat bunny fox owl squirrel bear whale penguin butterfly star moon heart flower leaf book letter chest clock strawberry cherry tree crown crystal circle square triangle ?'.split(' '));
  const kinds = new Set();
  for (const item of items) {
    for (const label of cards(item)) if (label.startsWith('@')) assert.ok(pictures.has(label.slice(1)),item.q);
    if (!item.art) continue;
    const [k,...a] = item.art;
    const within = (v,lo,hi) => Number.isInteger(v) && v>=lo && v<=hi;
    assert.ok(a.length,item.q);
    if (k==='clock') {
      assert.ok(a.length===2 && within(a[0],1,12) && within(a[1],0,59),item.q);
    } else if (k==='ruler') {
      assert.ok(a.length===2 && within(a[0],0,9) && within(a[1],1,10) && a[0]<a[1],item.q);
    } else if (k==='chart') {
      assert.ok(a.length>=4 && a.length%2===0,item.q);
      a.forEach((v,i)=>i%2 ? assert.ok(within(v,0,20),item.q) : text(v,16,item.q));
    } else if (k==='pattern') {
      assert.ok(a.every(v=>pictures.has(v)),item.q);
    } else {
      assert.ok(pictures.has(k) && a.length<=5 && a.every(v=>within(v,1,20)),item.q);
      assert.ok(a.reduce((a,b)=>a+b,0)<=20,item.q);
    }
    kinds.add(['pattern','ruler','chart','clock'].includes(k) ? k : 'sets');
  }
  assert.deepEqual([...kinds].sort(),['chart','clock','pattern','ruler','sets']);
});

test('87 different off-screen invitations match the path and stage keys exactly', () => {
  assert.deepEqual(Object.keys(beyond).sort(),Object.keys(ids).sort());
  const prompts = keys.map(k => {
    const {p,g,items} = nodes[k];
    assert.equal(beyond[p.id].length,grades.length,k);
    const prompt = beyond[p.id][g];
    text(prompt,100,k);
    assert.ok(!items.some(q=>[q.q,q.text,q.hint,q.why].includes(prompt)),k);
    return prompt.trim();
  });
  assert.equal(distinct(prompts),87);
});

test('prerequisites and successors agree in both directions and form an acyclic graph', () => {
  for (const [id,dependencies] of Object.entries(edges)) {
    assert.ok(ids[id] && dependencies.every(p=>ids[p]),id);
    assert.equal(distinct(dependencies),dependencies.length,id);
  }
  const visited = new Set(), active = new Set();
  function visit(k) {
    if (visited.has(k)) return;
    assert.ok(!active.has(k),'cycle at '+k);
    active.add(k);
    const {p,g} = nodes[k];
    const prev = before(p,g), next = after(p,g);
    assert.equal(distinct(prev),prev.length,k);
    assert.equal(distinct(next),next.length,k);
    if (g>0) assert.ok(prev.includes(keyOf(p,g-1)),k);
    if (g<2) assert.ok(next.includes(keyOf(p,g+1)),k);
    for (const n of prev) {
      assert.ok(Object.hasOwn(nodes,n),n);
      const branch = nodes[n];
      assert.ok(branch.g<=g && after(branch.p,branch.g).includes(k),k+' after '+n);
      visit(n);
    }
    for (const n of next) {
      assert.ok(Object.hasOwn(nodes,n),n);
      assert.ok(before(nodes[n].p,nodes[n].g).includes(k),k+' before '+n);
    }
    active.delete(k);
    visited.add(k);
  }
  keys.forEach(visit);
  assert.equal(visited.size,87);
});

test('shuffling permutes the card indices, never the stored answer keys', () => {
  for (const n of [0,1,2,3,4]) {
    assert.deepEqual(mix(n,()=>0.999999), range(n));
    const shuffled = mix(n,()=>0);
    if (n>1) assert.notDeepEqual(shuffled,range(n));
    assert.deepEqual([...shuffled].sort(),range(n));
  }
  for (const q of items) {
    const raw = copy(q), r = prepare({},q);
    assert.deepEqual(r.options.slice().sort(),range(cards(q).length),q.q);
    assert.deepEqual(q,raw);
    if (q.order) assert.notDeepEqual(r.options,range(q.order.length),q.q);
    if (mode(q)==='one') {
      for(const i of r.options) assert.equal(correct(q,[i],''),i===0,q.q);
      for(const invalid of [[],[0,1],[-1],['0'],[0,0],[r.options.length]]) assert.equal(correct(q,invalid,''),false);
    }
  }
});

function* arrangements(values) {
  if (!values.length) {yield []; return}
  for (const head of values) for (const tail of arrangements(values.filter(v=>v!==head))) yield [head,...tail];
}

test('ordering accepts only the authored order across every possible ordering', () => {
  for (const q of items.filter(q=>q.order)) {
    const seq = range(q.order.length);
    for (const order of arrangements(seq)) assert.equal(correct(q,order,''),order.join()===seq.join(),q.q);
    for (const invalid of [seq.slice(1),seq.concat(0),seq.map(()=>0)]) assert.equal(correct(q,invalid,''),false,q.q);
  }
});

test('multi-select accepts both key orders and rejects partial, repeated and wrong pairs', () => {
  for (const q of items.filter(q=>q.pick)) {
    for (const a of range(q.choices.length)) for (const b of range(q.choices.length)) {
      assert.equal(correct(q,[a,b],''), (a===0 && b===1)||(a===1 && b===0),q.q);
    }
    for(const sel of [[],[0],[1],[1,0,2],[0,-1],['1',0]]) assert.equal(correct(q,sel,''),false);
  }
});

test('number answers require one to five decimal digits with the right value', () => {
  for (const q of [...items.filter(q=>'answer' in q),{answer:0},{answer:99999}]) {
    assert.equal(correct(q,[],String(q.answer)),true);
    for (const bad of ['', ' ', '-1', '1.0', '1e2', '100000','000000', String(q.answer+1), String(q.answer)+' ']) {
      assert.equal(correct(q,[],bad),false,q.q);
    }
  }
});

function choose(r,item,ok=true) {
  if (mode(item)==='number') r.digits=String(item.answer+(ok?0:1));
  else {
    const required=item.order?.length ?? item.pick ?? 1;
    r.selected=range(required);
    if(!ok) {
      if(item.order) r.selected.reverse();
      else r.selected[0]=item.choices.length-1;
    }
  }
}
function solve(r,node) {
  const q=node.items[r.queue[r.i]];
  choose(r,q);
  assert.equal(submit(r,q),'ok',q.q);
}
function complete(k,r,prior={},date=today) {
  const n=nodes[k];
  // Bound the loop so duplicate scaffold insertion fails promptly.
  for(let i=0;i<4;i++){
    if(!r.feedback) solve(r,n);
    if(advance(r,n)) return finish(r,prior,date);
  }
  assert.fail('non-terminating queue '+k);
}

test('all 87 paths reserve the original recall item for delayed recall and use KST +1, +3, +7 intervals', () => {
  const midnight=Date.parse('2026-12-15T00:00:00+09:00');
  assert.equal(day(midnight-1),today);
  assert.equal(day(midnight),today+1);
  for (const k of keys) {
    const n=nodes[k], run=begin(k,{},today);
    assert.deepEqual(run.queue,n.g===0?[0,1,2]:[1,2]);
    assert.equal(advance(run,n),false);
    let record=complete(k,run);
    assert.equal(record.level,2);
    assert.equal(record.due,today+1);
    assert.equal(record.independent,run.queue.length);
    assert.equal(record.seen.includes(3),false);
    const earlyRun=begin(k,record,today);
    assert.equal(earlyRun.review,false);
    const early=complete(k,earlyRun,record,today);
    assert.equal(early.level,2);
    assert.equal(early.due,record.due);
    assert.equal(early.reviews,0);
    for (const [i,gap] of [3,7,7].entries()) {
      const date=record.due;
      const check=begin(k,record,date);
      assert.equal(check.review,true);
      assert.deepEqual(check.queue,[3,[5,1,2][i]]);
      record=complete(k,check,record,date);
      assert.equal(record.level,3);
      assert.equal(record.rounds,i+2);
      assert.equal(record.reviews,i+1);
      assert.equal(record.due,date+gap);
      assert.equal(record.independent,2);
      assert.ok(record.seen.includes(3));
    }
  }
});

test('asking for a hint inserts one scaffold and never counts as independent mastery', () => {
  const k='ma-add-2', n=nodes[k], r=begin(k,{},today);
  r.hint=true;
  solve(r,n);
  assert.deepEqual(r.feedback,{ok:true,solo:false});
  assert.deepEqual(r.queue,[1,0,2]);
  assert.equal(advance(r,n),false);
  assert.equal(r.hint,false);
  assert.equal(r.tries,0);
  assert.equal(r.queue[r.i],0);
  solve(r,n);
  assert.equal(advance(r,n),false);
  r.hint=true;
  solve(r,n);
  assert.deepEqual(r.queue,[1,0,2]);
  const history=complete(k,r);
  assert.deepEqual(history.trouble,[1,2]);
  assert.equal(history.level,1);
  assert.equal(history.due,today+1);
  assert.deepEqual(begin(k,history,today+1).queue,[4,1,5]);
});

test('a first error offers retry, a second explains; corrected retries still need a scaffold', () => {
  for (const corrected of [true,false]) {
    const k='ma-count-1', n=nodes[k], r=begin(k,{},today), item=n.items[r.queue[0]];
    choose(r,item,false);
    assert.equal(submit(r,item),'retry');
    assert.equal(r.hint,true);
    assert.equal(r.tries,1);
    assert.equal(r.feedback,null);
    assert.deepEqual(r.results,[]);
    assert.equal(advance(r,n),false);
    choose(r,item,corrected);
    assert.equal(submit(r,item),corrected?'ok':'explain');
    assert.deepEqual(r.queue,[1,0,2]);
    assert.deepEqual(r.results,[{stage:1,solo:false,ok:corrected}]);
    const saved=copy(r);
    submit(r,item);
    assert.deepEqual(r,saved,'double submit must not record a duplicate answer');
    const report=complete(k,r);
    assert.equal(report.independent,2);
    assert.equal(report.level,1);
    assert.deepEqual(report.trouble,[1]);
  }
});

test('help during a review resets the spacing cycle; isolated practice stays on its own item', () => {
  const k='ma-add-1', n=nodes[k];
  const prior=complete(k,begin(k,{},today));
  const flower=complete(k,begin(k,prior,prior.due),prior,prior.due);
  const review=begin(k,flower,flower.due);
  review.hint=true;
  solve(review,n);
  assert.deepEqual(review.queue,[3,4,1]);
  const reset=complete(k,review,flower,flower.due);
  assert.equal(reset.level,1);
  assert.equal(reset.reviews,0);
  assert.equal(reset.due,flower.due+1);
  const practice=prepare({queue:[2],i:0,practice:true,results:[]},n.items[2]);
  practice.hint=true;
  solve(practice,n);
  assert.deepEqual(practice.queue,[2]);
  assert.equal(advance(practice,n),true);
});

test('resume restores answer, shuffle, marks, assisted retry and feedback without regrading', () => {
  for (const k of ['ma-count-0','ma-count-1','ma-compare-1']) {
    const n=nodes[k], profile=fresh('tae');
    profile.grade=n.g;profile.last=k;
    let r=profile.runs[k]=begin(k,{},today);
    const item=n.items[r.queue[0]];
    if (item.art) r.marked=[0];
    choose(r,item,false);
    assert.equal(submit(r,item),'retry');
    const recovered=restore(copy(profile),'tae');
    assert.deepEqual(recovered,profile);
    r=recovered.runs[k];
    solve(r,n);
    const reloaded=restore(copy(recovered),'tae');
    assert.deepEqual(reloaded,recovered);
    assert.equal(reloaded.runs[k].results.length,1);
    assert.equal(reloaded.runs[k].results[0].solo,false);
    submit(reloaded.runs[k],item);
    assert.deepEqual(reloaded,recovered);
    assert.equal(advance(reloaded.runs[k],n),false);
    assert.deepEqual(reloaded.runs[k].marked,[]);
    assert.equal(reloaded.runs[k].digits,'');
    assert.deepEqual(reloaded.runs[k].selected,[]);
  }
});

test('unknown versions, foreign keys, broken queues and invalid progress are discarded', () => {
  assert.deepEqual(restore(null,'se'),fresh('se'));
  assert.deepEqual(restore({v:75,grade:1},'se'),fresh('se'));
  const k='ma-box-0', bad=begin(k,{},today);
  for (const patch of [{queue:[]},{queue:[0,1,1]},{queue:[6]},{queue:[-1]},{i:3},{i:-1},{results:[{}]},{selected:null}]) {
    const raw={v:1,grade:8,subject:'unknown',last:k,runs:{[k]:{...bad,...patch},orphan:bad},
      progress:{[k]:{level:4,rounds:1,due:today},orphan:{level:2,rounds:1,due:today}}};
    assert.deepEqual(restore(raw,'se'),fresh('se'));
  }
});

test('two learners keep separate keys, starting grades, active rounds and progress', () => {
  const tae=fresh('tae'),se=fresh('se'), k='ma-count-1', store=new Map();
  assert.notEqual(recordKey('se'),recordKey('tae'));
  assert.equal(tae.grade,2);assert.equal(se.grade,0);
  tae.progress[k]=complete(k,begin(k,{},today));
  se.last=k;se.grade=1;se.runs[k]=begin(k,{},today);
  assert.equal(se.progress[k],undefined);
  assert.equal(tae.runs[k],undefined);
  for(const [name,s] of [['tae',tae],['se',se]])store.set(recordKey(name),JSON.stringify(s));
  const read=name=>restore(JSON.parse(store.get(recordKey(name))),name);
  assert.deepEqual(read('se'),se);
  assert.deepEqual(read('tae'),tae);
  const updated=read('se');
  updated.runs[k].hint=true;
  store.set(recordKey('se'),JSON.stringify(updated));
  assert.deepEqual(read('tae'),tae);
  assert.equal(read('se').runs[k].hint,true);
});

test('recommendations prefer an unfinished session, then the oldest due item, then eligible new ideas', () => {
  const s=fresh('tae'), g=1, start='ma-count-1', second='ma-compare-1', active='ma-times-1';
  assert.equal(nextKey(s,math,g,today),start);
  s.progress[start]=complete(start,begin(start,{},today));
  assert.equal(nextKey(s,math,g,today),second);
  s.progress[second]={...s.progress[start],due:today-1};
  s.progress[start].due=today;
  assert.equal(nextKey(s,math,g,today),second);
  s.runs[start]=begin(start,s.progress[start],today);
  assert.equal(nextKey(s,math,g,today),start);
  s.runs[active]=begin(active,{},today);
  s.last=active;
  assert.equal(nextKey(s,math,g,today),active);
  const k='ma-add-1';
  s.progress[k]={level:1,rounds:1,due:today+1};
  assert.ok(links(k,s).includes('ma-split-1'));
  s.progress[k].level=2;
  assert.ok(links(k,s).includes('ma-add-2'));
  for (const key of keys) {
    const list=links(key,s);
    assert.ok(!list.includes(key) && list.length<=3 && list.every(id=>Object.hasOwn(nodes,id)));
    assert.equal(distinct(list),list.length);
  }
});

test('An old idle first-grade default advances once. Choices, unfinished items and completed progress survive',()=>{
 const idle={v:1,subject:'ma',grade:1,runs:{},progress:{},last:''};
 assert.equal(restore(idle,'tae').grade,2);
 assert.equal(restore(idle,'se').grade,1);
 assert.equal(restore({...idle,grade:0},'tae').grade,0);
 const selected={...fresh('tae'),grade:1};
 assert.deepEqual(restore(selected,'tae'),selected);
 const key='ma-count-1',runs={[key]:begin(key)};
 const paused=restore({...idle,runs,last:key},'tae');
 assert.equal(paused.grade,1);assert.deepEqual(paused.runs,runs);
 const progress={[key]:complete(key,begin(key,{},today))};
 const prior=restore({...idle,progress,completed:key},'tae');
 assert.equal(prior.grade,1);assert.deepEqual(prior.progress,progress);
});
