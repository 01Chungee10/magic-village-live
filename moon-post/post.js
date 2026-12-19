import {showItem,logPost,suggest} from './post-trace.js?v=59';
import { LEARNERS, LEARNER_KEY, learner, selectLearner, read, write } from '../platform/learner.js';
import { speakNarration, stopNarration } from '../platform/narration.js?v=66';

import {icon as art} from './post-pixels.js?v=57';

const goods = { strawberry:'딸기', star:'별', crystal:'수정' };
const friends = [
  { id:'bunny', name:'토끼 토리', short:'토리' },
  { id:'cat', name:'고양이 모모', short:'모모' },
  { id:'squirrel', name:'다람쥐 보리', short:'보리' }
];
const stories = [
  {
    who:0, seal:'strawberry', stamps:2, other:'star', clue:'딸기 도장은 세 개보다 하나 적어.',
    easy:{strawberry:2}, hard:{strawberry:3,star:2},
    shop:'친구들과 케이크를 만들 거래!',
    order:'딸기 3개와 딸기보다 1개 적은 별을 담아 줘.',
    countHelp:'딸기 셋에서 하나를 빼면 별이 몇 개지?',
    route:'비가 와. 편지가 젖지 않게 가자!',
    harder:'지붕 있는 길로 가야 해. 다리는 수리 중이야.',
    roads:[['나무다리','bridge','다리 위로 비가 쏟아져! 편지를 옷 속에 넣고 돌아왔어.'],['지붕 터널','academy','']],
    routeHelp:'비를 막아 주는 지붕이 있는 곳을 찾아봐.',
    arrived:'토리가 반죽을 쏟았어. “케이크를 다시 만들 수 있을까?”',
    replies:[['같이 치우고 다시 해 보자.',''],['빨리 구경하러 가자.','토리가 반죽을 보며 한숨을 쉬어. 먼저 할 일을 같이 찾아볼까?']],
    end:'토리와 반죽을 다시 만들었어. 딸기를 올리니 친구들이 하나씩 모였어!',
    lesson:'토리가 실수했을 때 같이 하자고 말해 줬어.'
  },
  {
    who:2, seal:'star', stamps:3, other:'crystal', clue:'별 도장이 두 개보다 하나 더 있어.',
    easy:{star:3}, hard:{crystal:2,star:3},
    shop:'나뭇집에 밤하늘을 꾸민대!',
    order:'수정 2개에 별은 수정보다 1개 더 담아 줘.',
    countHelp:'수정 둘과 짝지은 뒤 별을 하나 더 넣어 봐.',
    route:'숲이 깜깜해. 불이 켜진 길을 찾자!',
    harder:'나뭇집까지 4칸만 걸을 수 있어. 밝고 짧은 길을 찾자.',
    roads:[['등불길','lantern',''],['그늘길','shade','나뭇가지에 발이 걸릴 뻔했어. 발밑이 보이는 길로 가자.']],
    distances:[3,6],
    routeHelp:'발밑까지 비추는 등불을 찾아봐.',
    arrived:'보리가 별을 올려다봐. “나도 저 위에 별을 달고 싶어.”',
    replies:[['내가 다 해 줄게.','보리도 직접 달고 싶대. 같이 하는 방법을 찾아보자.'],['내가 받쳐 줄게. 같이 달자!','']],
    end:'보리가 마지막 별을 달았어. 나뭇집 천장에 작은 은하수가 생겼어!',
    lesson:'보리가 자기 손으로 별을 달도록 도와줬어.'
  },
  {
    who:1, seal:'crystal', stamps:2, other:'strawberry', clue:'수정 도장이 한 쌍이야.',
    easy:{crystal:2}, hard:{crystal:2,strawberry:2},
    shop:'연못가에서 보물찾기를 한대!',
    order:'수정과 딸기를 같은 수로, 모두 4개 담아 줘.',
    countHelp:'수정 하나와 딸기 하나가 한 쌍이야. 두 쌍을 만들어 봐.',
    route:'모모는 연못에 있어. 물가로 가는 길을 찾자!',
    harder:'해가 지기까지 5칸만 갈 수 있어. 연못에 늦지 않게 가자.',
    roads:[['언덕길','growth','언덕을 넘기 전에 해가 지겠어. 연못 쪽에서 지름길을 찾자.'],['연못길','globe','']],
    distances:[7,4],
    routeHelp:'물빛이 파란 길이 연못으로 이어져.',
    arrived:'모모가 선물 상자를 안고 망설여. “혼자 열기가 조금 무서워.”',
    replies:[['준비되면 같이 열까?',''],['얼른 열어 봐!','모모가 한 걸음 물러났어. 기다려 준다는 말을 건네 볼까?']],
    end:'모모가 고개를 끄덕였어. 둘이 상자를 여니 반짝이는 수정이 연못에 비쳤어!',
    lesson:'모모가 마음의 준비를 할 때까지 기다려 줬어.'
  }
];

