import test from 'node:test';
import assert from 'node:assert/strict';
import {learningGoals} from '../review/coach.js';

const start=Date.parse('2026-12-14T23:59:00+09:00'),next=start+60000;
const row=(slot,at,correct,extra={})=>({source:'early',who:'tae',session:'a',itemId:'ma-count-1:'+slot,event:'answer',at,correct,...extra});

test('KST day, different non-scaffold problem, and an unaided first submission are required',()=>{
 const miss=row(1,start,false);
 const rows=[miss,row(1,start+1,true,{event:'retry'}),row(2,start+2,true),
  row(2,next,true,{who:'se'}),row(1,next,true),row(0,next,true),row(4,next,true),
  row(2,next,true,{practice:true}),row(2,next,true,{reference:true}),
  row(2,next,true,{itemId:'ma-count-2:2'}),row(2,next,true,{source:'school'})];
 const tomorrow=learningGoals(rows,'tae',next-1).plans[0];
 assert.equal(tomorrow.retried,true);
 assert.equal(tomorrow.ready,false);
 assert.equal(tomorrow.resolved,false);
 const due=learningGoals(rows,'tae',next).plans;
 assert.equal(due.length,1);
 assert.equal(due[0].ready,true);
 assert.equal(due[0].proof,null);
 const first=row(2,next,true,{independent:false});
 rows.push(first,row(5,next+5,true));
 const done=learningGoals(rows.reverse(),'tae',next+10).plans[0];
 assert.equal(done.missed,miss);
 assert.equal(done.resolved,true);
 assert.equal(done.proof,first);
 assert.equal(learningGoals(rows,'se',next).plans.length,0);
});

test('A later assisted success starts another goal and cannot reuse an earlier success',()=>{
 const assisted=row(5,next+10,true,{assisted:true});
 const rows=[row(1,start,false),row(2,next,true),assisted];
 const [goal]=learningGoals(rows,'tae',next+20).plans;
 assert.equal(goal.missed,assisted);
 assert.equal(goal.proof,null);
 assert.equal(goal.ready,false);
 assert.equal(goal.retried,false);
});

test('Without a missed item only suggest explanation for an actual recent topic',()=>{
 assert.deepEqual(learningGoals([],'tae'),{plans:[],last:null});
 const a=learningGoals([row(2,start,true),row(1,next,true,{itemId:'bad:1'}),row(0,next,false,{event:'retry'})],'tae',next);
 assert.deepEqual(a,{plans:[],last:'ma-count-1'});
});
