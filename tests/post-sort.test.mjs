// node --test tests/post-sort.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { cards, rules, stage } from '../moon-post/sort-rules.js';

// IDs here are the answer key written independently from the rule predicates.
const key={
  rose:['ps0','pm2','pm4'], moon:['mm1','pm2','pm4'], bottle:['mm1','pm2'],
  both:['pm2','pm4'], counter:['ps0'], either:['ps0','mm1','ms3','ms5']
};
for(const hard of [false,true]){
  test('Envelope order and selection, '+(hard?'two clues':'pictures'),()=>{
    for(let turn=0;turn<12;turn++){
      assert.deepEqual(cards(hard,0,turn),cards(hard,1,turn));
      for(let phase=0;phase<=4;phase++){
        const deck=cards(hard,phase,turn);
        assert.equal(deck.length,hard||phase>2?6:4);
        assert.equal(new Set(deck).size,deck.length);
        const name=stage(hard,phase);
        assert.deepEqual(deck.filter(rules[name].accepts).sort(),key[name].filter(id=>deck.includes(id)).sort());
        for(const id of deck){
          if(!rules[name].accepts(id))assert.ok(rules[name].wrong(id));
        }
      }
    }
  });
}
test('Family handoff moves items while keeping each identity',()=>{
  for(let t=0;t<4;t++){
    const before=cards(false,0,t),after=cards(false,0,t+2);
    assert.ok(after.every((id,i)=>before.includes(id)&&before[i]!==id));
  }
});
