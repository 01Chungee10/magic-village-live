// Run from the project root with node --test tests/review.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DAY_MS,reviewStatus,confirmedIndependentAttempts} from '../platform/retrieval.js';
import {reviewQueue,roundEvidence} from '../platform/round-recap.js';
import {preparePool} from '../platform/pool-content.js';
import {prepareLesson} from '../platform/lesson-book.js';
import {thinkingSteps} from '../platform/step-hints.js';
import * as Progress from '../platform/progress.js';

const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url)));
const catalog=read('games/catalog.json');
const time=1_800_000_000_000;
const success={id:'a',at:time-3000,correct:true,assisted:false,roundId:'r1'};
const help={id:'b',at:time-2000,correct:true,assisted:true,roundId:'r2'};
const miss={id:'c',at:time-1000,correct:false,assisted:false,roundId:'r3'};
const record=(...attempts)=>({seen:attempts.length,attempts});

test('a newer assisted success supersedes earlier recall and restarts spacing',()=>{
  const mixed=record(help,success);
  assert.equal(reviewStatus(mixed,time).reason,'hint');
  assert.equal(reviewStatus(mixed,time).due,true);
  assert.deepEqual(confirmedIndependentAttempts(mixed),[success]);
  assert.deepEqual(mixed.attempts,[help,success]);
  const recovered=record(success,help,{...success,id:'d',at:time});
  assert.equal(reviewStatus(recovered,time).streak,1);
  assert.equal(reviewStatus(recovered,time+2*DAY_MS-1).due,false);
  assert.equal(reviewStatus(recovered,time+2*DAY_MS).due,true);
});

test('unseen, migrated and independent attempts remain distinct',()=>{
  assert.equal(reviewStatus(undefined,time).due,false);
  assert.equal(reviewStatus(record({...success,assisted:undefined}),time).reason,'unknown');
  assert.equal(reviewStatus(record(success,miss),time).reason,'retry');
  assert.equal(reviewStatus(record(success,{...success,id:'d',at:time}),time).intervalDays,4);
  const records={q1:record(success,help),q2:record(miss),q3:record(success),q4:record()};
  const round={id:'r2',answers:[{id:'q1',correct:true},{id:'q2',correct:false},{id:'q3',correct:true}]};
  assert.deepEqual(roundEvidence(round,records).map(x=>x.status),['hint','retry','unknown']);
});

test('shelf includes deliberate grade challenges, keeps current round, and filters by subject',()=>{
  const games=[{kind:'quiz',subject:'math',id:'magic-g5-challenge'},{kind:'quiz',subject:'hanja',id:'hanja-h3'}];
  const unfinished={finished:false,index:0,ids:['a','b','c']};
  const profile={games:{'magic-g5-challenge':{records:{a:record(success,help),b:record(miss)}},
    'hanja-h3':{records:{c:record(success)},round:unfinished}}};
  const queue=reviewQueue(games,profile,'all',time);
  assert.equal(queue.rows.length,2);
  assert.deepEqual(queue.rows[0].counts,{retry:1,hint:1,spaced:0,unknown:0});
  assert.equal(queue.rows[1].resume,unfinished);
  assert.equal(reviewQueue(games,profile,'math',time).rows.length,1);
  assert.ok(queue.nextAt>time);
});

test('a retry leaves scores and the saved answer untouched',()=>{
  const store=new Map();
  globalThis.localStorage={getItem:key=>store.get(key)??null,setItem:(key,val)=>store.set(key,val)};
  Progress.configureCatalog(catalog);
  Progress.configureIrtBank(read('games/irt-bank.json'));
  Progress.selectLearner('se');
  const game=read('games/growth-english-1/game.json');
  const round=Progress.beginRound(game);
  const item=game.questions.find(q=>q.id===round.ids[0]);
  Progress.answerQuestion(game,(item.answer+1)%item.choices.length);
  const before=Progress.gameProgress(game.id);
  const retry=Progress.recordPracticeRetry(game,item.id,item.answer,{sessionId:round.id});
  assert.equal(retry.correct,true);
  assert.equal(retry.earned,0);
  assert.deepEqual(Progress.gameProgress(game.id),before);
  assert.equal(Progress.beginRound(game,{strategy:'review',purpose:'review'}).id,round.id);
  assert.equal(Progress.gameProgress(game.id,'tae').round,null);
});

test('both display paths have usable hints throughout the published catalog',t=>{
  let count=0;
  for(const entry of catalog.filter(g=>g.kind==='quiz'&&g.status==='published')){
    const game=preparePool(prepareLesson(read(entry.source)));
    for(const q of game.questions){
      const village={questionId:q.id,subject:entry.subject,gameId:game.id,story:q.story,prompt:q.prompt,
        skill:q.skill||'',title:q.title,visual:q.visual,choices:q.choices||[],hanjaTask:q.hanjaTask,
        problemImage:q.problemImage,interactionType:q.interaction?.type||'choice'};
      for(const input of [q,village]){
        const guide=thinkingSteps(input,entry);
        const parts=[guide.idea,guide.example,guide.reason];
        assert(parts.every(s=>s?.trim()&&!/undefined|NaN|\{\{/.test(s)),q.id);
        assert.equal(new Set(parts).size,3,q.id);
        const text=parts.join(' ').toLowerCase();
        if(q.cue)assert(!text.includes(q.cue.text.toLowerCase()),q.id);
        if(q.hanjaCharacter)assert(!text.includes(q.hanjaCharacter),q.id);
      }
      count++;
    }
  }
  assert.ok(count>0);
  t.diagnostic(count+' question pairs');
});
