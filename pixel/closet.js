import {createWardrobe} from './wardrobe.js';
import {readGifts,giftKey} from './gifts.js';
import {drawPet} from './treat-art.js';
import {readPick,savePick,selectionKey,isTemporary} from './preferences.js';
import {learner} from '../platform/learner.js';
import {people,looks,sheets,walker} from './sprites.js';
import {paint} from './platform.js';
import {decorate} from './icons.js';
import {openWalk} from './walk.js?v=56';

const $=s=>document.querySelector(s);
const kids=Object.keys(people);
const choices=[...document.querySelectorAll('[data-look]')];
const peopleButtons=[...document.querySelectorAll('[data-who]')];
const pair=$('#together');
const stage=$('#stage');
const study=$('#study');
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const directions=['front','right','back','left'];
const directionWords=['앞모습','오른쪽','뒷모습','왼쪽'];
const title=who=>people[who]+'의 옷장';
function chooseWho(){
  const id=new URL(location.href).searchParams.get('who');
  return kids.includes(id)?id:learner();
}
let who=chooseWho(),variant=readPick(who)??0;
let currentImages=null,angle=0,pose='',start=0,last=0,request=0,walking=false;
let loadingId=0;
const draft={};
decorate(document);
const shop=createWardrobe(()=>{if(currentImages){updateLabels();resume()}});
function updateLabels(message=''){
 const picked=readPick(who);
 $('#home').href='../village/?who='+who;
 for(const button of peopleButtons)button.setAttribute('aria-pressed',String(button.dataset.who===who));
 choices.forEach((el,i)=>{
   el.querySelector('span').textContent=looks[who][i];
   el.setAttribute('aria-label',looks[who][i]+(i===picked?' · 내가 고른 모습':''));
   el.setAttribute('aria-pressed',String(variant===i));
   el.classList.toggle('picked',i===picked);
 });
 stage.setAttribute('aria-label',title(who)+' · 세 가지 모습');
 const preview=shop.previewing;
 $('#save span').textContent=preview?'미리 보기 끝':picked===variant?'저장했어':'모습 저장';
 $('#save').setAttribute('aria-label',preview?'미리 보기 끝내기':'기본 모습 저장');
 $('#save').disabled=!preview&&picked===variant;
 $('#status').textContent=message||(picked===variant?
   isTemporary(who)?'지금 이 화면에서만 기억할게.':people[who]+'의 '+looks[who][picked]+' · 이 기기에 저장했어!':
   picked===null?'마음에 드는 기본 모습을 골라 봐!':'기본 모습 · '+looks[who][picked]);
}
function describe(message){
 $('#description').textContent=people[who]+' · '+looks[who][variant]+' · '+message;
}
function render(now=performance.now(),full=false){
 if(!currentImages||walking||pair.open)return;
 const elapsed=now-start;
 if(elapsed>=(pose==='wave'?920:660))pose='';
 const outfit=shop.outfit;
 const state={outfit,selected:true,face:directions[angle],act:pose,elapsed,time:calm.matches?0:now};
 paint($('#spot canvas'),currentImages,who,variant,state);
 choices.forEach((el,i)=>{
   if(full)paint(el.querySelector('canvas'),currentImages,who,i,{thumb:true});
 });
}
function tick(now){
 request=0;
 if(walking||document.hidden||study.open||pair.open||!currentImages)return;
 if(now-last>=(pose?30:90)){
   render(now);last=now;
 }
 if(!calm.matches||pose)request=requestAnimationFrame(tick);
}
function resume(){
 cancelAnimationFrame(request);render(performance.now(),true);request=requestAnimationFrame(tick);
}
function perform(kind){
 if(!currentImages||walking||pair.open)return;
 angle=kind==='turn'?(angle+1)%4:0;
 pose=kind==='turn'?'':kind;
 start=performance.now();
 describe(pose==='wave'?'안녕!':pose==='jump'?'점프!':directionWords[angle]);
 resume();
}
function presentError(){
 const notice=$('.loading');
 notice.textContent='그림을 불러오지 못했어. ';
 const retry=document.createElement('button');
 retry.textContent='다시 열기';retry.className='gem';
 retry.addEventListener('click',()=>load(who));
 notice.append(retry);
}
async function load(next){
 const id=++loadingId;
 who=next;
 variant=draft[who]??readPick(who)??0;
 currentImages=null;angle=0;pose='';shop.load(who);
 stage.setAttribute('aria-busy','true');$('.loading').textContent='옷장을 여는 중…';
 updateLabels();
 for(const b of document.querySelectorAll('footer button,#pair'))b.disabled=true;
 try{
   const ready=await sheets(who);
   if(id!==loadingId)return;
   currentImages=ready;
   stage.setAttribute('aria-busy','false');
   for(const b of document.querySelectorAll('footer button,#pair'))b.disabled=false;
   updateLabels();describe('앞모습');resume();
 }catch{if(id===loadingId)presentError();}
}
function switchPerson(next){
 const link=new URL(location.href);
 link.searchParams.set('who',next);
 history.replaceState(history.state,'',link);
 load(next);
}
peopleButtons.forEach(el=>el.addEventListener('click',()=>switchPerson(el.dataset.who)));
choices.forEach((el,i)=>el.addEventListener('click',()=>{
 if(!currentImages)return;
 variant=i;draft[who]=i;
 updateLabels();perform('wave');
}));
for(const id of ['turn','wave','jump'])$('#'+id).addEventListener('click',()=>perform(id));
$('#save').addEventListener('click',()=>{
 if(!currentImages)return;
 if(shop.previewing){shop.cancel();return}
 savePick(who,variant);
 updateLabels();perform('jump');
});
$('#walk').addEventListener('click',event=>{
 if(!currentImages||walking)return;
 event.currentTarget.focus({preventScroll:true});
 walking=true;
 try{
   const outfit=shop.worn,draw=walker(currentImages,who,variant,outfit);
   openWalk({who,variant,draw(c,x,y,h,dir,moving,t,celebrate){
     draw(c,x,y,h,dir,moving,t,celebrate);
     if(outfit.friend)drawPet(c,outfit.friend.id,x+(x<25?19:-19),y-7,calm.matches?0:t/1000);
   },onClose(){
     walking=false;angle=0;pose='';resume();
   }});
 }catch{
   walking=false;resume();
   $('#status').textContent='정원을 열지 못했어. 다시 눌러 봐.';
 }
});
async function openPair(){
 if(!currentImages||pair.open||walking)return;
 $('#pair').focus({preventScroll:true});
 pair.showModal();
 const holder=$('#twins');
 holder.textContent='두 사람을 부르는 중…';
 pair.querySelector('p').textContent='';
 try{
  const all=await Promise.all(kids.map(sheets));
  if(!pair.open)return;
  holder.replaceChildren();
  kids.forEach((kid,i)=>{
    const b=document.createElement('button');
    b.className='twin';
    const saved=readPick(kid),look=saved??draft[kid]??0;
    const canvas=document.createElement('canvas');canvas.width=224;canvas.height=262;
    const name=document.createElement('span'),desc=document.createElement('small');
    name.textContent=people[kid];desc.textContent=saved===null?'아직 고르는 중':looks[kid][look];
    b.setAttribute('aria-label',title(kid)+' 열기 · '+desc.textContent);
    b.append(canvas,name,desc);holder.append(b);
    paint(canvas,all[i],kid,look,{act:saved===null?'':'wave',outfit:readGifts(kid)});
    b.addEventListener('click',()=>{draft[kid]=look;pair.close();switchPerson(kid);});
  });
  pair.querySelector('p').textContent=kids.every(k=>readPick(k)!==null)?
    '캐릭터를 누르면 옷장으로 돌아가요.':'옷장으로 돌아가서 마음에 드는 모습을 골라 봐!';
 }catch{
  holder.textContent='다시 열어서 두 사람을 불러 봐.';
 }
}
$('#pair').addEventListener('click',openPair);
$('#close').addEventListener('click',()=>pair.close());
pair.addEventListener('close',resume);
calm.addEventListener('change',resume);
study.addEventListener('close',resume);
window.addEventListener('pageshow',()=>{updateLabels();shop.refresh();resume();});
document.addEventListener('visibilitychange',resume);
window.addEventListener('storage',event=>{
 if(event.key===selectionKey(who)||event.key===null)updateLabels();
 if(!event.key||[giftKey,'sparkle-learning-progress-v3','fairy-math-garden-v1'].includes(event.key)||event.key.startsWith('mv-trace-items-v1:'+who+':'))shop.refresh();
});
window.addEventListener('keydown',e=>{
 if(walking||pair.open||study.open||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
 if(e.key==='Escape'&&shop.previewing){shop.cancel();return}
 if(e.target.closest('#shop'))return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();const i=(variant+(e.key==='ArrowLeft'?2:1))%3;
  choices[i].focus({preventScroll:true});choices[i].click();
 }
});
load(who).then(()=>{
 const url=new URL(location.href);
 if(url.searchParams.get('walk')==='1'&&currentImages){
   url.searchParams.delete('walk');
   history.replaceState(history.state,'',url);
   $('#walk').click();
 }
});
