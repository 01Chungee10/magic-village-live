import test from 'node:test';
import assert from 'node:assert/strict';
import {recordTrace,readAll,restoreIndex,historyIndex} from '../platform/trace.js';
import {traceStars,traceWins,mergeWins,validateWins} from '../platform/trace-stars.js';
import {earlySubject} from '../platform/route-irt.js';
import {nodes} from '../early/path.js';
import {card} from '../festival/rules.js';
import {purchaseReward,wallet,exportRewards,importRewards} from '../platform/rewards.js';

const db=new Map();
const index='mv-trace-items-v1:tae:early:math';
const prefix='early:math:ma-count-1:';
let blocked=false;
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 get length(){return db.size},key:i=>[...db.keys()][i],
 getItem:k=>db.get(k)??null,removeItem:k=>db.delete(k),
 setItem(k,v){if(blocked)throw Error('blocked');db.set(k,v)}
}});
const example={who:'tae',source:'early',subject:'math',session:'a',mode:'lesson',event:'answer',correct:true,b:0,c:0};
const answer=(slot,fields={})=>recordTrace({...example,itemId:'ma-count-1:'+slot,...fields});

test('one best result per child and item, incremental gains, no loss or farming on repeats and replay',async()=>{
 db.clear();
 assert.equal(answer(1,{correct:false}).earned,0);
 assert.equal(answer(1,{event:'hint'}).earned,0);
 assert.equal(answer(1,{event:'retry'}).earned,4);
 assert.equal(answer(1,{event:'retry'}).earned,0);
 assert.equal(answer(1,{assisted:true}).earned,0);
 assert.equal(answer(1,{session:'b'}).earned,2);
 assert.equal(answer(1,{session:'c',correct:false}).earned,0);
 assert.equal(answer(1,{session:'c',event:'retry'}).earned,0);
 assert.equal(answer(1,{session:'d'}).earned,0);
 assert.equal(traceStars('tae'),6);
 assert.equal(traceStars('se'),0);
 assert.equal(answer(1,{who:'se',assisted:true}).earned,4);
 assert.equal(traceStars('se'),4);
 assert.equal(answer(2,{mode:'fit',assisted:true}).earned,4);
 assert.equal(answer(2,{mode:'fit',session:'b'}).earned,6);
 assert.equal(answer(3,{mode:'review'}).earned,10);
 assert.equal(answer(5,{mode:'fit'}).earned,10);
 assert.equal(answer(0).earned,6);
 assert.equal(answer(4,{mode:'fit'}).earned,6);
 assert.equal(traceStars('tae'),48);
 const backup=traceWins('tae');
 for(let i=0;i<2;i++){
  db.delete(index);
  await restoreIndex('tae');
  await readAll('tae');
  assert.deepEqual(traceWins('tae'),backup);
  assert.equal(traceStars('tae',backup),48);
 }
 assert.equal(historyIndex('tae','early','math')['ma-count-1:1'].first.correct,false);
});

test('only graded successes count, excluding practice, previews, free creation and duplicate school and garden sources',async()=>{
 db.clear();
 for(const change of [{practice:true},{mode:'practice'},{reference:true},{event:'hint'},
  {correct:null},{correct:false},{source:'garden'},{source:'practice'},{source:'school'},
  {subject:'korean'},{itemId:'ma-invalid-0:1'}])assert.equal(answer(1,change).earned,0);
 assert.equal(answer(1,{source:'post',itemId:'post-family-make',practice:true,correct:null}).earned,0);
 assert.equal(answer(1,{source:'festival',itemId:'festival-closet-1-0',subject:'life',practice:true,correct:null,b:null}).earned,0);
 await readAll('tae');
 assert.equal(traceStars('tae'),0);
 const festival={source:'festival',itemId:'festival-academy-0-0'};
 assert.equal(answer(1,{...festival,assisted:true}).earned,4);
 assert.equal(answer(1,festival).earned,2);
 assert.equal(answer(1,{source:'post',subject:'korean',itemId:'post-route-1-easy'}).earned,6);
 assert.equal(answer(1,{source:'post',itemId:'post-sort-rose-4'}).earned,6);
 await readAll('tae');
 assert.equal(traceStars('tae'),18);
});

