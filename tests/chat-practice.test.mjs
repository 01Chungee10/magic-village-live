import test from 'node:test';
import assert from 'node:assert/strict';
import {rehearsal,lines} from '../talk/practice-chat.mjs';
import {meaning} from '../supabase/functions/talk-chat/meaning.mjs';

const start=(seed=0,level='full')=>rehearsal(null,null,seed,level);
const answer=(turn,text,level='full')=>rehearsal(turn,meaning(text),0,level);

test('a warm-up begins with a spoken invitation and keeps going as long as the learner wants',()=>{
 for(const level of ['short','full']){
  const pictures=new Set();
  for(let seed=0;seed<4;seed++){
   let t=start(seed,level);
   pictures.add(t.art);
   assert.match(t.line,/\?$/);
   assert.ok(t.example);
   if(level==='short')assert.equal(t.example,'Yes!');
   for(let i=0;i<19;i++){
    const next=answer(t,t.example,level);
    assert.notEqual(next.line,t.line);
    assert.equal(next.coaching,false);
    assert.equal(next.end,false);
    assert.equal(t.art===next.art,i%2===0);
    t=next;
   }
  }
  assert.deepEqual([...pictures].sort(),['balloon','dinosaur','kite','picnic']);
 }
});

test('questions and changes of subject interrupt natural transitions',()=>{
 const a=answer(start(),'Where is the balloon?');
 assert.equal(a.art,'balloon');
 assert.match(a.line,/clouds/);
 const b=answer(a,'What color is it?');
 assert.match(b.line,/yellow/);
 const c=answer(b,'Do you like dinosaurs?');
 assert.equal(c.art,'dinosaur');
 assert.match(c.line,/I like/);
 const d=answer(c,"Let's give the dinosaur ice cream!");
 assert.equal(d.art,'picnic');
 const e=answer(d,'No, thanks.');
 assert.notEqual(d.art,e.art);
 assert.match(e.line,/instead/);
 assert.equal(answer(e,'Please say that again.'),e);
 const end=answer(e,'잘 가');
 assert.equal(end.end,true);
 assert.equal(end.example,'');
 assert.equal(answer(end,'Yes'),end);
});

test('Korean and mixed replies get a spoken English model without changing the picture',()=>{
 const a=answer(start(),'Yes!');
 const b=answer(a,'나는 딸기 아이스크림이 먹고 싶어');
 const c=answer(b,'ice cream 먹을래');
 for(const t of [b,c]){
  assert.equal(t.coaching,true);
  assert.equal(t.art,a.art);
  assert.equal(t.phase,a.phase);
  assert.match(t.example,/ice cream/i);
 }
 assert.ok(b.example.length>c.example.length);
 const d=answer(c,c.example);
 assert.equal(d.coaching,false);
 assert.equal(d.art,'picnic');
 for(const text of ['몰라','응','아니','안녕','???','Help me','I am not sure']){
  const t=answer(a,text);
  assert.equal(t.art,a.art);
  assert.equal(t.phase,a.phase);
  assert.equal(t.coaching,true);
  assert.ok(t.example);
 }
});

test('every reachable line and example has a bounded, English-only clip key',()=>{
 const seen=new Set();
 for(const level of ['short','full']){
  const queue=[0,1,2,3].map(seed=>start(seed,level));
  const visited=new Set();
  const inputs=['I see a dinosaur!',"Let's fly a kite!",'A balloon!','Ice cream!','아이스크림','공룡','연','풍선',
   'Do you like it?','Where is it?','What color is it?','Yes!','No!','응','아니','안녕','Help me','Goodbye!'].map(meaning);
  for(const turn of queue){
   seen.add(turn.line);
   if(turn.example)seen.add(turn.example);
   const state=[turn.art,turn.phase,turn.coaching].join();
   if(visited.has(state)||turn.end)continue;
   visited.add(state);
   for(const reply of inputs)queue.push(rehearsal(turn,reply,0,level));
  }
 }
 assert.deepEqual(seen,new Set(lines));
 assert.equal(seen.size,lines.length);
 assert.ok(lines.length<=50);
 for(const text of lines){
  assert.match(text,/^[A-Za-z .,?!'-]+$/);
  assert.ok(text.length<=200&&text.split(' ').length<=30);
 }
});
