import test from 'node:test';
import assert from 'node:assert/strict';
import {arrange, card, houses, levels, label, repeat, response, schedule, validInput, wrong} from '../festival/rules.js';

const grades = [0, 1, 2];
const variants = [0, 1];
const range = n => Array.from({length:n}, (_, i) => i);
const selection = ids => ({pick:new Set(ids)});
const accepted = (q, run) => wrong(q, run) === '';
const signature = values => [...values].sort((a,b) => a-b).join(',');
function* subsets(ids) {
  for (let mask=0; mask<2**ids.length; mask++) yield ids.filter((_,i) => (mask & 2**i) !== 0);
}
function* sequences(options, max, prefix=[]) {
  yield prefix;
  if (prefix.length < max) {
    for (const x of options) yield* sequences(options, max, [...prefix, x]);
  }
}

test('Every building has three grades and two stable variation IDs with complete feedback', () => {
  assert.equal(houses.length,6);
  assert.equal(levels.length,3);
  const ids = new Set();
  const codes = ['post','library','academy','garden','closet','harbor'];
  for (const id of range(6)) for (const g of grades) for (const v of variants) {
    const q = card(id,g,v);
    assert.equal(q.itemId, ['festival',codes[id],g,v].join('-'));
    assert.equal(q.itemId,card(id,g,v).itemId);
    assert.equal(card(id,g).itemId,card(id,g,0).itemId);
    assert.equal(q.variant,v);
    assert.equal(q.g,g);
    assert.equal(q.id,id);
    ids.add(q.itemId);
    assert.ok(['math','korean','life'].includes(q.subject));
    for (const s of [q.prompt,q.title,q.skill,q.tip,q.hint,q.yes,q.solution,...q.options]) {
      assert.ok(typeof s==='string' && s.trim() && !s.includes('undefined'),q.itemId);
    }
    if (id===4) assert.equal(q.b,null);
    else assert.ok(Number.isFinite(q.b));
    assert.ok(Number.isFinite(q.c) && q.c>=0 && q.c<=.5);
  }
  assert.equal(ids.size,36);
});

test('All mail subsets are scored using one mark, both marks, or exactly one of the two', () => {
  for (const g of grades) for (const v of variants) {
    const q=card(0,g,v);
    const seals=v?[[0,1],[2,3],[1,2],[0,3]]:[[0,2],[1,2],[1,3],[0,3]];
    assert.deepEqual(q.seals,seals);
    assert.deepEqual(q.options,seals.map(pair=>pair.map(i=>label[i]).join(' · ')));
    assert.deepEqual(q.key,(v?[[0,2],[2],[0,1]]:[[0,3],[3],[0,2]])[g]);
    const [x,y]=v ? ['달','잎'] : ['별','꽃'];
    const key=range(4).filter(i=>{
      const symbols=q.options[i].split(' · ');
      const matches=Number(symbols.includes(x))+Number(symbols.includes(y));
      return g===0 ? symbols.includes(x) : matches===(g===1?2:1);
    });
    assert.equal(key.length,[2,1,2][g],q.itemId);
    assert.equal(signature(q.key),signature(key));
    let count=0;
    for(const choice of subsets(range(4))){
      const isKey=signature(choice)===signature(key);
      assert.equal(accepted(q,selection(choice)),isKey,q.itemId+' '+choice);
      assert.equal(accepted(q,selection([...choice].reverse())),isKey);
      count+=Number(isKey);
    }
    assert.equal(count,1);
    assert.equal(q.c,count/15);
    assert.equal(response(q,selection(key)),q.solution);
    if(g===2){
      const both=card(0,1,v).key;
      assert.equal(accepted(q,selection([...key,...both])),false);
      assert.equal(accepted(q,selection(both)),false);
    }
  }
});