const el = id => document.getElementById(id);
const scene=el('scene');
const requested=new URL(location.href).searchParams.get('who');
if(Object.hasOwn(LEARNERS,requested))selectLearner(requested);
const who=learner();
const key='moon-post-v1:'+who;
const levelNames={easy:'첫 배달',hard:'꼬마 탐정'};
const symbol=(item,count)=>Array.from({length:count},()=>art(item,'gem')).join('');
const sealText=(item,count)=>goods[item]+' '+count+'개';
const orderText=order=>Object.entries(order).map(([id,n])=>sealText(id,n)).join(', ');
const prior=read(key);
const completed=Number.isSafeInteger(prior?.completed)&&prior.completed>=0 ? prior.completed : 0;
const recommended=()=>who==='se'&&state.completed<2?'easy':'hard';
const state={completed,level:'',drafts:{}};
state.level=Object.hasOwn(levelNames,prior?.level)?prior.level:recommended();
function newDraft(level){
  // Start Tae with the two equal groups and a limited travel budget. Continue
  // from the actual last letter, even after an older save or a level change.
  let variant=state.completed%stories.length;
  if(who==='tae'&&level==='hard'){
    const previous=state.drafts.hard;
    variant=previous?(previous.variant+1)%stories.length:2;
  }
  return {variant,step:0,bag:[]};
}
for(const id of Object.keys(levelNames)){
  const draft=prior?.drafts?.[id];
  if(draft&&Number.isInteger(draft.variant)&&stories[draft.variant]&&
     Number.isInteger(draft.step)&&draft.step>=0&&draft.step<=4&&
     Array.isArray(draft.bag)&&draft.bag.length<=6&&draft.bag.every(k=>Object.hasOwn(goods,k))){
    state.drafts[id]={variant:draft.variant,step:draft.step,bag:[...draft.bag],trace:draft.trace};
  }
}
let draft,story,friend,order,hard,clue,help,spoken,notice='';
let canSave=true;
// Initial item locations on the post-office scale. The response log supplies
// the adaptive estimate. A repeated doorstep scene keeps the same item ID.
function giftItem(level,variant,step) {
  const advanced=level==='hard', length=advanced&&!!stories[variant].distances;
  const [skill,subject,b,c]=[
    ['post-stamps','math',advanced ? -.15 : -1.55,1/3],
    ['post-packing','math',advanced?[.35,.25,.65][variant]:[-1,-.8,-1][variant],0],
    ['post-route',length?'math':'korean',length ? .25 : advanced ? -.5 : -1,.5],
    ['post-dialogue','korean',-.35,.5]
  ][step];
  return {level,skill,subject,b,c,itemId:skill+'-'+variant+(step===3?'':'-'+level)};
}
const current=()=>giftItem(state.level,draft.variant,draft.step);
function visibleItem(){
  if(draft.step<4)showItem(draft,current().itemId);
}
const recipient=i=>friends[i].name+' · '+sealText(...stamp(i));
const pathText=i=>story.roads[i][0]+(hard&&story.distances?' '+story.distances[i]+'칸':'');
function logGift(choice,hint=false){
  const step=draft.step;
  if(step>=4)return;
  let response='',solution='',correct=null,options;
  if(step===0){
    options=Array.from(scene.querySelectorAll('[data-friend]'),b=>recipient(Number(b.dataset.friend)));
    solution=recipient(story.who);
    if(!hint){response=recipient(choice);correct=choice===story.who;}
  }else if(step===1){
    options=Object.values(goods);
    response=draft.bag.map(id=>goods[id]).join(', ')||'빈 가방';
    solution=orderText(order);
    correct=choice;
  }else if(step===2){
    options=[0,1].map(pathText);
    solution=pathText(story.roads.findIndex(r=>!r[2]));
    if(!hint){response=pathText(choice);correct=!story.roads[choice][2];}
  }else{
    options=story.replies.map(([line])=>line);
    solution=story.replies.find(r=>!r[1])[0];
    if(!hint){response=story.replies[choice][0];correct=!story.replies[choice][1];}
  }
  if(hint)response=(response?'가방 · '+response+' / ':'')+help;
  const context='선물 배달 · '+levelNames[state.level]+' · '+scene.querySelector('h1').textContent;
  logPost(who,draft,current(),{event:hint?'hint':'answer',prompt:clue,response,solution,correct,context,options});
  save();
}
function save(){
  canSave=write(key,state);
}
function switchLevel(level){
  state.level=level;
  draft=state.drafts[level]??=newDraft(level);
  story=stories[draft.variant];
  friend=friends[story.who];
  hard=level==='hard';
  order=story[level];
  visibleItem();
  el('level').textContent=levelNames[level]+' ▾';
  el('level').setAttribute('aria-label','현재 '+levelNames[level]+', 난이도 바꾸기');
  for(const button of el('levels').querySelectorAll('button:not([value=close])')){
    button.setAttribute('aria-pressed',String(button.value===level));
  }
}
function stamp(index){
  if(index===story.who)return [story.seal,hard?story.stamps:1];
  const first=(story.who+1)%3===index;
  if(hard)return first?[story.seal,story.stamps===2?3:2]:[story.other,story.stamps];
  return [first?story.other:Object.keys(goods).find(k=>k!==story.other&&k!==story.seal),1];
}
function recipients(){
  clue=hard?story.clue:goods[story.seal]+' 그림이 있는 친구를 찾아 줘!';
  help=hard?'먼저 '+goods[story.seal]+' 그림만 찾고, 도장 수를 세어 봐.':'봉투에 붙은 그림과 같은 그림을 찾아봐.';
  const seats=[0,1,2].map(i=>(i+Math.floor(state.completed/3))%3);
  spoken='비에 이름이 번진 편지야. '+clue+' '+seats.map(i=>friends[i].name+', '+sealText(...stamp(i))).join('. ');
  const tray=seats.map(i=>{
    const person=friends[i], [item,n]=stamp(i);
    return `<button class="friend" data-friend="${i}" aria-label="${person.name}, ${sealText(item,n)}">
      ${art('npc_'+person.id,'portrait')}
      <span class="pedestal">${person.short}<span class="stamps">${symbol(item,n)}</span></span>
    </button>`;
  }).join('');
  return {
    title:'편지 주인이 누구지?',
    visual:`<div class="envelope">${art('letter')}<span>${hard?'?':art(story.seal,'gem')}</span></div>`,
    body:`<div class="friends">${tray}</div>`, tip:'비에 이름이 번졌어. 도장을 살펴봐!'
  };
}
function bagContents(){
  return Array.from({length:hard?6:4},(_,i)=>{
    const item=draft.bag[i];
    if(!item)return '<span class="empty"></span>';
    return `<button class="packed" data-take="${i}" aria-label="${i+1}번째 ${goods[item]} 꺼내기">${art(item)}<i aria-hidden="true">−</i></button>`;
  }).join('');
}
function satchel(){
  const goodsIds=Object.keys(goods);
  const shelf=goodsIds.map(k=>`<button data-add="${k}" aria-label="${goods[k]} 하나 담기">${art(k)}<span>${goods[k]} ＋</span></button>`).join('');
  const orderCard=Object.entries(order).map(([k,n])=>symbol(k,hard?1:n)).join('');
  clue=hard?story.order:orderText(order)+'를 담아 줘!';
  help=hard?story.countHelp:'주문 쪽지에 있는 그림을 한 개씩 짚으며 똑같이 담아 봐.';
  spoken=[friend.short+'가 기다려. '+story.shop+' '+clue,'가방에는 '+draft.bag.length+'개가 있어.'];
  return {
    title:friend.short+'의 선물 가방',
    visual:`<div class="parcel">${art('npc_'+friend.id,'courier')}<div class="ticket">${orderCard}</div></div>`,
    body:`<div class="packing"><div class="shelf">${shelf}</div>
      <div class="bag" aria-label="배달 가방">${bagContents()}</div>
      <button class="gold" data-pack>가방 닫기 · ${draft.bag.length}개</button></div>`,
    tip:'가방에 넣은 물건을 누르면 다시 꺼내요.'
  };
}
function delivery(){
  clue=hard?story.harder:story.route;
  help=story.routeHelp;
  const roads=story.roads.map(([name,icon],i)=>{
    const length=hard&&story.distances?' · '+story.distances[i]+'칸':'';
    return `<button class="road" data-road="${i}">${art(icon)}<span>${name}${length}</span></button>`;
  }).join('');
  spoken=clue+' '+story.roads.map(([name],i)=>name+(hard&&story.distances?' '+story.distances[i]+'칸':'')).join('. ');
  return {title:'어느 길로 갈까?',visual:art('map','map'),body:`<div class="roads">${roads}</div>`,tip:friend.short+'에게 가는 길을 골라 봐.'};
}
function doorstep(){
  clue=story.arrived;
  help=['반죽을 쏟은 토리에게 지금 필요한 도움은 뭘까?','보리도 별을 달고 싶다고 했어.','모모가 먼저 고개를 끄덕일 때까지 기다려 보자.'][draft.variant];
  spoken=clue+' '+story.replies.map(([line])=>line).join(' ');
  const replies=story.replies.map(([line],i)=>`<button data-say="${i}">“${line}”</button>`).join('');
  return {title:friend.short+'에게 할 말',visual:art('npc_'+friend.id,'portrait'),body:`<div class="replies">${replies}</div>`,tip:'친구 마음을 떠올리며 말해 보자.'};
}
function finale(){
  clue=story.end;
  spoken=clue+' '+story.lesson;
  const parcel=Object.entries(order).map(([k,n])=>symbol(k,n)).join('');
  return {
    title:'편지가 도착했어요!',
    visual:`<div class="parcel">${art('npc_'+friend.id,'courier')}<div class="ticket">${parcel}</div></div>`,
    body:`<div class="ending"><strong>${LEARNERS[who].name}의 배달 · ${state.completed}통</strong><p>${story.lesson}</p>
      <button class="gold" data-next>다음 편지 받기</button>
      <a href="../village/?who=${who}">마을로 가기</a></div>`,tip:''
  };
}
function render(focus=false){
  const page=[recipients,satchel,delivery,doorstep,finale][draft.step]();
  const phase=Math.min(2,draft.step);
  const progress=['편지','가방','배달'].map((label,i)=>`<li class="${i<phase||draft.step===4?'done':i===phase?'current':''}">${label}</li>`).join('');
  scene.dataset.step=draft.step;
  scene.innerHTML=`<div class="story">
    <ol aria-label="배달 순서">${progress}</ol>
    <h1 tabindex="-1">${page.title}</h1><div class="picture">${page.visual}</div>
    <p class="speech">${clue}</p></div>
    <div class="tools">${page.body}
      <div id="reaction" role="status">${notice||page.tip}</div>
    </div>`;
  el('hint').hidden=draft.step===4;
  if(focus)scene.querySelector('h1').focus({preventScroll:true});
  if(!canSave)el('voice').textContent='이 기기에서는 이어 하기를 저장할 수 없어요.';
}
function tell(text){
  notice=text;
  el('reaction').textContent=text;
  el('reaction').classList.add('response');
}
function move(next,message=''){
  draft.step=next;
  visibleItem();
  notice=message;
  save();
  render(true);
}
function clearAudio(){
  stopNarration();
  el('voice').textContent='';
}
function checkPack(){
  const counts={strawberry:0,star:0,crystal:0};
  for(const k of draft.bag)counts[k]++;
  const extra=Object.keys(counts).find(k=>counts[k]>(order[k]||0));
  const missing=Object.keys(order).find(k=>counts[k]<order[k]);
  logGift(!extra&&!missing);
  if(extra){
    const n=counts[extra]-(order[extra]||0);
    tell(goods[extra]+' '+n+'개를 가방에서 꺼내면 꼭 맞겠어.');
    return;
  }
  if(missing){
    tell(goods[missing]+' '+(order[missing]-counts[missing])+'개가 더 필요해.');
    return;
  }
  move(2,'가방이 딱 맞게 닫혔어. 이제 출발!');
}
scene.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  clearAudio();
  const action=button.dataset;
  if(draft.step===0&&'friend'in action){
    const i=Number(action.friend);
    logGift(i);
    if(i===story.who)move(1,friend.short+'의 편지였어. '+story.shop);
    else tell(friends[i].short+'가 말했어. “내 도장은 '+sealText(...stamp(i))+'야. 다시 봐 줄래?”');
    return;
  }
  if(draft.step===1){
    if('pack'in action)return checkPack();
    const add=action.add;
    if(add){
      if(draft.bag.length>=(hard?6:4))return tell('가방이 꽉 찼어. 필요 없는 물건을 눌러 꺼내 줘.');
      draft.bag.push(add);
    } else if('take'in action)draft.bag.splice(Number(action.take),1);
    else return;
    notice='';
    save();
    scene.querySelector('.bag').innerHTML=bagContents();
    scene.querySelector('[data-pack]').textContent='가방 닫기 · '+draft.bag.length+'개';
    spoken=[friend.short+'가 기다려. '+story.shop+' '+clue,'가방에는 '+draft.bag.length+'개가 있어.'];
    const selector=add?'[data-add="'+add+'"]':'[data-take="'+action.take+'"]';
    (scene.querySelector(selector)||scene.querySelector('[data-pack]')).focus({preventScroll:true});
    el('reaction').classList.remove('response');
    el('reaction').textContent='가방에 '+draft.bag.length+'개. 물건을 누르면 다시 꺼내요.';
    return;
  }
  if(draft.step===2&&'road'in action){
    const road=story.roads[Number(action.road)];
    logGift(Number(action.road));
    if(road[2])tell(road[2]);
    else move(3,road[0]+'을 따라 무사히 도착했어!');
    return;
  }
  if(draft.step===3&&'say'in action){
    const reply=story.replies[Number(action.say)];
    logGift(Number(action.say));
    if(reply[1])tell(reply[1]);
    else {state.completed++;move(4);}
    return;
  }
  if(draft.step===4&&'next'in action){
    if(state.level==='easy'&&state.completed===2&&!state.drafts.hard)state.level='hard';
    if(state.drafts[state.level]?.step===4)state.drafts[state.level]=newDraft(state.level);
    switchLevel(state.level);
    move(draft.step);
  }
});
el('speak').addEventListener('click',()=>{
  const lines=[notice,spoken].flat().filter(Boolean);
  speakNarration(lines.map(text=>({text,lang:'ko-KR'})),{onStatus:text=>{el('voice').textContent=text;}});
});
el('hint').addEventListener('click',()=>{if(draft.step<4){clearAudio();logGift(null,true);tell(help);}});
el('level').addEventListener('click',()=>{
  clearAudio();
  const dialog=el('levels');
  suggest(dialog,who,Object.keys(levelNames).map(id=>giftItem(id,state.drafts[id]?.variant??newDraft(id).variant,1)));
  dialog.returnValue='';
  dialog.showModal();
});
el('levels').addEventListener('close',event=>{
  const id=event.target.returnValue;
  if(!Object.hasOwn(levelNames,id)||id===state.level)return;
  switchLevel(id);
  move(draft.step);
});
window.addEventListener('pagehide',clearAudio);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearAudio();});
function refresh(){
  const next=learner();
  if(next!==who)location.replace('./?who='+next);
  else if(JSON.stringify(read(key))!==JSON.stringify(state)&&canSave)location.reload();
}
window.addEventListener('storage',event=>{if(event.key===LEARNER_KEY||event.key===key)refresh();});
window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
switchLevel(state.level);
save();
render();
