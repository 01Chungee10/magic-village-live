import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {preparePlayableGame} from '../platform/catalog.js';
import {expandIndex} from '../platform/learning-data.js';
import * as Progress from '../platform/progress.js';
import * as IRT from '../platform/irt.js';
import {plan} from '../platform/learning-director.js';
import {learningHome} from '../platform/learning-home.js';
import {recommendVillageRoutes} from '../platform/village-adaptive.js';

const read=name=>JSON.parse(readFileSync(new URL('../games/'+name,import.meta.url)));
const catalog=read('catalog.json');
const game=id=>preparePlayableGame(read(id+'/game.json'),catalog.find(e=>e.id===id));
Progress.configureCatalog(catalog);
Progress.configureIrtBank(await expandIndex(read('irt-compact.json'),catalog));
const db=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 get length(){return db.size},key:i=>[...db.keys()][i],getItem:k=>db.get(k)??null,
 setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)
}});
const fresh=who=>{db.clear();Progress.selectLearner(who)};
function home(who,filter='all'){
 // Use schoolArt's non-canvas fallback for a DOM-free check of real markup.
 const before=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>null})};
 try{
  const games=catalog.filter(g=>g.status==='published');
  return learningHome({who,filter,modeFilter:'all',showAll:false,
   plan:plan(catalog,{who,preferredSubject:filter}),summary:Progress.summary(catalog,who),
   games,library:games.filter(g=>g.sourceGroup!=='bebsu'),esc:x=>x,resources:'',loading:false});
 }finally{if(before)globalThis.document=before;else delete globalThis.document}
}
function hero(who,filter){
 return home(who,filter).match(/class="owl-go"[^>]+data-game="([^"]+)"/)?.[1];
}
function solve(g,r,ok=true){
 const q=g.questions.find(q=>q.id===r.ids[r.index]);
 Progress.answerQuestion(g,ok?q.answer:(q.answer+1)%q.choices.length);
 return Progress.nextQuestion(g.id,g);
}

test('The primary entry starts with reasoning or reading while keeping the same curriculum, IDs and empty evidence',()=>{
 for(const [id,skill] of [
   ['growth-math-4','g와 kg 관계'],['growth-korean-4','관찰 근거 확인'],
   ['growth-english-3','쉬운 문장 완성'],['hanja-h8','한자 독음 구별'],
   ['school-shop','합계 후 거스름돈'],['measure-lab','kg에서 g으로 바꿔 빼기'],['clue-library','두 안내문의 정보 결합']
 ]){
  fresh('tae');const g=game(id),r=Progress.beginRound(g);
  assert.equal(IRT.itemAt(id,r.ids[0]).skill,skill);
  assert.equal(new Set(r.ids).size,5);
  assert.equal(Progress.ability(g.subject,'tae').n,0);
  assert.equal(Progress.summary(catalog,'tae').stars,0);
  assert.deepEqual(Progress.beginRound(g).ids,r.ids);
  if(g.adventure)assert(r.ids.every(qid=>IRT.itemAt(id,qid).stage===4));
 }
});

test('A successful core round opens a different application. Reload, review, grade choices and sibling stay separate',()=>{
 for(const [id,next] of [['growth-math-4','school-shop'],['growth-korean-4','clue-library'],['growth-english-3','sentence-picnic']]){
  fresh('tae');
  const g=game(id);
  assert.equal(hero('tae',g.subject),id);
  assert.match(home('tae',g.subject),new RegExp('data-scene="'+g.subject+'"'));
  let round=Progress.beginRound(g);
  while(!round.finished){
   round=solve(g,round);
   if(!round.finished)assert.equal(hero('tae',g.subject),id);
  }
  assert.equal(hero('tae',g.subject),next);
  assert.equal(hero('se'),'snack-count');
  assert.equal(Progress.ability(g.subject,'se').n,0);
  const activity=game(next),application=Progress.beginRound(activity);
  assert.equal(IRT.itemAt(next,application.ids[0]).stage,Progress.stageSelection(g.subject));
  assert.equal(Progress.ability(g.subject).n,5);
  assert.equal(Progress.summary(catalog).stars,50);
 }
 fresh('tae');
 const g=game('growth-math-4'),r=Progress.beginRound(g);
 const correction=solve(g,r,false);
 assert(IRT.itemAt(g.id,correction.ids[1]).b<IRT.itemAt(g.id,correction.ids[0]).b);
 assert.equal(hero('tae','math'),g.id);
 fresh('tae');
 Progress.saveStageSelection('math',2,'tae');
 const chosen=game('growth-math-2'),manual=Progress.beginRound(chosen);
 assert(manual.ids.every(id=>IRT.itemAt(chosen.id,id).stage===2));
 assert.equal(Progress.stageSelection('math','tae'),2);
 assert.doesNotMatch(home('tae','math'),/배운 방법 써 보기/);
});

test('Real stage counts distinguish a 2–4 catalog range from having a third-stage exercise',()=>{
 fresh('tae');
 const gap=catalog.find(g=>g.id==='listening-missions');
 assert.equal(IRT.freshAtStage(gap,{},3),0);
 assert.equal(IRT.freshAtStage(gap,{},3,4),6);
 for(const subject of ['math','korean','english']){
  const suggested=recommendVillageRoutes(catalog,{who:'tae',subject});
  const stage=Progress.stageSelection(subject);
  const entry=catalog.find(e=>e.id===suggested.routes[0].gameId);
  assert(IRT.freshAtStage(entry,{},stage)>=3);
 }
 fresh('se');
 assert.deepEqual(Progress.beginRound(game('growth-math-4')).ids,
   ['growth-math-4-01','growth-math-4-02','growth-math-4-03']);
});
