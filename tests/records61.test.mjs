import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recordTrace,readAll,ability,historyIndex,restoreIndex,activityKind} from '../platform/trace.js?v=61';
import {keyFor,loadBook,saveBook} from '../festival/save.js?v=61';
import {preview,mergeArtwork} from '../review/import.js?v=61';

const journal=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 get length(){return journal.size},key:i=>[...journal.keys()][i],
 getItem:k=>journal.get(k)??null,setItem:(k,v)=>journal.set(k,v),removeItem:k=>journal.delete(k)
}});
const who='se';
const legacy={v:1,id:'legacy-make',session:'post-abc',who,at:1797290000000,shownAt:1797289999900,ms:100,
 source:'post',subject:'math',skill:'post-family',itemId:'post-family-make',event:'answer',
 practice:true,assisted:true,independent:false,correct:null,attempt:1,b:0,c:0,
 prompt:'규칙 만들기',response:'1번 분홍 달',solution:'자유 규칙 · 한 통에서 세 통'};
const festival={who,session:'mock-festival',source:'festival',mode:'festival',itemId:'festival-academy-1-0',
  subject:'math',skill:'등불 조립',b:0,c:.2,event:'answer',correct:true};
const archive=(rows,old=[])=>preview(JSON.stringify(rows),who,old);
const install=rows=>rows.forEach(row=>journal.set('mv-trace-row-v1:'+row.id,JSON.stringify(row)));
const ungraded=(house,grade=0,variant=0)=>({...festival,itemId:'festival-'+house+'-'+grade+'-'+variant,
 subject:'life',b:null,c:0,correct:null,practice:true,response:'별 · 달'});

