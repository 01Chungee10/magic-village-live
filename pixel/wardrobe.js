import {read,write} from '../platform/learner.js';
import {loadCatalog} from '../platform/catalog.js';
import * as Progress from '../platform/progress.js';
import * as Rewards from '../platform/rewards.js';
import {WARDROBE_SLOTS,REWARD_CATEGORIES,REWARD_ITEMS} from '../platform/reward-catalog.js';
import {drawWearIcon} from './wear-art.js';
import {drawTreatIcon} from './treat-art.js';
import {readGifts} from './gifts.js';
import {restoreIndex} from '../platform/trace.js?v=60';
import {icon} from './icons.js';

const $=s=>document.querySelector(s);
const goods=$('#goods'),study=$('#study'),buy=$('#buy'),learn=$('#learn');
const slots=['all',...WARDROBE_SLOTS];
const categoryName=id=>id==='all'?'전체':id==='hairpin'?'머리 장식':id==='friend'?'반려동물':REWARD_CATEGORIES.find(c=>c.id===id).title;
const featured=['top-mint','hairpin-bow','snack-bread','friend-puppy','drink-americano','bag-cat','shoes-sky','hair-cherry','bottom-peach','gloves-mint','necklace-heart'];
const wishKey=who=>'magic-village-wish-v1:'+who;
function itemArt(canvas,id){
 const c=canvas.getContext('2d');
 c.clearRect(0,0,32,32);
 const draw=/^(friend|drink|snack)-/.test(id)?drawTreatIcon:drawWearIcon;
 draw(c,id);
}
function thumb(id){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
 canvas.setAttribute('aria-hidden','true');itemArt(canvas,id);return canvas;
}
const byId=(items,id)=>items.find(i=>i.id===id);
const stored=who=>read(wishKey(who));
const star='<i data-icon="star">'+icon('star')+'</i>';