test('legacy first and study wins count, lastCorrect alone and corrupt indexes do not',()=>{
 db.clear();
 db.set(index,JSON.stringify({
  'ma-count-1:0':{lastCorrect:true,answers:15,hints:0},
  'ma-count-1:1':{first:{correct:true,at:10},lastCorrect:false},
  'ma-count-1:2':{first:{correct:false,at:10},study:{win:20},lastCorrect:false},
  'ma-count-1:4':{study:{win:NaN}},
  'ma-count-1:5':{win:10000}
 }));
 assert.equal(traceStars('tae'),16);
 assert.equal(answer(2,{event:'retry'}).earned,0);
 assert.equal(traceStars('tae'),16);
 db.set(index,'broken');
 assert.equal(traceStars('tae'),0);
});

test('backup union cannot pay twice, even if the local index was empty when a restored task was solved',()=>{
 db.clear();
 const a={[prefix+1]:'solo',[prefix+2]:'supported'};
 const b={[prefix+1]:'supported',[prefix+2]:'solo',[prefix+3]:'supported'};
 assert.deepEqual(mergeWins(a,a),a);
 assert.deepEqual(mergeWins(a,b),mergeWins(b,a));
 db.set('sparkle-rewards-v1',JSON.stringify({version:1,profiles:{tae:{wins:a}}}));
 assert.equal(traceStars('tae',a),10);
 assert.equal(answer(1).earned,0);
 assert.equal(answer(2).earned,6);
 assert.equal(traceStars('tae',a),16);
 assert.equal(traceStars('tae',mergeWins(a,b)),20);
 assert.equal(traceStars('se'),0);
 assert.notDeepEqual(a,b);
});

test('portable proof allows only published graded IDs in the right scope and a bounded rank',()=>{
 const all={};
 for(const [key,node] of Object.entries(nodes))for(const slot of node.items.keys()){
  all['early:'+earlySubject(key)+':'+key+':'+slot]='solo';
 }
 for(const grade of [0,1,2])for(const v of [0,1])for(const house of [0,1,2,3,5]){
  const q=card(house,grade,v);all['festival:'+q.subject+':'+q.itemId]='solo';
 }
 assert.deepEqual(validateWins(all),all);
 for(const key of ['early:math:ma-count-3:1','early:korean:ma-count-1:1',prefix+6,
  'festival:life:festival-closet-1-0','post:math:post-sort-both-4','post:math:post-family-make',
  'post:korean:post-route-1-hard','garden:math:length-01','__proto__','constructor']){
  assert.throws(()=>validateWins({[key]:'solo'}));
 }
 for(const v of [null,[],'',true,{[prefix+1]:100},{[prefix+2]:'other'},{[prefix+2]:{rank:'solo'}}]){
  assert.throws(()=>validateWins(v));
 }
 assert.throws(()=>traceWins('other'));
});

test('one real retry funds one purchase, and restored proof cannot be spent a second time',async()=>{
 db.clear();
 const buy=id=>purchaseReward(id,[],'tae');
 const balance=()=>wallet([],'tae').available;
 answer(1,{correct:false});
 answer(1,{event:'hint'});
 assert.equal(buy('snack-bread').ok,false);
 answer(1,{event:'retry'});
 assert.equal(balance(),4);
 assert.equal(buy('snack-bread').ok,true);
 assert.equal(balance(),0);
 const backup=exportRewards();
 db.clear();
 importRewards(backup);importRewards(backup);
 assert.equal(balance(),0);
 assert.equal(buy('snack-bread').duplicate,true);
 assert.equal(answer(1,{assisted:true}).earned,0);
 assert.equal(answer(1).earned,2);
 await readAll('tae');
 assert.equal(balance(),2);
 assert.equal(buy('snack-candy').ok,false);
 assert.equal(wallet([],'se').available,0);
});

test('blocked writes produce no spendable or displayed award from volatile state',()=>{
 db.clear();blocked=true;
 try{
  assert.equal(answer(1).earned,0);
  assert.equal(traceStars('tae'),0);
 } finally {blocked=false}
});