test('Existing unscored post-family-make rows import alongside graded data, including historical retries',async()=>{
 journal.clear();
 const graded=recordTrace({...festival,source:'post',itemId:'post-sort-rose-4'});
 const redo={...legacy,id:'legacy-2',event:'retry',attempt:2};
 const rows=archive([legacy,graded,redo]).rows;
 assert.equal(rows.length,3);
 assert.deepEqual(rows.map(activityKind),['creation','','creation']);
 assert.equal(rows[0].response,legacy.response);
 assert.equal(rows[2].event,'retry');
 assert.equal(rows[2].attempt,null);
 assert.equal(archive([legacy,graded,redo],rows).rows.length,0);
 journal.clear();install([legacy,graded,redo]); // existing journal, no migration write needed
 const migrated=await readAll(who);
 assert.equal(migrated.length,3);
 assert.equal(migrated.filter(r=>r.activity==='creation').length,2);
 assert.equal(ability(who,'post','math').n,1);
 assert.equal(historyIndex(who,'post','math')['post-family-make'],undefined);
 assert.equal(JSON.parse(journal.get('mv-trace-row-v1:legacy-make')).attempt,1);
 assert.equal(archive(migrated).rows.length,3);
});
test('Null scores cannot bypass validation on other items, grades, sources or accounts',()=>{
 for(const patch of [
  {source:'garden',itemId:'length-01'},{source:'practice'},{source:'school'},
  {source:'early',itemId:'ma-count-0:1'},{itemId:'post-family-guess-1'},
  {itemId:'post-family-make-extra'},{itemId:'post-family-guess-1',activity:'creation'},
  {itemId:'post-stamps-0-easy'},{subject:'life'},{event:'free'},{who:'tae'},
  {practice:false},{independent:true},{correct:true},{correct:undefined}
 ])assert.throws(()=>archive([{...legacy,...patch}]),undefined,JSON.stringify(patch));
 assert.equal(archive([{...legacy,event:'hint'}]).rows[0].activity,undefined);
});
test('Festival creations and decisions persist and transfer without becoming submissions, attempts or evidence',async()=>{
 journal.clear();
 for(const house of ['closet','finale','choice'])for(const grade of [0,1,2])for(const variant of [0,1]){
  const free=recordTrace(ungraded(house,grade,variant));
  assert.equal(free.activity,house==='closet'?'creation':'choice');
  assert.equal(free.independent,false);assert.equal(free.attempt,null);
  assert.deepEqual([free.expected,free.thetaBefore,free.thetaAfter,free.uncertainty],[null,null,null,null]);
 }
 const rows=await readAll(who);
 assert.equal(rows.length,18);
 assert.equal(archive(rows).rows.length,18);
 assert.equal(archive(rows,rows).skipped,18);
 assert.equal(ability(who,'festival','life').n,0);
 assert.deepEqual(historyIndex(who,'festival','life'),{});
 assert.equal((await readAll('tae')).length,0);
 const sample=rows[0];
 for(const patch of [{itemId:'festival-closet-3-0'},{itemId:'festival-closet-1-2'},{itemId:'festival-academy-1-0'},
  {source:'post'},{mode:'fit'},{b:1},{c:.2},{practice:false},{independent:true},{correct:false}]){
  assert.throws(()=>archive([{...sample,...patch}]));
 }
});
test('Festival IRT only counts the first independent response, recovers an index and isolates profiles',async()=>{
 journal.clear();
 await restoreIndex(who);
 const miss=recordTrace({...festival,correct:false});
 assert.ok(miss.independent&&miss.thetaAfter<0);
 const hint=recordTrace({...festival,event:'hint',trigger:'auto',correct:null});
 assert.equal(hint.trigger,'auto');
 assert.equal(recordTrace({...festival,event:'retry'}).independent,false);
 assert.equal(recordTrace(festival).independent,false);
 const other={...festival,itemId:'festival-academy-1-1'};
 recordTrace({...other,event:'hint',correct:null});
 assert.equal(recordTrace(other).independent,false);
 const result=ability(who,'festival','math');
 assert.equal(result.n,1);
 assert.equal(ability(who,'early','math').n,0);
 assert.equal(ability('tae','festival','math').n,0);
 journal.delete('mv-trace-items-v1:se:festival:math');
 await restoreIndex(who);
 assert.deepEqual(ability(who,'festival','math'),result);
 const both=archive(await readAll(who)).rows;
 assert.equal(both.length,6);
 assert.ok(both.every(e=>e.mode==='festival'));
 assert.throws(()=>archive([{...miss,correct:null}]));
 assert.throws(()=>recordTrace({...festival,correct:null}));
 assert.throws(()=>recordTrace({...ungraded('closet'),correct:true}));
});