test('Library needs precisely one matching owner. Each advanced clue alone leaves two owners', () => {
  for (const g of grades) for (const v of variants) {
    const q=card(1,g,v);
    const target=v?'토끼':'고래';
    const expected=q.options.findIndex(s=>s.startsWith(target));
    assert.ok(expected>=0);
    assert.equal(q.order,g===0?3:4);
    assert.equal(q.c,1/q.order);
    assert.equal(q.key,expected);
    assert.equal(q.solution,q.options[expected]);
    if(g>0){
      const place=v?'언덕':'바다', badge=v?'달':'별';
      const candidates=clue=>q.options.filter(s=>s.includes(clue));
      assert.equal(candidates(place).length,2);
      assert.equal(candidates(badge).length,2);
      assert.deepEqual(candidates(place).filter(s=>s.includes(badge)),[q.solution]);
    }
    for (const ids of subsets(range(q.order))) {
      assert.equal(accepted(q,selection(ids)),ids.length===1 && ids[0]===expected,q.itemId+' '+ids);
    }
    assert.equal(response(q,selection([expected])),q.solution);
  }
});

test('Academy accepts all legal pack orders, checks both quantity and pack count, and rejects near misses',()=>{
  const packs=[[1,2],[2,3,5],[2,4,6]];
  const answers=[
    [['1,1,1,1,1','1,1,1,2','1,2,2'],['1,1,1,1','1,1,2','2,2']],
    [['3,3,5'],['2,3,5']],
    [['2,2,6,6','2,4,4,6','4,4,4,4'],['2,2,4,6','2,4,4,4']]
  ];
  for (const g of grades) for (const v of variants) {
    const q=card(2,g,v);
    assert.deepEqual(q.sums,packs[g]);
    assert.equal(q.target,[[5,4],[11,10],[16,14]][g][v]);
    assert.equal(q.count,[0,3,4][g]);
    let count=0;
    const combinations=new Set();
    for (const seq of sequences(packs[g],5)){
      const key=signature(seq);
      const answer=answers[g][v].includes(key);
      assert.equal(accepted(q,{seq}),answer,q.itemId+' '+seq);
      if(answer){
        count++;
        combinations.add(key);
        assert.ok(response(q,{seq}).endsWith('= '+q.target));
      }
    }
    assert.equal(count,[[8,5],[3,6],[19,16]][g][v]);
    assert.deepEqual([...combinations].sort(),answers[g][v]);
  }
});

test('Garden accepts every fair comparison including both valid alternative water levels',()=>{
  const answers=[
    [[[2,0]],[[3,1]]],
    [[[1,0],[3,0]],[[3,0]]],
    [[[2,1]],[[1,1],[2,1]]]
  ];
  for (const g of grades) for (const v of variants) {
    const q=card(3,g,v);
    assert.deepEqual(q.left,v?[3,1]:[2,0]);
    assert.equal(q.compare,[['same','same'],['water','light'],['light','water']][g][v]);
    const valid=[];
    for(const water of [1,2,3]) for(const light of (g===0?[q.left[1]]:[0,1])){
      if(accepted(q,{water,light})){
        valid.push([water,light]);
        assert.ok(response(q,{water,light}).includes(String(water)));
      }
    }
    assert.deepEqual(valid,answers[g][v]);
  }
});

test('Closet accepts every complete motif, including a single repeated mark, and mirrors grade 2 correctly',()=>{
  for(const g of grades) for(const v of variants){
    const q=card(4,g,v), length=g===0?2:3;
    let count=0;
    for(const seq of sequences([0,1,2,3],length+1)){
      assert.equal(accepted(q,{seq}),seq.length===length);
      if(seq.length!==length)continue;
      count++;
      const original=seq.slice();
      const expected=g===0 ? [...seq,...seq,...seq] : g===1 ? [...seq,...seq] : [...seq,...seq.slice().reverse()];
      assert.deepEqual(repeat(seq,g),expected);
      assert.deepEqual(seq,original);
      assert.equal(response(q,{seq}),expected.map(x=>label[x]).join(' · '));
    }
    assert.equal(count,g===0?16:64);
    assert.equal(q.b,null);
    assert.equal(q.c,0);
  }
});

