import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WARDROBE_SLOTS,REWARD_ITEMS} from '../platform/reward-catalog.js';
import * as Rewards from '../platform/rewards.js';
import * as Progress from '../platform/progress.js';
import {readGifts} from '../pixel/gifts.js';
import {lessonPlan} from '../pixel/next-lesson.js';
import {fresh,begin,recordKey,finish,day} from '../early/path.js';

const catalog=JSON.parse(readFileSync(new URL('../games/catalog.json',import.meta.url),'utf8'));
const game=catalog.find(g=>g.kind==='quiz'&&g.status==='published'&&g.questionIds.length>=5);
const store=new Map();
let noWrite=false;
globalThis.localStorage={
 getItem:k=>store.get(k)??null,
 setItem(k,v){if(noWrite&&k===Rewards.REWARDS_KEY)throw Error('quota');store.set(k,v)},
 removeItem:k=>store.delete(k)
};
const put=(k,v)=>store.set(k,JSON.stringify(v));
const wallet=(who='tae')=>Rewards.wallet(catalog,who);
const buy=(id,who='tae')=>Rewards.purchaseReward(id,catalog,who);
function records(n,correct=true){
 const games={};
 for(const entry of catalog.filter(e=>e.status==='published'&&e.kind==='quiz')){
  if(!n)break;
  const records={};
  for(const id of entry.questionIds.slice(0,n)){
   records[id]={seen:1,best:correct?10:2,attempts:[{id:'a-'+n,roundId:'test',at:1,correct}]};n--;
  }
  games[entry.id]={records};
 }
 return {version:1,profiles:{tae:{games},se:{games:{}}}};
}
function reset(){
 store.clear();Progress.configureCatalog(catalog);put(Progress.KEY,records(0));
}
const objects=REWARD_ITEMS.filter(item=>WARDROBE_SLOTS.includes(item.category));
test('all 40 objects need positive prices, purchases and matching slots',()=>{
 reset();
 assert.equal(objects.length,40);
 assert.equal(objects.filter(i=>i.wardrobe).length,32);
 assert.equal(new Set(objects.map(o=>o.id)).size,40);
 assert.equal(new Set(objects.map(o=>o.category)).size,11);
 for(const o of objects){
  assert(Number.isSafeInteger(o.cost)&&o.cost>0);
  assert.equal(buy(o.id).reason,'insufficient-stars');
  assert.throws(()=>Rewards.equipReward(o.id,'tae'));
 }
 assert.deepEqual(readGifts('tae'),{});
 put(Progress.KEY,records(160));
 let remaining=1600;
 for(const o of objects){
  assert.equal(buy(o.id).ok,true,o.id);
  remaining-=o.cost;
  assert.equal(buy(o.id).duplicate,true);
  assert.equal(wallet().available,remaining);
  assert.equal(readGifts('tae')[o.category].id,o.id);
  Rewards.unequipCategory(o.category,'tae');
  assert.equal(readGifts('tae')[o.category],undefined);
  Rewards.equipReward(o.id,'tae');
  assert.equal(wallet().available,remaining);
 }
 assert.equal(Object.keys(readGifts('tae')).length,11);
 assert.deepEqual(readGifts('se'),{});
 assert.equal(wallet('se').available,0);
});
test('wrong answers, hints, retry events, completion, and subject resources cannot fund a purchase',()=>{
 reset();
 const state=records(5,false);
 const q=game.questionIds[0];
 state.profiles.tae.games[game.id]={records:Object.fromEntries(game.questionIds.slice(0,5).map(id=>[id,{seen:1,best:2}])),
  finishedRounds:1,completedRounds:[{at:1,id:'test',questionIds:game.questionIds.slice(0,5)}]};
 put(Progress.KEY,state);
 Rewards.syncRewards(catalog,'tae');
 for(const kind of ['hint','retry']){
  const r=Rewards.recordEffort({who:'tae',eventId:'demo-'+kind,kind,gameId:game.id,questionId:q,at:1});
  assert.equal(r.earned,0);
 }
 assert.equal(wallet().available,0);
 assert.equal(buy('snack-bread').ok,false);
 state.profiles.tae.games[game.id].records[q].best=10;
 put(Progress.KEY,state);
 assert.equal(wallet().available,10);
 assert.equal(buy('drink-americano').ok,false);
 assert.equal(buy('snack-jelly').ok,true);
 assert.equal(wallet().available,0);
});
test('receipts cannot be restored without funds, with a different cost, or in another slot',()=>{
 reset();put(Progress.KEY,records(1));
 assert(buy('snack-bread').ok);
 const backup=Rewards.exportRewards();
 reset();
 assert.throws(()=>Rewards.importRewards(backup));
 assert.equal(wallet().purchases.length,0);
 put(Progress.KEY,records(1));
 for(const alter of [p=>p.purchases['cosmetic-snack-bread'].cost=0,p=>p.outfit.gloves=p.outfit.snack]){
  const copy=structuredClone(backup);alter(copy.state.profiles.tae);
  assert.throws(()=>Rewards.importRewards(copy));
 }
 Rewards.importRewards(backup);Rewards.importRewards(backup);
 assert.equal(wallet().available,6);
 assert.equal(readGifts('tae').snack.id,'snack-bread');
});
test('a legacy sibling receipt never disappears or funds the other child',()=>{
 reset();
 const old=Rewards.exportRewards().state;
 for(const p of Object.values(old.profiles))delete p.wins;
 old.profiles.se.purchases['cosmetic-friend-cat']={id:'cosmetic-friend-cat',rewardId:'friend-cat',cost:20,at:2};
 old.profiles.se.outfit.friend={id:'friend-cat',at:2};
 put(Rewards.REWARDS_KEY,old);
 assert.equal(wallet('se').available,0);
 assert.equal(buy('snack-bread','se').ok,false);
 put(Progress.KEY,records(1));
 assert(buy('snack-bread').ok);
 assert.equal(readGifts('se').friend.id,'friend-cat');
});
test('follow a completed topic with support, an adjacent topic, review and optional promotion',()=>{
 reset();const who='se',s=fresh(who),key='ma-count-0';
 const plan=()=>{put(recordKey(who),s);return lessonPlan(who,'ma')};
 assert.match(plan().href,/#fit\/ma$/);
 s.completed=key;
 const result=(solo,review=false)=>finish({review,results:(review?[3,5]:[0,1,2]).map(stage=>({stage,solo,ok:true}))},s.progress[key]);
 s.progress[key]=result(false);
 assert.match(plan().title,/한 걸음/);
 s.progress[key]=result(true);
 assert.match(plan().href,/#play\/ma-compare-0$/);
 s.progress[key].due=day();
 assert.match(plan().title,/기억/);
 s.progress[key]=result(true,true);
 assert.match(plan().href,/#play\/ma-count-1$/);
 assert.equal(JSON.parse(store.get(recordKey(who))).grade,0);
 s.runs[key]=begin(key);s.last=key;
 assert.equal(plan().title,'이어서 풀기');
 assert.match(lessonPlan('tae','ma').href,/#fit\/ma$/);
});
test('failed payment does not equip or debit, recovery retries once',()=>{
 reset();put(Progress.KEY,records(1));
 noWrite=true;
 try{
  assert.equal(buy('snack-bread').reason,'storage-unavailable');
  assert.equal(wallet().available,10);
  assert.deepEqual(readGifts('tae'),{});
 }finally{noWrite=false}
 assert.equal(buy('snack-bread').ok,true);
 assert.equal(wallet().available,6);
});