const art=(kind,grade,artwork,variant=0)=>recordTrace({
 ...(['closet','choice','finale'].includes(kind)?ungraded(kind,grade,variant):festival),
 subject:kind==='academy'?'math':'life',itemId:'festival-'+kind+'-'+grade+'-'+variant,artwork
});
const flagA=[0,1,0,1,0,1],flagB=[0,1,2,0,1,2],flagC=[3,0,1,1,0,3];
test('Only typed artwork from the right activity and variant may be imported',async()=>{
 journal.clear();
 const accepted=[art('closet',0,flagA),art('choice',1,flagB),art('finale',1,[1]),
  art('finale',2,[2]),art('garden',2,[1]),art('garden',0,[2],1),art('garden',1,[3]),
  art('academy',0,[1,1,1,1,1]),art('academy',1,[5,3,3]),art('academy',2,[2,6,4,4])];
 const clean=archive(accepted).rows;
 assert.deepEqual(clean.map(r=>r.artwork),accepted.map(r=>r.artwork));
 assert.equal((await readAll(who)).filter(r=>r.artwork).length,accepted.length);
 assert.equal(journal.has(keyFor(who)),false,'preview must never update the festival');
 for(const [i,a] of [[0,[]],[0,[0,0,0,1,1]],[0,[0,0,1,2,3,4]],[1,[0,0,0,0,0,-1]],
   [2,[0]],[2,[2,1]],[2,[1.5]],[3,['1']],[4,[4]],[4,[0]],[4,[true]],
   [5,null],[5,{src:'anything'}],[6,[1,3]],[7,[5]],[7,[2,2]],[8,[5,2,2,2]],
   [8,[4,4,3]],[9,[6,6,4]],[9,[2,2,2,6]],[9,[1,3,6,6]]]){
  assert.throws(()=>archive([{...clean[i],artwork:a}]));
 }
 for(const patch of [{itemId:'festival-academy-2-1'},{itemId:'festival-post-2-0'},
   {correct:false},{event:'hint',correct:null,independent:false,assisted:true}]){
  assert.throws(()=>archive([{...clean[9],...patch}]));
 }
 assert.throws(()=>archive([{...legacy,artwork:flagA}]));
 assert.throws(()=>art('academy',1,[1,1,1]));
 const fresh=recordTrace(festival);
 assert.equal('artwork' in archive([fresh]).rows[0],false);
});
test('Artwork import fills empty slots per grade and never moves a saved game, reward or sibling',()=>{
 journal.clear();
 const peer=loadBook('tae');peer.journeys[2].flags=flagC;saveBook('tae',peer);
 const book=loadBook(who);book.grade=1;
 const j=book.journeys[2];
 Object.assign(j,{flags:flagC,lights:[4,4,4,4],ending:2,bloom:2,done:[2,4],gallery:[flagC],
  reviews:{2:{day:1,due:2,level:1,variant:0,solo:true}},
  runs:{2:{pick:new Set(),seq:[2,6],session:'unfinished',tries:0,shownAt:Date.now()}}});
 saveBook(who,book);journal.set('sparkle-rewards-v1','sentinel');
 const progress=loadBook(who),peerSnapshot=journal.get(keyFor('tae'));
 const raw=[art('closet',0,flagA),art('garden',0,[3]),art('academy',0,[2,2,1]),art('finale',0,[1]),
  art('closet',1,flagB),art('choice',1,flagA),art('choice',1,flagB),art('closet',2,flagA),
  art('choice',2,flagC),art('academy',2,[6,2,4,4]),art('garden',2,[3]),art('finale',2,[1])];
 raw[5].at+=1000;
 const rows=archive(raw).rows;
 assert.deepEqual(mergeArtwork(who,rows),{changed:true,saved:true});
 const updated=loadBook(who);
 const expected=structuredClone(progress);
 Object.assign(expected.journeys[0],{flags:flagA,lights:[2,2,1],bloom:3,ending:1,gallery:[flagA]});
 Object.assign(expected.journeys[1],{flags:flagA,gallery:[flagB,flagA]});
 expected.journeys[2].gallery.push(flagA);
 assert.deepEqual(updated,expected);
 assert.equal(mergeArtwork(who,rows).changed,false);
 assert.equal(mergeArtwork(who,[]).changed,false);
 assert.throws(()=>mergeArtwork('tae',rows));
 assert.equal(journal.get(keyFor('tae')),peerSnapshot);assert.equal(journal.get('sparkle-rewards-v1'),'sentinel');
});
test('New flags occupy spare gallery slots in recency order, never evicting old designs',()=>{
 journal.clear();
 const book=loadBook(who),existing=Array.from({length:7},(_,i)=>[3,2,0,i%4,Math.floor(i/4),3]);
 book.journeys[0].gallery=existing;saveBook(who,book);
 const a=art('closet',0,flagA),b=art('choice',0,flagB);b.at=a.at+1;
 mergeArtwork(who,archive([a,b]).rows);
 const result=loadBook(who).journeys[0];
 assert.deepEqual(result.gallery,[...existing,flagB]);assert.deepEqual(result.flags,flagB);
 assert.equal(mergeArtwork(who,[art('closet',0,flagC)]).changed,false);
 assert.deepEqual(loadBook(who).journeys[0],result);
});
