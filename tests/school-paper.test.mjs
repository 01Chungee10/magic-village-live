import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {preparePlayableGame} from '../platform/catalog.js';
import {schoolPaper} from '../platform/school-paper.js';

const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const entries=read('games/catalog.json').filter(e=>e.source);
const games=entries.filter(e=>e.subject!=='hanja'&&!e.id.endsWith('-original')&&e.id!=='fairy-baskets')
 .map(e=>preparePlayableGame(read(e.source),e));

test('Every school bank item has one printable task and remains unchanged for grading and voice',()=>{
 let count=0;
 for(const game of games){
  const original=JSON.stringify(game.questions);
  for(const q of game.questions){
   const paper=schoolPaper(game,q);
   assert.ok(paper?.prompt?.trim(),q.id);
   assert.equal(typeof paper.story,'string',q.id);
   assert.notEqual(paper.story,paper.prompt,q.id);
   assert.doesNotMatch(JSON.stringify(paper),/NaN|undefined|Infinity|화단가/);
   if(paper.visual)assert.ok(q.visual,q.id);
   if(paper.choices){
    assert.equal(paper.choices.length,q.choices.length,q.id);
    assert.equal(new Set(paper.choices).size,q.choices.length,q.id);
    assert.ok(paper.choices[q.answer],q.id);
   }
   count++;
  }
  assert.equal(JSON.stringify(game.questions)===original,true,game.id);
 }
 assert.ok(count>=1148);
});

test('All challenge solution calculations agree with the original key, including numeric responses',()=>{
 let count=0;
 for(const game of games.filter(g=>g.id.endsWith('-challenge'))){
  for(const q of game.questions){
   const {solution}=schoolPaper(game,q);
   const answer=Number(q.choices?.[q.answer]??q.interaction?.target);
   assert.equal(Number(solution.match(/\d+/g).at(-1)),answer,q.id);
   count++;
  }
 }
 assert.ok(count>=675);
});

test('Clue-bearing diagrams stay visible while operation prompts and unrelated originals are left out',()=>{
 const first=id=>games.find(g=>g.id===id);
 for(const [id,n,show] of [['growth-math-4',4,false],['growth-math-4',6,true],['growth-math-2',5,true],['growth-english-3',5,true],['block-patterns',2,true],['block-patterns',6,true],['block-patterns',8,true],['block-patterns',11,true]]){
  const game=first(id);
  assert.equal(schoolPaper(game,game.questions[n-1]).visual,show,id);
 }
 const game=first('growth-math-4'), q=game.questions[0];
 assert.equal(schoolPaper(game,{...q,provenance:{problemImage:{}}}),null);
 assert.equal(schoolPaper(game,{...q,hanjaTask:'meaning'}),null);
 assert.equal(schoolPaper({id:'fairy-baskets'},q),null);
 assert.equal(schoolPaper({id:'bebsu-g1-original'},q),null);
});