test('Harbor accepts one photo per mark in either row and rejects duplicate fish, missing fish and empty slots',()=>{
  const marks=[
    [[0,1,null,1,0],[3,2,null,2,3]],
    [[0,1,null,1,2],[0,2,null,1,0]],
    [[0,1,2,1,2,3],[3,2,0,1,3,0]]
  ];
  for(const g of grades) for(const v of variants){
    const q=card(5,g,v), layout=marks[g][v];
    const ids=range(layout.length).filter(i=>layout[i]!==null);
    const distinct=g+2;
    assert.equal(q.unique.length,distinct);
    assert.equal(q.options.length,ids.length);
    for(const i of ids)assert.equal(q.at(i),layout[i]);
    let count=0;
    for (const chosen of subsets(ids)) {
      const valid=chosen.length===distinct && new Set(chosen.map(i=>layout[i])).size===distinct;
      assert.equal(accepted(q,selection(chosen)),valid,q.itemId+' '+chosen);
      if(valid){
        count++;
        const reply=response(q,selection(chosen));
        assert.ok(!reply.includes('undefined'));
        for(const mark of q.unique)assert.ok(reply.includes(label[mark]));
        assert.equal(accepted(q,selection([...chosen,6])),false);
      }
    }
    assert.equal(count,[4,2,4][g]);
    assert.equal(q.c,count/(2**ids.length-1));
    if(g<2)assert.equal(accepted(q,selection([0,2,3])),false);
  }
});

test('Card shuffling permutes the indices and never changes the underlying rule',()=>{
  for(const n of [0,1,2,3,4,6])for(const rng of [()=>0,()=>.47,()=>.99999]){
    assert.deepEqual(arrange(n,rng).sort((a,b)=>a-b),range(n));
  }
  for(const g of grades)for(const v of variants){
    const q=card(0,g,v);
    const shown=arrange(q.order,()=>0).filter(i=>q.key.includes(i));
    assert.equal(accepted(q,selection(shown)),true);
  }
});

test('Only a later alternate unaided run advances the review cycle. Hints and corrected retries restart it',()=>{
  const run=(variant,extra={})=>({variant,tries:0,hinted:false,...extra});
  const first=schedule(null,run(0),20500);
  assert.deepEqual(first,{day:20500,due:20501,level:1,variant:0,solo:true});
  assert.deepEqual(schedule(first,run(0),20500),first);
  assert.deepEqual(schedule(first,run(1),20500),first);
  assert.equal(schedule(first,run(0),20501).level,1);
  const second=schedule(first,run(1),20501);
  assert.deepEqual(second,{day:20501,due:20504,level:2,variant:1,solo:true});
  assert.deepEqual(schedule(second,run(0),20503),second);
  const third=schedule(second,run(0),20504);
  assert.deepEqual(third,{day:20504,due:20511,level:3,variant:0,solo:true});
  assert.deepEqual(schedule(third,run(1),20512),{day:20512,due:20519,level:3,variant:1,solo:true});
  for(const extra of [{tries:1},{hinted:true},{tries:2,hinted:true}]){
    const support=schedule(third,run(1,extra),20511);
    assert.deepEqual(support,{day:20511,due:20512,level:0,variant:1,solo:false});
    assert.deepEqual(schedule(support,run(1),20511),support);
    assert.equal(schedule(support,run(0),20512).level,1);
  }
});

test('Stale controls cannot award credit for unavailable cards, packs, garden settings, stamps or photos',()=>{
  const invalid=[
    [0,0,selection([0,3,5])], [0,2,selection(['0',2])],
    [1,0,selection([3])], [1,2,selection([5])],
    [2,0,{seq:[5]}], [2,1,{seq:[3,4,4]}], [2,2,{seq:[6,6,3,1]}],
    [3,1,{water:0,light:0}], [3,2,{water:2,light:2}],
    [4,0,{seq:[4,5]}], [4,2,{seq:[0,1,1.5]}],
    [5,0,selection([0,2,3])], [5,2,selection([0,1,2,6])]
  ];
  for(const [id,g,run] of invalid){
    const q=card(id,g);
    assert.equal(validInput(q,run),false,q.itemId);
    assert.equal(accepted(q,run),false,q.itemId);
  }
});
