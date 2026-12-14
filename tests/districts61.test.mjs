// The real host, local catalog and mock storage. No browser or family records.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createVillageHost} from '../village/village-bridge.js';
import * as Progress from '../platform/progress.js';
import {exportEvents} from '../platform/response-log.js';

const memory=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  get length(){return memory.size},key:i=>[...memory.keys()][i],getItem:k=>memory.get(k)??null,
  setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)
}});
globalThis.fetch=async input=>{
  const url=new URL(input);
  assert.equal(url.protocol,'file:');
  return new Response(await readFile(url));
};
const papers=JSON.parse(await readFile(new URL('../games/bebsu-challenges.json',import.meta.url),'utf8'));
let count=0,reply;
const host=createVillageHost(message=>{reply=message});
async function send(action,fields={},ok=true){
  await host.handle(JSON.stringify({action,requestId:'district-'+(++count),...fields}));
  assert.equal(reply.ok,ok,reply.error);
  return reply;
}
const open=district=>send('AREA_OPEN',{district});

test('Academy interleaves only three subjects and honors their independent stages and profiles',async()=>{
  await host.prepare();
  const stages={tae:[4,1,2],se:[1,3,4]};
  for(const [who,levels] of Object.entries(stages)){
    ['math','korean','english'].forEach((subject,i)=>Progress.saveStageSelection(subject,levels[i],who));
  }
  for(const who of ['tae','se','tae']){
    Progress.selectLearner(who);
    const {games}=(await open('academy')).missions;
    assert.equal(new Set(games.map(g=>g.id)).size,games.length);
    assert.deepEqual([...new Set(games.map(g=>g.subject))],['math','korean','english']);
    assert.deepEqual(games.slice(0,3).map(g=>g.id),['math','korean','english'].map((s,i)=>'growth-'+s+'-'+stages[who][i]));
    assert.deepEqual(games.slice(0,8).map(g=>g.subject),['math','korean','english','math','korean','english','math','korean']);
    assert.ok((await open('hanja')).missions.games.every(g=>g.subject==='hanja'));
  }
});

test('A paper retry never moves the original cursor or changes mastery, IRT or stars',async()=>{
  Progress.selectLearner('tae');
  const picker=await open('kma');
  assert.equal(picker.challenges.length,9);
  assert.ok(picker.challenges.every(g=>g.papers.length===3));
  const empty=await open('bebsu');
  assert.deepEqual(empty.shelf,[]);
  assert.ok(!empty.firstVisitBonus);
  const {gameId,papers:sets}=papers.grades[0],paperId=sets[0].paperId;
  const game=JSON.parse(await readFile(new URL('../games/'+gameId+'/game.json',import.meta.url),'utf8'));
  const original=await send('START',{gameId,paperId});
  const first=game.questions.find(q=>q.id===original.question.questionId);
  const response=JSON.stringify((first.answer+1)%first.choices.length);
  const miss=await send('SUBMIT',{gameId,response});
  assert.equal(miss.correct,false);
  const next=await send('NEXT',{gameId});
  assert.equal(next.question.index,2);
  assert.equal(next.question.questionId,sets[0].questionIds[1]);
  const saved=Progress.gameProgress(gameId);
  const model=Progress.ability('math');
  const [paper]=(await open('bebsu')).shelf;
  assert.deepEqual(paper.wrong,[1]);assert.ok(paper.resume);assert.equal(paper.number,2);
  const fields={gameId,paperId,roundId:paper.roundId};
  await send('PAPER_RETRY',{...fields,number:2},false);
  await send('PAPER_RETRY',{...fields,number:1,roundId:'stale'},false);
  const retry=await send('PAPER_RETRY',{...fields,number:1});
  assert.ok(retry.question.paperRetry);assert.equal(retry.question.questionId,first.id);
  await send('HINT',{gameId});
  const fixed=await send('SUBMIT',{gameId,response:JSON.stringify(first.answer)});
  assert.ok(fixed.correct);assert.equal(fixed.earned,0);
  assert.equal(fixed.available,next.available);
  await send('SUBMIT',{gameId,response:JSON.stringify(first.answer)},false);
  await send('NEXT',{gameId},false);
  assert.deepEqual(Progress.gameProgress(gameId),saved);
  assert.deepEqual(Progress.ability('math'),model);
  const actions=(await exportEvents()).map(row=>row.event);
  assert.equal(actions.filter(r=>r.independentFirst).length,1);
  assert.equal(actions.filter(r=>r.eventType==='retry').length,1);
  assert.equal(actions.filter(r=>r.eventType==='hint').length,1);
  await open('bebsu');
  const resumed=await send('START',fields);
  assert.equal(resumed.question.index,2);assert.equal(resumed.question.questionId,next.question.questionId);
  Progress.selectLearner('se');
  assert.deepEqual((await open('bebsu')).shelf,[]);
  await send('PAPER_RETRY',{...fields,number:1},false);
  await send('START',fields,false);
  Progress.selectLearner('tae');
  // Finish the source paper, then retry it alongside a different active paper.
  for(let i=1;i<25;i++){
    const q=game.questions.find(item=>item.id===sets[0].questionIds[i]);
    Progress.answerQuestion(game,q.interaction?.type==='numeric'?String(q.interaction.target):q.answer);
    Progress.nextQuestion(game.id,game);
  }
  const earlier=(await open('bebsu')).shelf[0];
  assert.equal(earlier.resume,false);assert.deepEqual(earlier.wrong,[1]);
  await send('START',{gameId,paperId:sets[1].paperId});
  const shelf=(await open('bebsu')).shelf;
  assert.equal(shelf.length,2);assert.equal(shelf[0].paperId,sets[1].paperId);
  assert.deepEqual(shelf[1].wrong,[1]);
  const active=Progress.gameProgress(gameId);
  await send('PAPER_RETRY',{...fields,number:1});
  await send('SUBMIT',{gameId,response:JSON.stringify(first.answer)});
  assert.deepEqual(Progress.gameProgress(gameId),active);
  await send('CANCEL');
});

test('All 27 exam choices retain 1–25 order in the source bank',async()=>{
  await host.prepare();
  for(const {gameId,papers:sets} of papers.grades){
    const game=JSON.parse(await readFile(new URL('../games/'+gameId+'/game.json',import.meta.url),'utf8'));
    for(const {paperId,questionIds} of sets){
      const round=Progress.beginRound(game,{paperId});
      assert.equal(round.ids.length,25);assert.deepEqual(round.ids,questionIds);
    }
  }
});