export function createWardrobe(redraw){
 let who,catalog,balance,selected,subject,loading,owned=false,category='all';
 let worn={},preview=null;
 const target=()=>balance?.items.find(i=>i.id===selected&&WARDROBE_SLOTS.includes(i.category));
 const categories=$('#categories');
 for(const id of slots){
  const button=document.createElement('button');
  button.dataset.slot=id;
  if(id==='all')button.innerHTML='<i data-icon="glint">'+icon('glint')+'</i>';
  else button.append(thumb(REWARD_ITEMS.find(i=>i.category===id).id));
  button.append(categoryName(id));
  if(id==='hairpin')button.setAttribute('aria-label','헤어 액세서리');
  button.onclick=()=>{category=id;choose(null);list(true)};
  categories.append(button);
 }
 function filters(){
  for(const b of categories.children)b.setAttribute('aria-pressed',String(category===b.dataset.slot));
  $('#owned').setAttribute('aria-pressed',String(owned));
  $('#browse').setAttribute('aria-pressed',String(!owned));
 }
 function list(reset=false){
  filters();
  if(!balance)return;
  const scroll=reset?0:goods.scrollTop,focus=document.activeElement?.dataset?.item;
  goods.replaceChildren();
  const items=balance.items.filter(i=>WARDROBE_SLOTS.includes(i.category)&&
    (category==='all'||category===i.category)&&(!owned||i.owned));
  if(category==='all'){
   const priority=i=>featured.includes(i.id)?featured.indexOf(i.id):100+i.cost;
   items.sort((a,b)=>priority(a)-priority(b));
  }else items.sort((a,b)=>a.cost-b.cost);
  for(const item of items){
   const card=document.createElement('button');
   card.className='goods-item';
   card.dataset.item=item.id;
   card.setAttribute('aria-pressed',String(item.id===selected));
   const status=item.equipped?'착용 중':item.owned?'보유 중':'별 '+item.cost+'개';
   card.setAttribute('aria-label',item.title+' · '+status);
   card.dataset.state=item.equipped?'on':item.owned?'mine':'shop';
   card.append(thumb(item.id));
   const title=document.createElement('span');title.textContent=item.title;
   const label=document.createElement('small');
   if(item.owned)label.textContent=status;
   else label.innerHTML=star+item.cost;
   card.append(title,label);
   card.onclick=()=>choose(selected===item.id?null:item.id);
   goods.append(card);
  }
  if(!items.length){
   const empty=document.createElement('p');
   empty.textContent='아직 고른 물건이 없어.';
   const go=document.createElement('button');
   go.textContent='상점 둘러보기';go.onclick=()=>view(false);empty.append(go);
   goods.append(empty);
  }
  goods.scrollTop=scroll;
  if(focus)goods.querySelector('[data-item="'+focus+'"]')?.focus({preventScroll:true});
 }
 function choose(id,notice=''){
  selected=id;
  const item=target();
  for(const card of goods.querySelectorAll('[data-item]'))card.setAttribute('aria-pressed',String(card.dataset.item===selected));
  preview=item&&!item.equipped?{...worn,[item.category]:item}:null;
  $('#preview-tag').hidden=!preview;
  $('#spot').dataset.preview=preview?item.id:'';
  buy.hidden=true;learn.hidden=false;learn.textContent='문제 풀기';
  let title=owned?'내 물건':'물건을 골라 봐!',hint=owned?'갖고 있는 물건은 언제든 바꿀 수 있어.':'누르면 내 모습을 미리 볼 수 있어.';
  if(item){
   title=item.title;
   const left=item.cost-balance.available;
   if(item.owned||left<=0){
    buy.hidden=false;learn.hidden=true;
    buy.textContent=item.equipped?'빼기':item.owned?'착용하기':'별 '+item.cost+'개로 사기';
    hint=item.owned?(item.equipped?'지금 쓰고 있어.':'별을 쓰지 않고 바꿀 수 있어.'):'사고 나면 별 '+(-left)+'개가 남아.';
   }else{
    hint='별 '+left+'개 더 모으면 살 수 있어.';
    learn.textContent='별 모으기';
   }
  }
  $('#product').textContent=title;
  $('#receipt').textContent=notice||hint;
  redraw();
 }
 function view(mine){
  owned=mine;category='all';choose(null);list(true);
 }
 function refresh(next,notice='',reset=false){
  const switched=next!==who;
  who=next;
  worn=readGifts(who);
  if(switched){
   category='all';owned=false;subject=null;selected=null;
   if(study.open)study.close();
  }
  filters();
  if(!catalog)return;
  balance=Progress.withRenderSnapshot(()=>Rewards.wallet(catalog,who));
  $('#stars').textContent=balance.available;
  $('#balance').setAttribute('aria-label','쓸 수 있는 별 '+balance.available+'개 · 별 모으기');
  if((switched||reset)&&location.hash==='#shop'){
   const wish=byId(balance.items,stored(who));
   if(wish&&!wish.owned&&WARDROBE_SLOTS.includes(wish.category)){
    category=wish.category;selected=wish.id;
   }
  }
  list(switched||reset);choose(selected,notice);
  if(selected&&reset)goods.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
 }
 function start(){
  if(loading||catalog)return;
  loading=true;
  loadCatalog().then(data=>{
   catalog=data;Progress.configureCatalog(data);refresh(who,'',true);
  }).catch(()=>{
   loading=false;
   $('#stars').textContent='–';
   $('#receipt').textContent='별을 확인할 수 없어. 다시 열어 봐.';
   const retry=document.createElement('button');retry.className='gem';retry.textContent='다시 열기';retry.onclick=start;
   goods.replaceChildren(retry);
  });
 }
 function apply(){
  const item=target();
  if(!item||buy.hidden||buy.disabled)return;
  let message;
  try{
   if(item.equipped)Rewards.unequipCategory(item.category,who);
   else if(item.owned)Rewards.equipReward(item.id,who);
   else{
    const result=Rewards.purchaseReward(item.id,catalog,who);
    if(!result.ok){
     refresh(who,result.reason==='storage-unavailable'?'저장 공간을 확인해 줘. 별은 쓰지 않았어.':'별이 바뀌었어. 다시 확인해 봐.');return;
    }
    if(stored(who)===item.id)write(wishKey(who),null);
    message=result.duplicate?'이미 갖고 있어.':'내 물건에 담았어! 별 '+result.wallet.available+'개가 남았어.';
   }
   if(!Rewards.rewardStorageAvailable())message='저장 공간을 확인해 줘. 다음에 다시 골라 줘.';
   refresh(who,message);
   // A second tap at the same location must not undo a purchase.
   if(message){buy.disabled=true;setTimeout(()=>{buy.disabled=false},500)}
  }catch{refresh(who,'물건을 저장하지 못했어. 다시 확인해 봐.')}
 }
 function openStudy(){
  const item=target(),goal=item&&!item.owned?item:null;
  const total=balance?.available||0;
  $('#target-name').textContent=goal?goal.title:'내 별 '+total+'개';
  $('#target-text').textContent=goal?(total>=goal.cost?'지금 살 수 있어!':'별 '+(goal.cost-total)+'개 더 모으기'):'풀고 싶은 과목을 골라 봐.';
  $('#goal').hidden=!goal;
  $('.target canvas').hidden=!goal;
  if(goal){
   itemArt($('.target canvas'),goal.id);
   $('#goal').max=goal.cost;$('#goal').value=total;
   $('#goal').setAttribute('aria-label',goal.title+'에 필요한 별 '+goal.cost+'개 중 '+Math.min(goal.cost,total)+'개');
  }
  study.showModal();
  const owner=who;
  $('#subjects').replaceChildren();
  $('#practice').href='../early/?who='+who+'#fit/ma';
  $('#guidance').textContent='어려울 땐 힌트를 써도 좋아.';
  import('./next-lesson.js').then(({lessonPlan,subjects})=>{
   if(!study.open||owner!==who)return;
   const select=id=>{
    const plan=lessonPlan(who,id);
    subject=plan.subject;
    for(const b of $('#subjects').children)b.setAttribute('aria-pressed',String(b.dataset.subject===subject));
    $('#guidance').textContent=plan.message;
    $('#practice').textContent=plan.title;
    $('#practice').href=plan.href;
   };
   for(const s of subjects){
    const button=document.createElement('button');
    button.dataset.subject=s.id;button.textContent=s.name.replace(' 놀이','');
    button.onclick=()=>select(s.id);$('#subjects').append(button);
   }
   select(subject);
  }).catch(()=>{$('#practice').textContent='수학 맞춤 문제 풀기'});
  $('#practice').onclick=()=>write(wishKey(who),goal?.id||null);
 }
 $('#owned').onclick=()=>view(true);$('#browse').onclick=()=>view(false);
 $('#balance').onclick=learn.onclick=openStudy;
 buy.onclick=apply;
 return {
  load(next){
   const changed=who!==next;
   refresh(next);start();
   if(changed)restoreIndex(next).then(()=>{if(who===next&&catalog)refresh(next)}).catch(()=>{
    if(who===next)$('#receipt').textContent='학습 기록을 다 읽지 못했어. 옷장을 다시 열어 봐.';
   });
  },
  refresh:()=>refresh(who),
  get worn(){return worn},
  get outfit(){return preview||worn},
  get previewing(){return !!preview},
  cancel(){choose(null)}
 };
}
