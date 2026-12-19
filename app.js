import {schoolPaper} from './platform/school-paper.js?v=71';
import {reviewLines} from './platform/voice-text.js?v=66';
import {schoolArt} from './pixel/school-art.js';
import {looks} from './pixel/sprites.js';
import {drawWearIcon} from './pixel/wear-art.js';
import {drawTreatIcon} from './pixel/treat-art.js';
import {readPick} from './pixel/preferences.js';
import {earnedStars,renderReviewShelf,roundRecap,showStampGroup} from './platform/round-recap.js?v=71';
import {mountLessonPlay} from './lesson-play.js?v=66';
import {loadLearningData} from './platform/learning-data.js';
import {installQuestionViewport,revealQuestionControl} from './question-viewport.js?v=54';
import {mountScanViewer} from './scan-viewer.js?v=54';
import {playfulScene,updatePlayfulSelection} from './platform/playful.js?v=66';
import {speakNarration,stopNarration} from './platform/narration.js?v=66';
import {SUBJECTS,loadGame} from './platform/catalog.js';
import * as Progress from './platform/progress.js';
import * as HanjaUI from './platform/hanja-ui.js?v=59';
import * as Growth from './platform/growth.js';
import * as Progression from './platform/progression.js?v=pond-v22-20261017';
import * as LearningDirector from './platform/learning-director.js?v=54';
import * as ParentDashboard from './platform/parent-dashboard.js?v=54';
import * as Settings from './platform/settings.js';
import {answerText,responseText} from './platform/activities.js';
import {renderCountPicture} from './platform/count-picture.js';
import {choiceOrder} from './platform/choice-order.js';
import * as ActivityUI from './platform/activity-ui.js';
import * as Rewards from './platform/rewards.js';
import * as VillageState from './village/village-state.js?v=unified-20261013';
import * as RelationshipState from './village/relationship-state.js?v=ecology-v19-20261015';
import * as EcologyState from './village/ecology-state.js?v=ecology-v19-20261015';
import * as CloudSync from './platform/cloud-sync.js?v=canonical-v35-20261023';
import * as Resources from './platform/resource-economy.js';
import * as PlayBalance from './platform/play-balance.js?v=child-ux-v33-20261020';
import * as Careers from './village/career-state.js?v=career-v25-20261019';
import {initMotion} from './pixel/lesson-sparks.js';
import {learningHome} from './platform/learning-home.js?v=63';
import {CONTENT_ROOMS,roomFor,decorateCountedObjects} from './platform/content-art-v45.js?v=interiors-v45-20261105';
import * as Baskets from './platform/concept-baskets.js';
import * as BasketsUI from './platform/concept-baskets-ui.js?v=59';
import {lessonFor, thinkingHint} from './platform/lesson-book.js';
import {storageGuide} from './platform/storage-guide.js';

const app=document.querySelector('#app');
const personal=s=>Settings.personalize(s,Progress.learner(),Progress.LEARNERS[Progress.learner()].name);
const esc=s=>String(personal(s??'')).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const AWARDS=[{stars:30,emoji:'🌱',name:'호기심 새싹'},{stars:100,emoji:'🌼',name:'발견의 꽃'},{stars:250,emoji:'🦋',name:'생각 나비'},{stars:500,emoji:'👑',name:'배움의 요정'}];
const REFLECTIONS={math:'어떤 방법으로 셌는지 가족이나 함께 있는 사람에게 알려 줄까?',korean:'오늘 배운 낱말로 우리 가족 이야기를 만들어 볼까?',english:'오늘 만난 영어 단어를 집에서 찾아볼까?',hanja:'오늘 만난 한 글자를 직접 쓰고 뜻을 말해 볼까?'};
let catalog=[],filter='all',currentGame=null,view='home',error='',modal=null,lastFocus=null,loading=false,showAll=false,modeFilter='all',adaptiveNotice='',learningPurpose='',parentDashboardWho='tae',initialModal='',cloudMessage='',cloudBusy=false;
let loadGeneration=0,roundOwner=null,draftKey='',draft=null,lastResourceGain=null;
let selectedChoice=null,choicesVisible=false,questionPaneKey='',transcriptVisible=false,hintVisible=false,retryShownAt=0,retryHinted=false;
let initialGame='';
const basketView=BasketsUI.createViewState();
const isBaskets=()=>currentGame?.id===Baskets.GAME_ID;
const BOOK_GRADES=[['K','기초 놀이'],['G1','초등 1학년'],['G2','초등 2학년'],['G3','초등 3학년'],['G4','초등 4학년'],['G5','초등 5학년'],['G6','초등 6학년'],['M','중등 공통'],['M1','중등 1학년'],['M2','중등 2학년'],['M3','중등 3학년']];
const bookGrades=Object.fromEntries(Object.entries(Progress.LEARNERS).map(([who,p])=>[who,p.defaultGrade]));
const hanjaBands=['H8','H7II','H7','H6II','H6','H5II','H5','H4II','H4','H3II','H3'];
const hanjaGrades={tae:'H8',se:'H8'};let hanjaShown=new Set();
let growthSubject='math',collectionTab='rewards',collectionPage=0,rewardCategory='all',rewardFilter='all',retrying=false,retryAnswer=null,companionMessage='',notice='';
const motion=initMotion(document.querySelector('#motion-stage'));
const pageSize=()=>window.innerWidth<700?1:3;
let renderWallet=null;
const wallet=()=>renderWallet??Rewards.wallet(catalog,Progress.learner());
const subjectWallet=()=>Resources.wallet(catalog,Progress.learner());
function resourceStrip(){const w=subjectWallet();return `<div class="subject-resource-strip" aria-label="과목별 배움 재료">${Resources.RESOURCE_SUBJECTS.map(subject=>{const resource=Resources.RESOURCE_TYPES[subject];return `<span><b>${resource.emoji} ${resource.name}</b><strong>${w.available[subject]}</strong></span>`;}).join('')}</div>`;}
const NATIVE_REWARDS=new Set(["star_yellow","star_blue","star_purple","star_rainbow","seed","sprout","bud","bloom","gift","heart","badge_book","badge_leaf","badge_crown","magic_dust"]);
function nativeRewardArt(id,className=''){
 if(!NATIVE_REWARDS.has(id))return '';
 const css=String(className).replace(/[^a-zA-Z0-9 _-]/g,'');
 return `<img class="native-art ${css}" src="${schoolArt(id)}" alt="" aria-hidden="true" width="48" height="48" decoding="async" loading="lazy">`;
}
function nativeProgressArt(answered,total){
 if(!Number.isInteger(total)||total<=0)return 'seed';
 const count=Number.isFinite(answered)?Math.min(total,Math.max(0,Math.floor(answered))):0;
 return count===0?'seed':count>=total?'bloom':count/total<.5?'sprout':'bud';
}
function nativeStarArt(subject){
 return subject==='korean'?'star_purple':subject==='english'?'star_blue':'star_yellow';
}
function nativeGiftArt(item){
 const direct={'sun-spark':'star_yellow','ocean-stars':'star_blue','galaxy-glow':'star_purple','rainbow-orbit':'star_rainbow','mark-heart':'heart','mark-leaf':'sprout','mark-flower':'bloom'};
 return (Object.hasOwn(direct,item?.id)?direct[item.id]:'')||(item?.kind==='family'?'gift':'');
}
// Use the same item art for the gift shelf and the dressing room.
const giftImages=new Map();
function giftArt(item){
 if(!item.wardrobe&&item.category!=='friend')return nativeRewardArt(nativeGiftArt(item))||item.emoji;
 if(!giftImages.has(item.id)){
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=32;
   const ctx=canvas.getContext('2d');
   if(!ctx)return item.emoji;
   const draw=['snack','drink','friend'].includes(item.category)?drawTreatIcon:drawWearIcon;
   draw(ctx,item.id);
   giftImages.set(item.id,canvas.toDataURL());
 }
 return `<img src="${giftImages.get(item.id)}" width="48" height="48" alt="" style="image-rendering:pixelated">`;
}
function nativeBadgeArt(badge){
 if(badge?.unlocked!==true)return 'seed';
 const earned={'first-round':'badge_leaf','three-subjects':'badge_book','try-again':'badge_crown','two-days':'star_rainbow'};
 return Object.hasOwn(earned,badge.id)?earned[badge.id]:'seed';
}
// Bebsu artwork is an independent math-learning companion, never a replacement
// for either child's fairy avatar. All paths are fixed, imported local assets.

function bebsuArt(file,alt='',className=''){
 if(!/^[a-z0-9_/-]+[.](?:webp|png)$/.test(file))return '';
 const css=String(className).replace(/[^a-zA-Z0-9 _-]/g,'');
 return `<img class="bebsu-art ${css}" src="${schoolArt(file.includes('states/')?'owl':file.includes('review')?'sprout':'star')}" alt="${esc(alt)}" decoding="async" loading="lazy">`;
}
const isBebsuMath=()=>currentGame?.sourceGroup==='bebsu'&&currentGame?.subject==='math';
function bebsuCompanion(stage='ready'){
 const se=Progress.learner()==='se';
 const file=stage==='success'?(se?'states/pink-active-helper.webp':'states/brown-active-explorer.webp')
   :stage==='retry'?(se?'states/pink-ready-baby.webp':'states/brown-ready-helper.webp')
   :se?'states/pink-ready-helper.webp':'states/brown-ready-explorer.webp';
 return bebsuArt(file,stage==='success'?'기뻐하는 뱁수':stage==='retry'?'다시 함께 생각하는 뱁수':'수학을 돕는 뱁수','bebsu-companion-art');
}
function bebsuSuccessBadge(badge){
 if(badge?.unlocked!==true)return nativeRewardArt('seed');
 const art={'first-round':'badges/first-answer.png','try-again':'badges/review.png','two-days':'badges/steady.png'}[badge.id];
 return art?bebsuArt(art,'','bebsu-badge-art'):nativeRewardArt(nativeBadgeArt(badge));
}
function nativeRoundCue(round){
 const total=round.ids.length,count=Math.min(total,round.answers.length);
 return `<span class="round-growth" data-stage="${nativeProgressArt(count,total)}">${nativeRewardArt(nativeProgressArt(count,total))}<span>답 ${count}/${total}</span></span>`;
}
const portrait=(who,extra='')=>`<span class="fairy-portrait ${who} ${extra}" role="img" aria-label="${looks[who][readPick(who)??0]}"></span>`;
const buddyName=()=>looks[Progress.learner()][readPick(Progress.learner())??0];
function buddyMode(){const r=currentRound();if(view==='quiz'&&r?.finished)return 'finished';if(view==='quiz'&&r?.answers[r.index]&&!retrying)return r.answers[r.index].correct?'success':'retry';if(retryAnswer)return retryAnswer.correct?'success':'retry';return view==='quiz'?'thinking':'welcome';}
function buddy(){const look=wallet().look,who=Progress.learner(),r=currentRound(),a=r?.answers[r.index],mode=buddyMode();let text=companionMessage;if(!text){if(mode==='finished')text=who==='tae'?'오늘 발견한 것을 한 가지 들려줄래?':'오늘 마음은 어떤 그림이야?';else if(mode==='success')text=who==='tae'?'네가 고른 답을 확인했어. 어떤 방법이었는지 말해 볼까?':'네가 고른 답을 찾았구나!';else if(mode==='retry')text=who==='tae'?'다른 방법도 찾아보자. 다시 연습할 수 있어.':'괜찮아. 같이 다시 해보자.';else if(mode==='thinking')text=who==='tae'?'그림과 이야기를 보고 네 생각을 골라 줘.':'듣고, 그림을 보고, 하나씩 골라 봐.';else text=who==='tae'?'태희야, 오늘의 첫걸음을 골라 볼까?':'세희야, 오늘의 첫걸음을 골라 볼까?';}return `<aside class="companion-strip ${who} ${mode}"><div class="companion-portrait">${portrait(who)}<span class="fairy-name">${esc(look.title?.label||buddyName())}</span>${look.friend?`<span class="gift-friend" data-gift-id="${look.friend.id}" role="img" aria-label="${esc(look.friend.title)}">${look.friend.emoji}</span>`:''}${look.mark?`<span class="gift-mark" role="img" aria-label="${esc(look.mark.title)}">${nativeRewardArt(nativeGiftArt(look.mark))||look.mark.emoji}</span>`:''}${look.light?`<span class="gift-light" role="img" aria-label="${esc(look.light.title)}">${nativeRewardArt(nativeGiftArt(look.light))||look.light.emoji}</span>`:''}</div><div class="buddy-message"><small>${currentLearner().name}의 학습 친구</small><p id="buddy-message">${esc(text)}</p></div><button class="buddy-help" data-action="buddy-help" aria-label="요정에게 도움 받기">${view==='quiz'?'같이 보기':'인사하기'}<span aria-hidden="true">✦</span></button></aside>`;}
function positionMotion(){const box=document.querySelector('.companion-portrait')?.getBoundingClientRect(),host=document.querySelector('#motion-stage');if(host)host.hidden=!box;if(box&&host){Object.assign(host.style,{left:box.left-12+'px',top:box.top-8+'px',width:box.width+24+'px',height:box.height+16+'px'});}}
function pages(total,size,current,action){const count=Math.max(1,Math.ceil(total/size));return `<div class="pager"><button class="secondary" data-action="${action}" data-direction="-1" ${current<=0?'disabled':''} aria-label="이전 페이지">이전</button><span aria-live="polite">${current+1} / ${count}</span><button class="secondary" data-action="${action}" data-direction="1" ${current>=count-1?'disabled':''} aria-label="다음 페이지">다음</button></div>`;}
try{const params=new URLSearchParams(location.search),requested=params.get('view'),who=params.get('who'),subject=params.get('subject');if(who==='tae'||who==='se')Progress.selectLearner(who);const requestedGame=params.get('game');if([Baskets.GAME_ID,'growth-english-1','magic-g5-challenge','clue-library','kind-dialogue','number-picnic','sharing-kitchen','growth-math-1','growth-korean-1','word-forest','phonics-train','listening-missions','day-order','block-patterns'].includes(requestedGame))initialGame=requestedGame;if(['math','korean','english'].includes(subject))filter=subject;if(subject==='hanja')view='hanja';if(['collection','workbooks','hanja','growth'].includes(requested))view=requested;else if(requested==='parents')initialModal='parents';for(const key of [...params.keys()])if(!['view','who','subject'].includes(key))params.delete(key);params.delete('view');params.delete('who');params.delete('subject');if(location.search)history.replaceState(history.state,'',location.pathname+location.hash);}catch{}
let setupNotice=Settings.consumeSetupFragment();
const activityDraft=q=>{const key=Progress.learner()+':'+currentGame.id+':'+currentRound().id+':'+q.id;if(key!==draftKey){draftKey=key;draft=ActivityUI.createDraft(q);}return draft;};
const currentLearner=()=>Progress.LEARNERS[Progress.learner()];
const published=()=>catalog.filter(g=>g.status==='published');
const adventures=()=>published().filter(g=>g.sourceGroup!=='bebsu');
const workbooks=()=>published().filter(g=>g.sourceGroup==='bebsu');
function overview(){
 const summary=Progress.summary(catalog);
 return {...summary,stars:wallet().lifetime,
   games:summary.games.map(game=>({...game,stars:game.mastered*10}))};
}
// The replay is a view of one question. The saved round stays finished.
let replay=null, completedId='';
const practiced=new Set();
const currentRound=()=>replay||(currentGame?Progress.gameProgress(currentGame.id).round:null);
const currentQuestion=()=>{const r=currentRound();return r&&currentGame.questions.find(q=>q.id===r.ids[r.index]);};
function stopSound(){stopNarration();const status=document.querySelector('#voice-status');if(status)status.textContent='';}
function narrationStatus(message){const status=document.querySelector('#voice-status');if(status)status.textContent=message;}
function focusQuestionControl(node){if(node){revealQuestionControl(node);node.focus({preventScroll:true});}}
function move(next){replay=null;companionMessage='';notice='';retrying=false;retryAnswer=null;if(next!=='quiz')learningPurpose='';lastResourceGain=null;loadGeneration++;loading=false;stopSound();view=next;error='';render();window.scrollTo({top:0,behavior:'instant'});document.querySelector('main h1,main h2')?.focus({preventScroll:true});}
function header(){
 const p=currentLearner(),w=wallet();
 if(view!=='quiz'){
   const young=Progress.learner()==='se';
   const navItem=([id,label,image])=>`<button data-action="${id}" ${id===view?'class="active" aria-current="page"':''}>${image?`<img src="${schoolArt(image)}" alt="" width="28" height="28">`:''}${label}</button>`;
   const main=young?[['home','놀이','bunny'],['collection','선물','chest']]:
     [['home','문제 놀이'],['workbooks','수학 문제집'],['hanja','한자 카드'],['growth','내 기록'],['collection','선물']];
   const extra=young?`<details class="other-lessons"><summary>더 보기</summary>
     <div>${[['growth','내 기록'],['hanja','한자 카드'],['workbooks','수학 문제집']].map(navItem).join('')}</div></details>`:'';
   return `<header class="header">
     <a class="brand" href="./village/?who=${Progress.learner()}" aria-label="마법마을로 돌아가기"><span aria-hidden="true">‹</span><img src="${schoolArt('crystal')}" alt="" width="39" height="39">마을로</a>
     <nav class="nav" aria-label="주 메뉴">${main.map(navItem).join('')}${extra}</nav>
     <div class="user-controls">
       <button class="header-star" data-action="collection" aria-label="쓸 수 있는 별 ${w.available}개"><img src="${schoolArt('star')}" alt="" width="28" height="28">${w.available}</button>
       <button class="profile-button" data-action="profiles" aria-label="아이 바꾸기, 현재 ${p.name}">${p.name}</button>
     </div>
   </header>`;
 }
 return `<header class="header"><button class="brand" data-action="home" aria-label="반짝 배움터 처음으로"><span class="brand-star" aria-hidden="true">${nativeRewardArt('magic_dust')}</span><span><small>TAEHEE & SEHEE</small>반짝 배움터</span></button><nav class="nav" aria-label="주 메뉴">${[['home','놀이'],['workbooks','수학'],['hanja','한자'],['growth','성장'],['collection','별 선물']].map(([id,label])=>`<button data-action="${id}" class="${view===id?'active':''}" ${view===id?'aria-current="page"':''}>${label}</button>`).join('')}</nav><div class="user-controls"><button class="header-star" data-action="collection" aria-label="쓸 수 있는 별 ${w.available}개">${nativeRewardArt('star_yellow')} ${w.available}</button><button class="profile-button" data-action="profiles" aria-label="아이 바꾸기, 현재 ${p.name}">${portrait(Progress.learner(),'tiny')}${p.name}</button></div></header>`;}
function footer(){return `<footer class="footer"><a href="./village/?who=${Progress.learner()}">마법마을로 돌아가기</a><button data-action="parents">보호자 학습 현황</button></footer>`;}
function currentLearningPlan(subjectOverride=''){
 const goal=Progression.goal(Progress.learner()).id;
 const preferred=['math','korean','english'].includes(subjectOverride)?subjectOverride:['math','korean','english'].includes(goal)?goal:'';
 return LearningDirector.plan(catalog,{who:Progress.learner(),preferredSubject:preferred});
}
function home() {
 return learningHome({
   who:Progress.learner(), filter, modeFilter, showAll, plan:currentLearningPlan(filter),
   summary:overview(), games:published(), library:adventures(), esc, resources:resourceStrip(), loading
 });
}
function workbookHome(){
 const banks=workbooks(),who=Progress.learner();
 const available=BOOK_GRADES.filter(([id])=>banks.some(g=>g.gradeBand===id));
 if(!available.length)return '<p class="empty">수학 문제집을 준비하고 있어요.</p>';
 if(!available.some(([id])=>id===bookGrades[who]))bookGrades[who]=available[0][0];
 const grade=bookGrades[who],books=banks.filter(g=>g.gradeBand===grade);
 const suggestion=Progress.workbookSuggestion(grade);
 const options=available.map(([id,label])=>`<option value="${id}" ${grade===id?'selected':''}>${label}</option>`).join('');
 const cards=books.map(game=>{
   const record=Progress.gameProgress(game.id,who);
   const round=record.round&&!record.round.finished?record.round:null;
   const image=game.id.endsWith('-original')?'book':'abacus';
   return `<article class="study-book">
     <img src="${schoolArt(image)}" width="68" height="68" alt="">
     <div><h2>${esc(game.title)}</h2><p>${esc(game.description)}</p>
       <small>${round?'풀던 문제 '+(round.index+1)+' / '+round.ids.length:'한 판 '+currentLearner().roundSize+'문제'}</small></div>
     <button class="trail-button game-launch" data-action="play" data-game="${game.id}" ${loading?'disabled':''}>${round?'이어서 풀기':'풀어 보기'}</button>
   </article>`;
 }).join('');
 return `<section class="study-page workbook-screen">
   <div class="study-heading"><h1 tabindex="-1">${currentLearner().name}의 수학 문제집</h1>
   <label for="grade-select">학년 <select id="grade-select">${options}</select></label></div>
   ${suggestion?`<p class="workbook-suggestion">서로 다른 ${suggestion.distinct}문제를 풀었어요. <button class="secondary" data-action="suggested-grade" data-grade="${suggestion.next}">${esc(BOOK_GRADES.find(([id])=>id===suggestion.next)?.[1])} 문제집 보기</button></p>`:''}
   <div class="study-books">${cards}</div>
   <p class="note">모은 별은 선물에 쓸 수 있어요. 내 기록에서 단계별로 푼 문제를 볼 수 있어요.</p>
 </section>`;
}
function hanjaHome(){return HanjaUI.renderHanjaHome({catalog,who:Progress.learner(),selected:hanjaGrades[Progress.learner()],flipped:hanjaShown});}
const imagePath=(q,kind)=>{const path=q?.[kind==='solution'?'solutionImage':'problemImage'];return typeof path==='string'&&/^\.\/assets\/bebsu\/math\/[a-f0-9]{16}\.png$/.test(path)?path:null;};
function sourceImageLabel(q,kind){const recovery=q.provenance?.[kind==='solution'?'solutionImage':'problemImage']?.recovery,number=q.provenance?.examQuestionNo;return recovery?.method?.includes('page_fallback')?`원본 ${kind==='solution'?'자료':'문제'}${Number.isInteger(number)?' · '+number+'번 확인':''}`:kind==='solution'?'원본 풀이':'원본 문제';}
function sourceImage(q,kind){const path=imagePath(q,kind);if(!path)return '';const label=sourceImageLabel(q,kind);return `<figure class="source-figure"><button class="source-preview" data-action="image-open" data-image-kind="${kind}" aria-label="${label} 확대 · 표시하기"><img src="${path}" alt="${esc(q.title)} ${label} 그림"><span>${label} 확대 · 표시하기 ↗</span></button></figure>`;}

function growth(){
 const who=Progress.learner(),subject=growthSubject;
 const rec=Growth.recommendation(subject,catalog,who),stage=Growth.STAGES[rec.stage];
 const village=Progression.snapshot(catalog,who);
 const subjectChoices=['math','korean','english'].map(id=>
   `<button data-action="growth-subject" data-subject="${id}" aria-pressed="${subject===id}">${SUBJECTS[id].name}</button>`).join('');
 const stages=published().filter(g=>g.growth&&g.subject===subject).sort((a,b)=>a.stage-b.stage);
 const next=stages.find(g=>g.stage===rec.suggestedStage);
 const recent=rec.recentCount
   ? `도움 없이 푼 최근 ${rec.recentCount}번 중 ${Math.round(rec.recentCount*rec.accuracy)}번 맞혔어요.`
   : '혼자 풀어 본 기록이 쌓이면 다음 놀이를 추천해요.';
 const trail=stages.map(g=>{
   const level=Growth.STAGES[g.stage];
   const button=g.stage===rec.stage?'이어 배우기':'이 단계로 시작';
   return `<article class="trail-stop ${g.stage===rec.stage?'current':''}">
     <h3>${level.emoji} ${level.name}${g.stage===rec.stage?'<small>지금</small>':''}</h3><p>${esc(g.description)}</p>
     <button class="trail-button" data-action="stage" data-subject="${subject}" data-stage="${g.stage}">${button}</button>
   </article>`;
 }).join('');
 const goals=Object.values(Progression.GOALS).map(goal=>
   `<button data-action="growth-goal" data-goal="${goal.id}" aria-pressed="${village.goal.id===goal.id}">${goal.emoji} ${esc(goal.name)}</button>`).join('');
 return `<section class="study-page growth-screen">
   <div class="study-heading"><h1 tabindex="-1">${currentLearner().name}의 성장 정원</h1>
   <button class="text-button" data-action="growth-evidence">보호자와 기록 보기</button></div>
   <div class="shelf-subject" role="group" aria-label="성장 기록 과목">${subjectChoices}</div>
   <section class="trail-progress">
     <img src="${schoolArt('growth')}" width="105" height="105" alt="">
     <div><h2>${SUBJECTS[subject].name} · ${stage.name} 단계</h2><p>${recent}</p>
     <p>${rec.recentCount?esc(rec.reason):''}</p></div>
     ${next?`<button class="trail-button" data-action="play" data-game="${next.id}">${esc(next.title)} 해 보기</button>`:''}
   </section>
   <h2>단계 골라 배우기</h2><div class="trail-grid">${trail}</div>
   <section class="village-growth">
     <h2>${village.rank.emoji} ${esc(village.rank.name)} 마을</h2>
     <p>모험 ${village.rounds}회 · 발견한 문제 ${village.mastered}개 · 피어난 꽃 ${village.flowers}송이 · 쓸 수 있는 별 ${village.availableStars}개</p>
     ${village.next?`<label>다음 마을 · ${esc(village.next.name)} <progress max="100" value="${Math.round(village.rankProgress*100)}"></progress></label>`:''}
     <h3>마을을 어떻게 키울까요?</h3>
     <div class="trail-goals">${goals}</div><p>${esc(village.goal.description)}</p>
   </section>
   ${adaptiveNotice?`<p class="note">${esc(adaptiveNotice)}</p>`:''}
 </section>`;
}
const countedObjects=new Set();
function groupDescription(group){
 if(!group.count)return group.label+' 무리가 비어 있어요.';
 if(group.count>12)return group.label+' '+group.count+'개';
 return group.label+' 무리. '+Array(group.count).fill('하나').join(', ')+'.';
}
function picture(q,interactive=false){const v=q.visual;if(!v)return '';
 if(interactive&&['groups','counters'].includes(v.kind))return renderCountPicture(v,countedObjects,esc);
 if(v.kind==='groups')return `<div class="question-picture groups-picture" style="--group-count:${v.groups.length}">${v.groups.map(g=>`<div class="group-box"><p>${esc(g.label)}</p><div class="counter-group" role="img" aria-label="${esc(groupDescription(g))}">${Array.from({length:g.count},()=>`<span aria-hidden="true">${esc(g.emoji)}</span>`).join('')}</div></div>`).join('')}</div>`;
 if(v.kind==='bars'){const max=Math.max(...v.bars.map(b=>b.value));return `<div class="question-picture bars-picture">${v.bars.map(b=>`<div><p>${esc(b.label)}</p><div class="measure-track"><span style="width:${b.value/max*100}%;background:${b.label.includes('분홍')?'#d967a1':b.label.includes('노란')?'#e5b638':b.label.includes('초록')?'#519f69':'#a986d4'}"></span></div></div>`).join('')}</div>`;}
 if(v.kind==='fraction')return `<div class="question-picture"><p class="fraction-label">${esc(v.label)}</p><div class="fraction-bar" role="img" aria-label="똑같이 나눈 ${v.parts}조각 중 색칠한 ${v.filled}조각">${Array.from({length:v.parts},(_,i)=>`<span class="${i<v.filled?'filled':''}"></span>`).join('')}</div></div>`;
if(v.kind==='counters'){
 if(v.operator==='-')return `<div class="question-picture"><div class="counter-group" style="margin:auto;max-width:440px" role="img" aria-label="${v.left}개 중 ${v.right}개를 빼는 그림">${Array.from({length:v.left},(_,i)=>`<span style="${i>=v.left-v.right?'opacity:.28;text-decoration:line-through;text-decoration-color:#715384':''}">${esc(v.emoji)}</span>`).join('')}</div><p class="counter-caption">처음 ${v.left}개에서 ${v.right}개를 빼 보자.</p></div>`;
 return `<div class="question-picture"><div class="counters" role="img" aria-label="${v.left}개와 ${v.right}개를 합치는 그림"><div class="counter-group">${Array.from({length:v.left},()=>`<span>${esc(v.emoji)}</span>`).join('')}</div><span class="operator">+</span><div class="counter-group">${Array.from({length:v.right},()=>`<span>${esc(v.emoji)}</span>`).join('')}</div></div><p class="counter-caption">두 무리를 하나씩 세어 보자.</p></div>`;
 }return `<div class="question-picture"><span class="${v.kind==='word'?'visual-word':'picture-emoji'}" ${v.kind==='emoji'?'aria-hidden="true"':''}>${esc(v.kind==='word'?v.text:v.emoji)}</span></div>`;}
function basketsQuiz(q,r,a){
 BasketsUI.enterRound(basketView,r,Progress.learner());
 if(a)basketView.intro=false;
 const body=basketView.intro?BasketsUI.renderExplore(basketView,esc):a?BasketsUI.renderFeedback(basketView,{q,round:r,answer:a,retrying,esc}):BasketsUI.renderQuestion(basketView,{q,round:r,retrying,esc});
 return `<div class="game-area screen basket-game"><div class="activity-head"><button class="back" data-action="home">잠깐 쉬기</button><span class="activity-title">요정의 두 바구니</span><span>${basketView.intro?'먼저 만져 보기':(r.index+1)+' / '+r.ids.length}</span></div>${body}</div>`;
}
function choiceResponse(q, round, paper) {
  const values=paper?.choices??q.choices;
  const recallFirst = q.hanjaTask === 'meaning' || q.hanjaTask === 'sound';
  if (recallFirst && !choicesVisible) {
    return '<button class="secondary recall-choice" data-action="show-choices">보기를 펼쳐 고르기</button>';
  }
  const order = choiceOrder(q, round.id);
  const options = order.map((index, position) => {
    const selected = selectedChoice === index;
    const picture = q.choiceMode === 'picture';
    const label = q.choiceLabels?.[index] || values[index];
    const printed = /^[①②③④⑤]$/.test(values[index].trim());
    const number = printed ? '' : '<span class="answer-num" aria-hidden="true">'+(position+1)+'</span>';
    return '<button type="button" class="answer" data-action="answer" data-choice="'+index+
      '" aria-pressed="'+selected+'" aria-label="'+esc((position+1)+'번, '+label)+'">'+number+
      '<span class="'+(picture?'choice-picture':'choice-label')+'">'+esc(values[index])+'</span>'+
      '<span class="choice-mark" aria-hidden="true">✓</span></button>';
  }).join('');
  const printedOptions=values.every(option=>/^[①②③④⑤]$/.test(option.trim()));
  const compact=!printedOptions && q.choiceMode!=='picture' && q.choices.length<=4 &&
    values.every(value=>/^\S{1,5}$/u.test(value.trim()));
  return '<div style="--number-of-options:'+q.choices.length+';--option-columns:'+(q.choices.length===4?2:q.choices.length)+'" class="answers '+(compact?'compact-answers ':'')+(printedOptions?'printed-answers ':'')+(q.choiceMode==='picture'?'picture-answers':'')+'" role="group" aria-label="보기">'+options+'</div>'+
    '<button class="primary check-response" data-action="confirm-choice" '+(selectedChoice===null?'disabled':'')+'>내 답 확인</button>';
}

function listenControls(q) {
  if (!q.cue) return '';
  const audio = '<button class="cue-button" data-action="cue">소리 듣기</button>';
  const transcript = transcriptVisible
    ? '<p lang="'+esc(q.cue.lang)+'" tabindex="-1" id="cue-transcript">'+esc(q.cue.text)+'</p>'
    : '<button class="text-button" data-action="cue-transcript">글자로 보기 · 도움</button>';
  return '<div class="listening-cue">'+audio+transcript+'</div>';
}

function learningQuestion(q, round) {
  const worksheet = Boolean(imagePath(q,'problem'));
  const choice = !q.interaction || q.interaction.type==='choice';
  const paper = worksheet ? null : schoolPaper(currentGame,q);
  const prompt = worksheet ? q.title : paper?.prompt ?? q.prompt;
  const fullPage = q.provenance?.problemImage?.recovery?.method?.includes('page_fallback');
  const story = worksheet && !fullPage ? '' : paper?.story ?? q.story;
  const question = '<h1 class="prompt" id="studio-prompt" tabindex="-1">'+esc(prompt)+'</h1>';
  const context = story ? '<p class="story'+(paper?.passage?' print-passage':'')+'">'+esc(story)+'</p>' : '';
  const title = paper ? String(round.index+1).padStart(2,'0') : worksheet?'원본 문제':esc(q.title);
  const direction = paper ? '' : '<p class="'+(worksheet?'worksheet-direction':'response-prompt')+'">'+esc(q.prompt)+'</p>';
  const narrated = '<button class="secondary studio-read" data-action="read">'+(worksheet?'안내 듣기':'문제 듣기')+'</button>';
  const aid = hintVisible ? '<p id="thinking-hint" tabindex="-1">'+esc(q.hint||thinkingHint(q,currentGame))+'</p>'
    : '';
  const illustration = worksheet ? sourceImage(q,'problem') :
    playfulScene(q,currentGame.id,Progress.learner()+':'+round.id+':'+q.id+':'+retrying) || ((!paper||paper.visual) && !(q.cue && q.visual?.emoji==='🎧') ? picture(q,true) : '');
  const notebook = worksheet ? '<math-scratchpad data-key="'+esc(Progress.learner()+':'+round.id+':'+q.id)+'"></math-scratchpad>' : '';
  return '<section class="panel question-panel answer-studio'+(paper?' school-paper':'')+(worksheet?' source-question':'')+'" aria-labelledby="studio-prompt">'+
    '<div class="studio-problem"><div class="question-head"><p class="studio-title">'+title+'</p>'+narrated+'</div>'+
    '<div class="question-body">'+(paper?context+question:question+context)+illustration+listenControls(q)+'</div>'+notebook+'</div>'+
    '<div class="studio-response">'+direction+'<div class="activity-zone">'+(choice?choiceResponse(q,round,paper):ActivityUI.renderActivity(q,null,activityDraft(q),esc))+'</div>'+
    (aid?'<div class="question-support">'+aid+'</div>':'')+'</div><p id="voice-status" class="voice-status" role="status"></p></section>';
}

function quiz(){
 const r=currentRound();
 if(!r)return '<section class="error"><h1>하던 놀이를 찾지 못했어요.</h1><button class="primary" data-action="home">놀이 고르기</button></section>';
 if(r.finished)return result();
 const q=currentQuestion();
 if(!q)return '<section class="error"><h1>놀이를 다시 골라 주세요.</h1><button class="primary" data-action="home">놀이 고르기</button></section>';
 const key=Progress.learner()+':'+r.id+':'+q.id+':'+retrying;
 if(key!==questionPaneKey){questionPaneKey=key;countedObjects.clear();selectedChoice=null;choicesVisible=false;transcriptVisible=false;hintVisible=false;}
 const a=retrying?retryAnswer:r.answers[r.index];
 if(isBaskets())return basketsQuiz(q,r,a);
 const basicDrill=/^magic-(?:g|m)\d+-challenge$/.test(currentGame.id)&&['수의 합','뺄셈','곱셈','나눗셈'].includes(q.skill);
 const back=currentGame.sourceGroup==='bebsu'?'workbooks':currentGame.subject==='hanja'?'hanja':'home';
 return '<div class="game-area screen studio-area"><div class="activity-head"><button class="back" data-action="'+back+'">잠깐 쉬기</button>'+
   '<span class="activity-title">'+esc(basicDrill?'기초 연산 연습':currentGame.title)+(retrying?' · 다시 연습':'')+'</span>'+
   '<span class="studio-counter">'+(r.index+1)+' / '+r.ids.length+
    (!a&&!hintVisible?'<button class="lesson-hint" data-action="thinking-hint" aria-haspopup="dialog">힌트</button>':'')+'</span></div>'+
   '<div class="round-progress studio-progress" aria-label="'+r.ids.length+'문제 중 '+(r.index+1)+'번째"><div class="steps">'+
   r.ids.map((_,i)=>'<span class="step '+(i<r.index?'done':i===r.index?'current':'')+'"></span>').join('')+'</div>'+nativeRoundCue(r)+'</div>'+
   (a?feedback(q,a,r):learningQuestion(q,r))+'</div>';
}

function answerComparison(q,a,paper){
  const response=a.response??a.choice,i=q.interaction;
  if(['match','sequence','memory'].includes(i?.type)&&Array.isArray(response)){
    const match=i.type==='match',expected=match?i.pairs:i.order;
    const labels=match?(i.rightLabels||i.right):(i.itemLabels||i.items);
    const rows=expected.map((correct,n)=>{
      const wrong=response[n]!==correct;
      const first=match?esc(i.left[n]):(n+1)+'번째';
      return '<tr'+(wrong?' class="recheck-row"':'')+'><th scope="row">'+first+'</th>'+
        (!a.correct?'<td>'+esc(labels[response[n]]??'—')+'</td>':'')+
        '<td>'+esc(labels[correct])+(wrong?'<small>다시 볼 곳</small>':'')+'</td></tr>';
    }).join('');
    return '<table class="answer-comparison arrangement-review"><caption class="sr-only">내 답과 풀이 비교</caption>'+
      '<thead><tr><th scope="col">'+(match?'짝을 찾을 말':'차례')+'</th>'+(!a.correct?'<th scope="col">내 답</th>':'')+
      '<th scope="col">'+(a.correct?'내가 찾은 답':'알맞은 답')+'</th></tr></thead><tbody>'+rows+'</tbody></table>';
  }
  const chosenLabel=typeof response==='number'&&(q.choiceLabels?.[response]??paper?.choices?.[response]);
  const correctLabel=Number.isInteger(q.answer)&&(q.choiceLabels?.[q.answer]??paper?.choices?.[q.answer]);
  return '<dl class="answer-comparison">'+(!a.correct&&response!==undefined?
    '<div><dt>내 답</dt><dd>'+esc(chosenLabel||responseText(q,response))+'</dd></div>':'')+
    '<div><dt>'+(a.correct?'내가 찾은 답':'알맞은 답')+'</dt><dd>'+esc(correctLabel||answerText(q))+'</dd></div></dl>';
}
function feedback(q,a,r) {
  const myAnswer=a.response??a.choice;
  const paper=schoolPaper(currentGame,q);
  const comparison=answerComparison(q,a,paper);
  const reason=!a.correct && Number.isInteger(myAnswer) && q.choiceFeedback?.[myAnswer];
  const solution=sourceImage(q,'solution');
  const explanation=paper?.solution?[paper.solution]:(q.explanation||[]).filter(text=>typeof text==='string'&&text.trim());
  const context=sourceImage(q,'problem')||((!paper||paper.visual)?picture(q):'');
  const gain=retrying?0:earnedStars(a);
  const resources=!retrying&&lastResourceGain?Resources.RESOURCE_SUBJECTS.filter(s=>lastResourceGain[s]>0)
    .map(s=>Resources.RESOURCE_TYPES[s].name+' +'+lastResourceGain[s]).join(' · '):'';
  return '<section class="panel feedback-panel studio-feedback '+(paper?'school-paper ':'')+(a.correct?'success':'learn')+'" id="feedback" tabindex="-1">'+
    '<div class="feedback-head"><h1 tabindex="-1">'+(paper?(a.correct?'정답입니다.':'풀이를 확인하세요.'):(a.correct?'맞았어요!':'다시 살펴봐요'))+'</h1>'+
    (gain?'<span class="earned">별 +'+gain+'</span>':'')+'</div>'+comparison+
    '<section class="studio-reason explanation-page" aria-labelledby="why-heading"><h2 id="why-heading">'+(paper?'풀이':'어떻게 알 수 있을까요?')+'</h2>'+
    (reason?'<p class="choice-reason">'+esc(reason)+'</p>':'')+
    explanation.map(text=>'<p>'+esc(text)+'</p>').join('')+solution+'</section>'+
    (resources?'<p class="subject-resource-earned">'+esc(resources)+'</p>':'')+
    '<details class="review-stem"><summary>문제 다시 보기</summary><p>'+esc(paper?.story??q.story)+'</p><p>'+esc(paper?.prompt??q.prompt)+'</p>'+context+'</details>'+
    '<div class="feedback-actions">'+(!retrying||!a.correct?'<button class="secondary" data-action="retry">다시 풀기</button>':'')+
    '<button class="secondary" data-action="explain">'+(q.hanjaTask?'뜻과 소리 듣기':'풀이 듣기')+'</button>'+
    (q.speak?'<button class="secondary" data-action="pronounce">영어로 듣기</button>':'')+
    '<button class="primary" data-action="next">'+(r.index===r.ids.length-1?'결과 보기':'다음 문제')+'</button></div>'+
    '<p class="voice-status" id="voice-status" role="status"></p></section>';
}
function teachBackPrompt(){
 const lesson=lessonFor(currentGame.id);
 if(lesson)return lesson.transfer;
 if(learningPurpose==='review')return '방금 다시 떠올린 방법을 화면을 보지 않고 한 문장으로 말해 볼까?';
 if(learningPurpose==='transfer')return '방금 쓴 방법을 다른 물건이나 이야기에서 어디에 또 쓸 수 있을까?';
 if(learningPurpose==='challenge')return '가장 생각이 많이 필요했던 한 문제를 골라, 왜 그렇게 풀었는지 설명해 볼까?';
 if(learningPurpose==='foundation')return '오늘 처음 발견한 것을 하나 골라 내 말로 설명해 볼까?';
 return REFLECTIONS[currentGame.subject];
}
function result(){
 const {round,records}=Progress.gameProgress(currentGame.id);
 if(completedId!==round.id){
   completedId=round.id;
   practiced.clear();
 }
 // The subject stays fixed when continuing from this round. A scheduled
 // review can take priority over a fresh application in the same subject.
 const unit=catalog.find(g=>g.id===currentGame.id);
 const course=unit&&(unit.growth||unit.adventure)&&['math','english','korean'].includes(unit.subject);
 const next=course?LearningDirector.plan(catalog.filter(g=>g.subject===unit.subject),{
   who:Progress.learner(),preferredSubject:unit.subject
 }).missions.find(m=>m.subject===unit.subject&&['review','challenge'].includes(m.kind)):null;
 return roundRecap({
   round,records,next,game:currentGame,who:Progress.learner(),teach:teachBackPrompt(),practiced,notice,esc,
   offline:!lessonFor(currentGame.id)&&currentGame.offline,
   extra:isBaskets()?BasketsUI.renderSummary(records,round.ids,esc,{roundId:round.id}):''
 });
}
function rehearse(index){
 const saved=currentRound();
 if(view!=='quiz'||!saved?.finished||!saved.ids[index]||!Number.isInteger(index))return;
 if(roundOwner!==Progress.learner()||saved.id!==completedId)return move('home');
 replay={id:saved.id,ids:[saved.ids[index]],sourceIndex:index,index:0,answers:[],strategy:'review',finished:false};
 restartPractice();
}
function restartPractice(){
 stopSound();
 retrying=true;
 retryAnswer=null;
 retryShownAt=Date.now();retryHinted=false;
 draftKey='';
 questionPaneKey='';
 basketView.questionKey='';
 render();
 document.querySelector('main h1')?.focus({preventScroll:true});
}
function leavePractice(){
 const index=replay.sourceIndex;
 replay=null;
 if(roundOwner!==Progress.learner()||currentRound()?.id!==completedId)return move('home');
 retrying=false;
 retryAnswer=null;
 stopSound();
 render();
 showStampGroup(app,Math.floor(index/5));
 document.querySelector('.stamp[data-index="'+index+'"]')?.focus({preventScroll:true});
}
function chooseGift(id){
 const item=wallet().items.find(i=>i.id===id);
 if(!item||item.equipped||item.pending)return;
 let success=false;
 try{
   if(item.owned){
     Rewards.equipReward(id);
     companionMessage='내가 고른 선물을 다시 쓰고 있어!';
     success=true;
   }else{
     const result=Rewards.purchaseReward(id,catalog);
     success=result.ok;
     if(!result.ok){
       companionMessage=result.reason==='insufficient-stars'?'문제를 맞혀 별을 조금 더 모아 보자.':
         result.reason==='balance-changed'?'별 기록이 바뀌었어. 다시 확인해 보자.':'기록을 저장할 수 없어. 보호자와 저장 공간을 확인해 보자.';
     }else if(result.duplicate)companionMessage='이미 고른 선물이야. 별은 그대로야.';
     else if(item.kind==='family')companionMessage='함께하기를 신청했어. 어른과 날짜를 정해 보자!';
     else companionMessage='별 '+item.cost+'개로 선물을 샀어. 남은 별은 '+result.wallet.available+'개야.';
   }
 }catch(err){companionMessage=err.message;}
 document.querySelector('#announcer').textContent=companionMessage;
 render();
 if(success)motion.burst('reward');
}
function collection(){const w=wallet(),tabs=[['rewards','선물 고르기'],['badges','성공 이야기'],['records','놀이 기록']];let content='';if(collectionTab==='rewards'){const items=w.items.filter(item=>(rewardCategory==='all'||item.category===rewardCategory)&&(rewardFilter==='all'||(rewardFilter==='owned'?item.owned:item.canPurchase))),size=pageSize();collectionPage=Math.min(collectionPage,Math.max(0,Math.ceil(items.length/size)-1));content=`<div class="gift-controls"><label for="gift-category">종류<select id="gift-category">${[['all','🎁 전체'],...Rewards.REWARD_CATEGORIES.map(c=>[c.id,c.emoji+' '+c.title])].map(([id,label])=>`<option value="${id}" ${rewardCategory===id?'selected':''}>${esc(label)}</option>`).join('')}</select></label><label for="gift-filter">보기<select id="gift-filter">${[['all','모든 선물'],['affordable','지금 고를 선물'],['owned','내 선물']].map(([id,label])=>`<option value="${id}" ${rewardFilter===id?'selected':''}>${label}</option>`).join('')}</select></label></div><div class="gift-summary"><div class="gift-count" role="status">${items.length}가지${rewardCategory==='all'&&rewardFilter==='all'?' · 원하는 종류를 골라 봐!':''}</div><button class="text-button" data-action="wardrobe">함께하는 선물 ${Object.values(w.look).filter(Boolean).length}</button></div><div class="reward-grid">${items.length?items.slice(collectionPage*size,(collectionPage+1)*size).map(item=>`<article class="reward-card ${item.equipped?'wearing':''}"><div class="reward-symbol" aria-hidden="true">${giftArt(item)}</div><h2>${esc(item.title)}</h2><p>${esc(item.description|| (item.kind==='family'?'어른과 날짜를 정해서 함께해요.':'요정 친구를 꾸며요.'))}</p><span class="reward-cost">⭐ ${item.cost}</span><button class="primary" data-action="reward" data-reward="${item.id}" ${item.equipped||item.pending||(!item.owned&&!item.canPurchase)?'disabled':''}>${item.owned?(item.equipped?'함께하고 있어':'이 선물 쓰기'):(item.pending?'신청했어요':item.kind==='family'?`별 ${item.cost}개로 신청`:`별 ${item.cost}개로 사기`)}</button></article>`).join(''):`<p class="empty gift-empty">${rewardFilter==='owned'?'아직 고른 선물이 없어. 다른 보기에서 마음에 드는 선물을 찾아봐!':'다른 종류를 골라 볼까? 별을 조금씩 모아도 괜찮아.'}</p>`}</div>${items.length?pages(items.length,size,collectionPage,'collection-page'):''}<p class="note">꾸미기 선물은 한 번 고르면 내 선물이야. 바꿔 써도 별은 그대로! 가족 활동은 어른과 의논해요.</p>`;}else if(collectionTab==='badges'){const badges=w.badges,size=window.innerWidth<700?2:4;collectionPage=Math.min(collectionPage,Math.max(0,Math.ceil(badges.length/size)-1));content=`<div class="success-grid">${badges.slice(collectionPage*size,(collectionPage+1)*size).map(b=>`<article class="success-card ${b.unlocked?'':'locked'}"><span aria-hidden="true">${bebsuSuccessBadge(b)}</span><h2>${esc(b.title)}</h2><p>${esc(b.description||b.reason||'배운 과정이 쌓이면 만나요.')}</p><small>${b.unlocked?'내가 해냈어!':'차근차근 만나자'}</small></article>`).join('')}</div>${pages(badges.length,size,collectionPage,'collection-page')}<div class="milestone-strip">${AWARDS.map(a=>`<span class="${w.lifetime>=a.stars?'unlocked':''}">${nativeRewardArt(w.lifetime>=a.stars?(a.stars===30?'sprout':a.stars===100?'bloom':a.stars===250?'star_rainbow':'badge_crown'):'seed')} ${a.name}<small>누적 ${a.stars}</small></span>`).join('')}</div><p class="note">배지는 실제 풀이에서 만나요. 별 개수로 학습 단계를 올리지 않아요.</p>`;}else{const records=overview().games.filter(g=>g.started>0),size=window.innerWidth<700?(window.innerHeight<740?2:4):(window.innerHeight<820?4:5);collectionPage=Math.min(collectionPage,Math.max(0,Math.ceil(records.length/size)-1));content=`<section class="panel records-panel">${records.slice(collectionPage*size,(collectionPage+1)*size).map(r=>{const g=published().find(g=>g.id===r.id);return `<div class="record-row"><span>${esc(g.emoji)} ${esc(g.title)}</span><span>${r.mastered}개의 발견</span><span>⭐ ${r.stars}</span></div>`;}).join('')||'<p class="empty">첫 모험에서 발견을 모아 볼까?</p>'}</section>${pages(records.length,size,collectionPage,'collection-page')}<p class="note">배움터와 단위 정원에서 문제를 처음 맞힐 때마다 별 10개를 받아요. 학년별 문제와 축제, 우체국에서 모은 별은 ${w.traceStars}개예요.</p>`;}return `<section class="screen collection-screen"><div class="section-top"><h1 tabindex="-1">${currentLearner().name}의 별 보물함</h1><button class="text-button" data-action="parents">가족 신청 확인</button></div>${resourceStrip()}<a class="secondary" href="./pixel/?who=${w.who}#shop">옷장 열기 · 옷과 소품 입어 보기 ›</a><div class="wallet-stats"><div><strong>⭐ ${w.available}</strong><span>쓸 수 있는 별</span></div><div><strong>${w.lifetime}</strong><span>학습으로 모은 별</span></div><div><strong>${w.spent}</strong><span>선물로 바꾼 별</span></div></div><div class="collection-tabs">${tabs.map(([id,label])=>`<button class="filter" data-action="collection-tab" data-tab="${id}" aria-pressed="${collectionTab===id}">${label}</button>`).join('')}</div>${notice?`<p class="notice" role="status">${esc(notice)}</p>`:''}${content}</section>`;}
function syncContentVisuals(){
 const room=roomFor({view,subject:currentGame?.subject||'',gameId:currentGame?.id||'',total:currentRound()?.ids?.length||0});
 const style=CONTENT_ROOMS[room]||CONTENT_ROOMS.commons;
 document.body.dataset.contentRoom=room||'commons';document.body.style.setProperty('--content-accent',style.accent);
 const strip=app.querySelector('.companion-strip');
 if(strip){const img=document.createElement('img');img.className='v45-study-vignette';img.src=schoolArt(style.prop);img.alt=style.name;img.decoding='async';strip.append(img);}
 decorateCountedObjects(app,'./');
}
function render(){
 return Progress.withRenderSnapshot(()=>{
  const previous=renderWallet;
  try{
   renderWallet=Rewards.syncRewards(catalog,Progress.learner());
   paintScreen();
  }finally{renderWallet=previous;}
 });
}
function paintScreen(){
 CloudSync.scheduleSync();document.body.dataset.learner=Progress.learner();document.body.dataset.view=view;
 document.body.toggleAttribute('data-recap',view==='quiz'&&Boolean(currentRound()?.finished));
 const colors=wallet().look.background?.colors;document.body.style.setProperty('--gift-background',colors?'linear-gradient(145deg,'+colors.join(',')+')':'none');const content=error?`<section class="error"><h1 tabindex="-1">잠깐, 놀이를 확인할게.</h1><p>${esc(error)}</p><button class="primary" data-action="reload">다시 불러오기</button><button class="text-button" data-action="home">배움터로</button></section>`:view==='home'?home():view==='collection'?collection():view==='growth'?growth():view==='workbooks'?workbookHome():view==='hanja'?hanjaHome():quiz();app.innerHTML=header()+`<main class="shell" id="main">${setupNotice?`<div class="storage-warning" role="status">${esc(setupNotice)}</div>`:''}${!Progress.storageAvailable||!Settings.storageAvailable()||!Rewards.rewardStorageAvailable()?'<div class="storage-warning" role="status">지금은 기록이 저장되지 않을 수 있어요. 보호자 안내에서 기록을 내보내 주세요.</div>':''}${view==='collection'?buddy():''}${content}</main>`+footer();motion.update({who:Progress.learner(),mode:buddyMode(),equipped:wallet().equipped,effect:wallet().look.light?.effect||{}});syncContentVisuals();
 if(view==='quiz'&&currentGame){
   const round=currentRound();
   if(round&&!round.finished&&currentQuestion()){
     if(replay){
       const label=app.querySelector('.activity-title');
       if(label)label.textContent=(replay.sourceIndex+1)+'번 연습';
       const back=app.querySelector('.activity-head .back');
       if(back){back.dataset.action='end-replay';back.textContent='결과로';}
       const next=app.querySelector('[data-action="next"]');
       if(next)next.textContent='결과로 돌아가기';
     }
     mountLessonPlay(app,currentGame,currentQuestion(),round,retrying?retryAnswer:round.answers[round.index]);
   }
 }
 installQuestionViewport(app,questionPaneKey);requestAnimationFrame(positionMotion);}
async function launch(id,strategy='adaptive',purpose=''){replay=null;notice='';const entry=published().find(g=>g.id===id);if(!entry||entry.kind!=='quiz')throw new Error('시작할 놀이를 선택해 주세요.');const generation=++loadGeneration;const who=Progress.learner();loading=true;error='';if(!document.querySelector('#main.loading'))render();document.querySelector('#announcer').textContent='놀이를 불러오고 있어요.';try{const game=await loadGame(entry);if(generation!==loadGeneration||who!==Progress.learner())return;companionMessage='';retrying=false;retryAnswer=null;currentGame={...game,title:entry.title,sourceGroup:entry.sourceGroup,gradeBand:entry.gradeBand};roundOwner=who;learningPurpose=purpose;const rec=Growth.recommendation(entry.subject,catalog);const level=rec.canAdvance?rec.suggestedStage:rec.stage;const questionIds=isBaskets()&&strategy!=='review'?Baskets.buildRoundPlan(currentGame,{level,size:currentLearner().roundSize,records:Progress.gameProgress(currentGame.id).records}):undefined;const opened=Progress.beginRound(currentGame,{level,strategy,purpose,...(questionIds?{questionIds}:{})});learningPurpose=opened.purpose||purpose;view='quiz';stopSound();render();window.scrollTo({top:0,behavior:'instant'});document.querySelector('main h1')?.focus({preventScroll:true});}catch(e){if(generation===loadGeneration){error=e.message;render();}}finally{if(generation===loadGeneration)loading=false;}return{game:id,view};}
function retryHelp(){
 if(!retrying||retryAnswer||!currentQuestion()||!currentRound())return;
 Progress.recordPracticeHint(currentGame,currentQuestion().id,{sessionId:currentRound().id,shownAt:retryShownAt});
 retryHinted=true;
}
function answer(response){if(view!=='quiz'||!currentGame)return;if(roundOwner!==Progress.learner()){move('home');return;}let a;if(retrying){if(retryAnswer)return;a=Progress.recordPracticeRetry(currentGame,currentQuestion().id,response,{sessionId:currentRound().id,shownAt:retryShownAt,hinted:retryHinted});retryAnswer=a;if(a.correct&&replay)practiced.add(replay.sourceIndex);
 if(a.correct&&!replay){Rewards.recordEffort({who:Progress.learner(),eventId:'retry-'+currentRound().id+'-'+currentQuestion().id,kind:'retry',gameId:currentGame.id,questionId:currentQuestion().id});}}else{const before=subjectWallet().available;a=Progress.answerQuestion(currentGame,response,isBaskets()?{purpose:currentQuestion().mission.kind==='transfer'?'transfer':'foundation'}:{});if(a){const after=subjectWallet().available;lastResourceGain=Object.fromEntries(Resources.RESOURCE_SUBJECTS.map(s=>[s,Math.max(0,after[s]-before[s])]));}}if(!a)return;companionMessage='';stopSound();render();motion.burst(a.correct?'success':'retry');document.querySelector('#feedback')?.focus({preventScroll:true});document.querySelector('#announcer').textContent=a.correct?'답을 찾았어요. 풀이를 확인해 봐요.':'해설과 함께 알아봐요.';}
function speak(mode='question'){
 const q=currentQuestion(),round=currentRound();
 if(!q||!round)return;
 const answered=retrying?retryAnswer:round.answers[round.index];
 if(['answer','explain'].includes(mode)&&!answered)return;
 stopSound();
 const ko=text=>({text,lang:'ko-KR'});
 let parts=[];
 if(mode==='answer'&&q.speak)parts=[q.speak];
 else if(mode==='cue'&&q.cue)parts=[q.cue];
 else if(mode==='explain'){
   const choice=answered.response??answered.choice;
   const note=!answered.correct&&Number.isInteger(choice)&&q.choiceFeedback?.[choice];
   parts=[note,...reviewLines(q)].filter(Boolean).map(ko);
 }else if(isBaskets()&&basketView.intro){
   const b=basketView.exploration;
   parts=[ko('열매를 옮겨 볼까? 왼쪽 '+b.left+'개, 오른쪽 '+b.right+'개. 한 개씩 옮기며 두 바구니를 살펴봐요.')];
 }else if(isBaskets()){
   parts=[ko(q.story),ko(q.prompt),...(q.choices||[]).flatMap((value,i)=>[ko((i+1)+'번'),ko(value)])];
 }else{
   // Read exactly the live presentation, including its displayed option order.
   const worksheet=Boolean(imagePath(q,'problem'));
   const fullPage=q.provenance?.problemImage?.recovery?.method?.includes('page_fallback');
   const story=worksheet&&!fullPage?'':q.story;
   parts=[story,worksheet?q.title:'',q.prompt].filter(Boolean).map(ko);
   if(q.visual?.kind==='groups'&&!q.interaction)parts.push(...q.visual.groups.map(g=>ko(groupDescription(g))));
   if(q.cue)parts.push(q.cue);
   if(q.choices){
     if(!q.hanjaTask||choicesVisible){
       choiceOrder(q,round.id).forEach((n,position)=>{
         const text=q.choiceLabels?.[n]||q.choices[n];
         if(/^[①-⑤]$/.test(text))parts.push(ko((text.charCodeAt(0)-9311)+'번.'));
         else parts.push(ko((position+1)+'번.'),{text,lang:currentGame.subject==='english'&&!q.choiceLabels?'en-US':'ko-KR'});
       });
     }
   }else if(q.interaction){
     const i=q.interaction;
     const values=i.type==='match'?i.left:i.type==='sequence'?i.items:null;
     if(values){
       const order=i.type==='sequence'?activityDraft(q).tileOrder:values.map((_,n)=>n);
       order.forEach(n=>parts.push({text:i.itemLabels?.[n]||values[n],lang:i.leftLang||(currentGame.subject==='english'&&!i.itemLabels?'en-US':'ko-KR')}));
     }
   }
 }
 speakNarration(parts,{onStatus:narrationStatus});

}

function selectChoice(button){
 const q=currentQuestion(),r=currentRound();
 if(view!=='quiz'||!q||!r||r.finished||roundOwner!==Progress.learner()||(!retrying&&r.answers[r.index])||retryAnswer)return;
 const index=Number(button.dataset.choice);
 if(!Number.isInteger(index)||!q.choices||index<0||index>=q.choices.length)return;
 selectedChoice=index;
 updatePlayfulSelection(button.closest('.answer-studio'),index);
 const group=button.closest('.activity-zone');
 for(const option of group.querySelectorAll('[data-choice]'))option.setAttribute('aria-pressed',String(Number(option.dataset.choice)===index));
 group.querySelector('[data-action="confirm-choice"]').disabled=false;
}

function updateActivity(q,d){
 const zone=app.querySelector('.activity-zone');
 if(zone)zone.innerHTML=ActivityUI.renderActivity(q,null,d,esc);
}
const parentEsc=s=>String(s??'').replaceAll(Baskets.CONCEPT_ID,'전체와 부분').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const parentPct=value=>value===null||value===undefined?'—':Math.round(value*100)+'%';
function parentDueText(at,now){if(!Number.isFinite(at))return '예정 없음';const d=at-now;if(d<=0)return '지금';if(d<24*60*60*1000)return '오늘';return Math.max(1,Math.ceil(d/(24*60*60*1000)))+'일 후';}
function parentDashboardView(who=parentDashboardWho){
 const data=ParentDashboard.build(catalog,{who}),now=data.generatedAt;
 const learningCoins=Resources.wallet(catalog,who);
 const economyPanel='<section class="parent-resource-economy"><h3>과목별 학습 화폐와 생명 연못</h3><div class="subject-resource-strip">'+Resources.RESOURCE_SUBJECTS.map(s=>'<span><b>'+Resources.RESOURCE_TYPES[s].emoji+' '+Resources.RESOURCE_TYPES[s].name+'</b><strong>'+learningCoins.available[s]+'</strong></span>').join('')+'</div><p>직접 획득한 과목별 자원 · 만난 물고기 '+learningCoins.fish.filter(f=>f.owned).length+'종 · 균형 학습한 날 '+learningCoins.balancedDays+'일. 과목별 재료와 옷장에서 쓸 수 있는 별은 아이별로 따로 기록합니다.</p><p>기기 간 누적 기록은 가족 클라우드 연결 후 동기화됩니다. 마지막 동기화 상태를 아래에서 확인해 주세요.</p></section>';
 const relationship=RelationshipState.relationshipSnapshot(RelationshipState.loadRelationships(),who);
 const ecology=EcologyState.ecologySnapshot(EcologyState.loadEcology(),who);
 const cloud=CloudSync.status(),cloudLast=cloud.lastSyncedAt?new Date(cloud.lastSyncedAt).toLocaleString('ko-KR'):'아직 동기화 전';
 const cloudPanel=!cloud.secureContext?'<section class="parent-cloud"><div><small>보안 연결 안내</small><h3>🔒 HTTPS에서 가족 동기화 가능</h3><p>현재 가족 전용 Wi-Fi 미리보기는 기기 내 학습만 지원합니다. 보호자 가족 코드를 입력하지 마세요. 다른 기기의 기록까지 누적하려면 HTTPS로 접속해야 합니다.</p></div></section>':cloud.paired?'<section class="parent-cloud connected"><div><small>기기 간 이어하기</small><h3>☁️ 가족 마법마을 연결됨</h3><p>'+parentEsc(storageGuide(cloud).sync)+' · 마지막 동기화 '+parentEsc(cloudLast)+' · 학습 요약 DB '+(cloud.dbIndexed?'누적 확인':'반영 확인 대기')+'</p><p>과목별 배움터 기록 · '+parentEsc(cloud.responseHistory?.deliveryError||cloud.responseHistory?.error||(cloud.responseHistory?.pending>0?'전송 대기 '+cloud.responseHistory.pending+'건':cloud.responseHistory?.deliveryPending?'전송 재시도 대기':cloud.responseHistory?.confirmedAt?'서버 전송 확인':'연결 후 확인 예정'))+'</p></div><div class="parent-cloud-actions"><button class="secondary" data-action="cloud-sync" '+(cloudBusy?'disabled':'')+'>지금 동기화</button><button class="text-button" data-action="cloud-unpair" '+(cloudBusy?'disabled':'')+'>기기 연결 해제</button></div>'+(cloudMessage?'<p class="parent-cloud-status" role="status">'+parentEsc(cloudMessage)+'</p>':'')+'</section>':'<section class="parent-cloud"><div><small>기기 간 이어하기</small><h3>☁️ 가족 기기 연결</h3><p>보호자가 쓰는 기기에서 가족 코드를 한 번 입력하세요. 두 아이의 문제와 답, 힌트·재도전 내역, 마을 기록과 장소 설정을 가족 전용 Supabase에 저장합니다.</p></div><div class="parent-cloud-pair"><label>가족 동기화 코드<input id="cloud-family-code" type="password" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" minlength="20" maxlength="128"></label><button class="secondary" data-action="cloud-pair" '+(cloudBusy?'disabled':'')+'>이 기기 연결</button></div>'+(cloudMessage?'<p class="parent-cloud-status" role="status">'+parentEsc(cloudMessage)+'</p>':'')+'<p class="note">가족 코드로 학습 내역을 열 수 있으니 공유 기기에는 입력하지 마세요.</p></section>';
 const subjectCard=s=>{
  const memory=s.memory.eligible?'개인화 활성 · 기본 대비 ×'+s.memory.factor:'기본 간격 유지 · 관측 '+s.memory.n+'/6';
  const delayed=s.delayed.map(row=>'<span><strong>'+row.days+'일</strong><em>'+parentPct(row.rate)+'</em><small>'+row.n+'회</small></span>').join('');
  const gaps=s.gaps.length?s.gaps.map(g=>'<li>'+parentEsc(g.skill)+' · 관측 '+g.n+'회</li>').join(''):'<li>아직 충분한 개념별 근거가 없어요.</li>';
  return '<article class="parent-subject-card"><div class="parent-subject-head"><h3>'+SUBJECTS[s.subject].emoji+' '+SUBJECTS[s.subject].name+'</h3><span class="memory-chip '+(s.memory.eligible?'active':'')+'">'+memory+'</span></div><div class="parent-subject-metrics"><span><strong>'+parentPct(s.independent.rate)+'</strong><small>독립 회상 · '+s.independent.n+'회</small></span><span><strong>'+s.dueCount+'</strong><small>지금 복습</small></span><span><strong>'+parentPct(s.recovery.rate)+'</strong><small>오답 회복 · '+s.recovery.opportunities+'회</small></span></div><p class="parent-model-note">기억 반감기 '+(s.memory.eligible?'약 '+s.memory.halfLifeDays+'일':'기본 7일')+' · 추천 근거 '+s.ability.n+'문항 · 불확실성 '+s.ability.uncertainty+'</p><div class="delay-strip" aria-label="지연 회상률">'+delayed+'</div><div class="parent-gap"><strong>관찰할 개념</strong><ul>'+gaps+'</ul></div></article>';
 };
 const schedule=data.schedule.length?data.schedule.map(item=>'<li><span>'+SUBJECTS[item.subject].emoji+' '+parentEsc(item.gameTitle)+' · '+parentEsc(item.skill)+'</span><strong>'+parentDueText(item.dueAt,now)+'</strong></li>').join(''):'<li><span>현재 예정된 복습이 없어요.</span><strong>—</strong></li>';
 const friendMeta={bunny:['🐰','토끼'],cat:['🐱','고양이'],squirrel:['🐿️','다람쥐'],owl:['🦉','부엉이'],tutor:['📚','뱁수 선생님']};
 const friendLevel={new:'처음',familiar:'익숙함',friend:'친구',special:'특별한 친구',guardian:'기억을 지키는 친구'};
 const friendRows=relationship.npcs.map(friend=>{const [emoji,name]=friendMeta[friend.id]||['✨',friend.id];return '<li><span>'+emoji+' '+name+' · '+friendLevel[friend.level]+'</span><small>만남 '+friend.visits+'일 · 7일 '+friend.memory7+' · 14일 '+friend.memory14+' · 30일 '+(friend.memory30||0)+'</small></li>';}).join('');
 const residentText=[relationship.residents.memoryButterfly?'🦋 기억나비':'',relationship.residents.starlightOwl?'🦉✨ 별빛 기억 부엉이':'',relationship.residents.memoryGuardian?'🌳 기억 수호수':''].filter(Boolean).join(' · ')||'아직 정착한 희귀 친구 없음';
 const ecologyRows=ecology.habitats.filter(h=>h.events>0).map(h=>'<li><span>'+h.emoji+' '+parentEsc(h.name)+'</span><small>'+(h.tier==='memory-30'?'30일 기억이 뿌리내림':h.tier==='memory-14'?'14일 기억이 빛남':'7일 기억이 싹틈')+' · '+h.skills.map(parentEsc).slice(0,2).join(' · ')+'</small></li>').join('')||'<li><span>아직 자란 생태계가 없어요.</span><small>7일 이상 지난 배움을 다시 기억하면 생겨요.</small></li>';
 return '<div class="parent-dashboard" data-who="'+who+'"><div class="parent-profile-tabs" aria-label="아이 선택">'+Object.entries(Progress.LEARNERS).map(([id,p])=>'<button class="secondary" data-action="parent-dashboard-profile" data-profile="'+id+'" aria-pressed="'+(who===id)+'">'+p.emoji+' '+p.name+'</button>').join('')+'</div><div class="parent-dashboard-intro"><div><a class="history-page-link" href="./review/?who='+who+'">모든 풀이 기록 · 난이도 보기 ›</a> <a href="./learning-review.html">전체 문항 검토 보기</a><small>최근 7일 완료 '+data.recentRounds7d+'회 · 개인화 활성 과목 '+data.personalizedSubjects+'/4</small><h3>'+parentEsc(data.name)+'의 학습 유지 대시보드</h3></div><span class="parent-due-badge">복습 '+data.dueCount+'개</span></div>'+(data.hints.unknown?'<p class="parent-v49-unknown" role="note">기존 기록 중 도움 여부 미확인 '+data.hints.unknown+'건은 독립 수행률·힌트 사용률에서 제외했습니다.</p>':'')+'<div class="parent-kpis"><div><strong>'+parentPct(data.independent.rate)+'</strong><span>독립 회상</span><small>'+data.independent.n+'회</small></div><div><strong>'+parentPct(data.recovery.rate)+'</strong><span>오답 회복</span><small>'+data.recovery.n+'회</small></div><div><strong>'+parentPct(data.hints.rate)+'</strong><span>힌트 사용</span><small>'+data.hints.n+'회</small></div><div><strong>'+parentPct(data.transfer.rate)+'</strong><span>전이 성공</span><small>'+data.transfer.n+'회</small></div></div><section class="parent-actions-panel"><h3>이번에 도와줄 점</h3>'+data.actions.map(text=>'<p>• '+parentEsc(text)+'</p>').join('')+'</section>'+(Object.keys(Progress.gameProgress(Baskets.GAME_ID,who).records).length?BasketsUI.renderSummary(Progress.gameProgress(Baskets.GAME_ID,who).records):'')+'<section class="parent-subjects">'+data.subjects.map(subjectCard).join('')+'</section>'+cloudPanel+economyPanel+'<section class="parent-friends"><div><h3>마을 친구 관계</h3><p>관계는 접속량이 아니라 실제 만남과 지연회상 사건에서만 갱신됩니다.</p></div><ul>'+friendRows+'</ul><p class="parent-resident-summary"><strong>정착 주민</strong> · '+residentText+'</p></section><section class="parent-ecology"><div><h3>배움 생태계</h3><p>오래 기억한 개념이 어떤 마을 환경으로 남았는지 보여줍니다.</p></div><ul>'+ecologyRows+'</ul><p class="parent-resident-summary"><strong>30일 기억</strong> · '+(ecology.guardianTree?'기억 수호수 정착':'아직 수호수 없음')+'</p></section><section class="parent-schedule"><h3>다가오는 복습</h3><ul>'+schedule+'</ul></section><p class="note">'+parentEsc(data.note)+'</p><button class="secondary parent-guide-link" data-action="parent-guide">설정·데이터·보상 안내 보기</button></div>';
}
function refreshParentDashboard(){const node=document.querySelector('.parent-dashboard');if(!node)return;node.outerHTML=parentDashboardView(parentDashboardWho);app.inert=true;}
function openModal(type){if(type==='parents')parentDashboardWho=Progress.learner();lastFocus=document.activeElement;modal=type;const dialog=document.createElement('div');dialog.className='overlay';dialog.id='modal';dialog.dataset.type=type;dialog.innerHTML=`<section class="dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="dialog-head"><h2 id="modal-title">${type==='wardrobe'?'함께하는 선물':type==='profiles'?'누구의 배움터로 갈까?':type==='evidence'?'과목별 연습 기록':type==='parents'?'보호자 학습 대시보드':'보호자 설정·안내'}</h2><button class="close" data-action="close" aria-label="닫기">×</button></div>${type==='wardrobe'?wardrobe():type==='profiles'?`<div class="profiles">${Object.entries(Progress.LEARNERS).map(([id,p])=>`<button class="profile-choice" data-action="select-profile" data-profile="${id}">${portrait(id)}${p.name}<small>${id==='tae'?'분홍 별 요정':'연보라 달 요정'}</small></button>`).join('')}</div>`:type==='evidence'?`<div class="parent-text">${['math','korean','english'].map(subject=>{const rec=Growth.recommendation(subject,catalog);return `<p><strong>${SUBJECTS[subject].name} · ${Growth.STAGES[rec.stage].name}</strong><br>${esc(rec.reason)}<br>최근 풀이 ${rec.recentCount}개 · 서로 다른 정답 문항 ${rec.distinctCorrect}개 · 완료 ${rec.completedRounds}회${rec.abilityEvidence<8?'<br>같은 과목의 아직 풀지 않은 모험에서 새 문제도 만나 보세요.':''}</p>`;}).join('')}<p>성장 지도에 저장하는 단계는 직접 선택합니다. 오늘의 모험은 준비도에 따라 다음 단계의 문제를 추천합니다. 별 개수는 이해 기록과 따로 봅니다.</p></div>`:type==='parents'?parentDashboardView():`<div class="parent-text"><button class="secondary parent-dashboard-back" data-action="parent-dashboard">← 학습 대시보드로</button>${familyRequests()}<form id="family-settings"><h3>우리 이야기의 무대</h3>${Object.entries(Progress.LEARNERS).map(([id,p])=>`<label for="place-${id}">${p.name}의 ${id==='tae'?'학교':'어린이집'}<input id="place-${id}" name="${id}" maxlength="48" value="${esc(Settings.getSettings()[id].place)}" autocomplete="off"></label>`).join('')}<button class="secondary" type="submit">이야기에 반영하기</button><p id="settings-status" role="status"></p></form><p class="note">${esc(storageGuide(CloudSync.status()).place)} 실제 학교의 수업·시간표를 재현한 내용은 아니며, 일상을 바탕으로 상상한 놀이입니다.</p><p><strong>하루 한 놀이부터</strong><br>태희는 5문제, 세희는 3문제씩 만납니다. 두 아이의 수준은 과목별 성장 지도에서 따로 고릅니다. 문장을 읽기 어려워하면 읽어주기를 사용하고, 아이가 생각한 이유를 말로 설명하게 해 주세요.</p><p><strong>별과 이해 기록을 따로</strong><br>배움터와 단위 정원에서는 한 문제를 처음 맞혔을 때 별 10개를 받습니다. 지난번에 틀린 문제도 다음 회차에 맞히면 10개를 받습니다. 해설을 본 직후 ‘다시 풀기’를 누르면 연습으로 기록됩니다. 학년별 문제와 축제, 우체국에서는 도움을 받아 맞히는 과정도 인정합니다. 같은 문제에서 나중에 혼자 답을 찾으면 차액만 더 받습니다. 힌트를 열거나 한 판을 끝내는 것만으로는 별이 늘지 않습니다. 선물을 사도 학습 기록은 그대로입니다.</p><p><strong>가족 활동과 꾸미기</strong><br>옷과 소품, 동물 친구 등은 학습으로 모은 별로 구입합니다. 한 번 산 물건은 종류별로 하나씩 골라 언제든 다시 쓸 수 있습니다. 실제 활동은 보호자가 일정과 방법을 정합니다. 일상의 돌봄이나 함께하는 시간은 별과 관계없이 계속 제공해 주세요. 이 가격과 보상 기준은 아이 반응을 보며 조정할 초기 운영값입니다.</p><p><strong>${esc(storageGuide(CloudSync.status()).title)}</strong><br>${esc(storageGuide(CloudSync.status()).records)} 브라우저 데이터 삭제 시 기기 내 기록이 사라질 수 있습니다. 아래 기능으로 기록을 파일로 옮길 수 있습니다. 내보낸 파일에는 설정한 학교·어린이집 이름도 포함됩니다.</p><div class="parent-actions"><button class="secondary" data-action="export">전체 기록 내보내기</button><button class="secondary" data-action="import">기록 가져오기</button></div><input type="file" id="import-file" accept="application/json,.json" hidden><p id="import-status" role="status" style="margin-top:12px"></p><p><strong>다양한 모험과 기초 경로</strong><br>수량을 쌓고, 이야기를 차례로 놓고, 짝을 연결하며 배웁니다. 모험에서는 현재 단계에 맞는 문제를 골라 냅니다. 모험의 별은 합산하고, 다음 단계 추천은 성장 지도의 기초 경로에서 확인한 풀이를 사용합니다.</p><p><strong>성장 추천의 기준</strong><br>새 단계의 서로 다른 문제를 충분히 만나고, 두 회차 이상에서 이해가 확인되면 다음 도전을 추천합니다. 별을 많이 모았거나 생일이 지났다는 이유로 진급하지 않습니다. 최근 8개 풀이의 80% 이상 정답과 서로 다른 6개 문항 정답을 사용합니다. 이 수치는 앱 운영 기준이며 검증된 발달 진단 기준이 아닙니다. 성장 지도에 저장하는 단계는 언제든 직접 선택할 수 있습니다. 오늘의 모험은 준비가 확인되면 다음 단계의 문제를 추천합니다.${['math','korean','english'].some(subject=>Growth.recommendation(subject,catalog).abilityEvidence<8)?'<br>같은 과목의 아직 풀지 않은 모험에서 새 문제도 만나 보세요.':''}</p><p><strong>짧은 놀이와 실제 경험</strong><br>세희는 보호자와 그림·듣기부터, 태희는 생각한 이유를 설명하기부터 시작해 보세요. 각 회차 뒤 실물 활동을 하나 제안합니다. 영어 출발점은 영어 경험에 맞춰 별도로 조정해 주세요.</p><p><strong>앞으로 자라는 배움터</strong><br>새 게임을 추가해도 아이별 기록과 보상을 함께 사용할 수 있도록 구성했습니다. 다음 주제는 아이들의 흥미와 어려워하는 개념을 보고 정하면 됩니다.</p><p>영어 듣기는 기기의 영어 음성을 사용합니다. 사용할 수 있는 음성은 기기마다 다를 수 있습니다.</p></div>`}</section>`;document.body.append(dialog);app.inert=true;document.body.style.overflow='hidden';dialog.querySelector('button').focus();}
let closeScan=null;
function openImage(kind){
 const q=currentQuestion(),path=imagePath(q,kind);
 if(!path||modal)return;
 lastFocus=document.activeElement;modal='image';stopSound();
 const dialog=document.createElement('div'),label=sourceImageLabel(q,kind);
 dialog.className='overlay image-overlay';dialog.id='modal';
 dialog.innerHTML=`<section class="dialog image-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="dialog-head"><h2 id="modal-title">${esc(q.title)} · ${label}</h2><button class="close" data-action="close" aria-label="이미지 닫기">×</button></div><div class="image-tools"><button class="secondary" data-action="image-size" aria-pressed="false">원본 크기로 보기</button><span id="image-help">화면에 맞춘 그림이에요.</span></div><div class="image-scroll" tabindex="0" role="region" aria-label="${label} 그림" aria-describedby="image-help"><img src="${path}" alt="${esc(q.title)} ${label} 그림"></div><nav class="scan-pager" aria-label="원본 그림 조각 넘기기" hidden><button class="secondary" data-scan-step="-1">← 이전</button><output></output><button class="secondary" data-scan-step="1">다음 →</button></nav></section>`;
 document.body.append(dialog);app.inert=true;document.body.style.overflow='hidden';
 const round=currentRound();
 const phase=round?.answers?.[round.index]?'review':'solve';
 closeScan=mountScanViewer(dialog,[questionPaneKey,kind,phase].join(':'));dialog.querySelector('.close').focus();
}
function wardrobe(){const w=wallet();return `<div class="parent-text gift-wardrobe">${Rewards.REWARD_CATEGORIES.filter(c=>c.id!=='family').map(c=>{const item=w.look[c.id];return `<div class="wardrobe-row"><div><small>${c.emoji} ${c.title}</small><p>${item?`${giftArt(item)} ${esc(item.title)}`:'기본 모습'}</p></div>${item?`<button class="secondary" data-action="gift-remove" data-category="${c.id}">빼기</button>`:''}</div>`;}).join('')}<p class="note">종류마다 하나씩 함께 써요. 빼도 내 선물에 남고, 다시 쓰면 무료예요.</p></div>`;}
function familyRequests(){return `<section id="family-requests"><h3>함께하기 신청</h3>${['tae','se'].map(who=>{const requests=Rewards.wallet(catalog,who).requests.filter(r=>r.completedAt===undefined);return requests.map(r=>`<div class="family-request"><p>${nativeRewardArt('heart')} ${Progress.LEARNERS[who].name} · ${esc(Rewards.REWARD_ITEMS.find(i=>i.id===r.rewardId).title)}</p><button class="secondary" data-action="family-complete" data-request="${r.id}" data-profile="${who}">보호자: 함께했어요</button></div>`).join('');}).join('')||'<p class="note">아직 신청한 가족 활동이 없어요.</p>'}<p class="note">아이와 날짜를 정하고 실제 함께한 뒤 완료해 주세요.</p></section>`;}
function closeModal(){closeScan?.();closeScan=null;document.querySelector('#modal')?.remove();app.inert=false;document.body.style.overflow='';modal=null;(lastFocus?.isConnected?lastFocus:document.querySelector('#app button'))?.focus({preventScroll:true});}
function download(){const blob=new Blob([JSON.stringify({...Progress.exportRecords(),familySettings:Settings.getSettings(),rewards:Rewards.exportRewards(),village:VillageState.loadVillage(),growthGoals:Progression.exportGoals(),relationships:RelationshipState.exportRelationships(),ecology:EcologyState.exportEcology(),resources:Resources.exportResources(),career:Careers.exportCareer(),playBalance:PlayBalance.loadBalance()},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='sparkle-learning-records-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
document.addEventListener('toggle',e=>{
 const shelf=e.target;
 if(!shelf.matches?.('.recall-shelf[open]')||!shelf.isConnected||view!=='home')return;
 const who=Progress.learner();
 if(shelf.dataset.recall!==who)return move('home');
 shelf.querySelector('.recall-list').innerHTML=Progress.withRenderSnapshot(()=>renderReviewShelf(published(),who,filter,esc));
},true);
document.addEventListener('click',async e=>{
 const external=e.target.closest('[data-external]');if(external){stopSound();Progress.selectLearner(Progress.learner());return;}
 const target=e.target.closest('[data-action]');if(!target)return;
 const action=target.dataset.action;
 if(action==='rehearse')return rehearse(Number(target.dataset.index));
 if(replay&&(action==='end-replay'||action==='next'))return leavePractice();
 if(action==='retry')return restartPractice();
 if(target.dataset.action.startsWith('basket-')||(target.dataset.action==='buddy-help'&&view==='quiz'&&isBaskets())){
  if(view!=='quiz'||!isBaskets()||roundOwner!==Progress.learner())return;
  const r=currentRound(),q=currentQuestion();if(!r||r.finished||!q||(r.answers[r.index]&&!retrying)||retryAnswer)return;
  BasketsUI.enterRound(basketView,r,Progress.learner());
  const action=target.dataset.action==='buddy-help'?'basket-hint':target.dataset.action;
  let effect;
  try{
   // Persist assistance before revealing it. A failed journal must not expose an unmarked hint.
   if(action==='basket-hint'&&!basketView.intro&&retrying)retryHelp();
   if(action==='basket-hint'&&!basketView.intro&&!retrying&&!Progress.markHint(currentGame.id))return;
   effect=BasketsUI.act(basketView,action,{from:target.dataset.from,value:Number(target.dataset.value),q,round:r,retrying});
   if(effect.response!==undefined){
    if(!retrying&&(basketView.mission?.assisted||basketView.mission?.hintLevel>0)&&!Progress.markHint(currentGame.id))return;
    answer(effect.response);return;
   }
  }catch(err){basketView.error='기록을 저장하지 못했어요. 보호자와 저장 공간을 확인한 뒤 다시 해 주세요.';render();document.querySelector('#announcer').textContent=basketView.error;return;}
  render();
  const selector=effect.focus||(action==='basket-pick'?`[data-action="basket-pick"][data-value="${target.dataset.value}"]`:action==='basket-move'?`[data-action="basket-move"][data-from="${target.dataset.from}"]`:'[data-action="basket-hint"]');
  const focus=document.querySelector(selector);focusQuestionControl(focus&&!focus.disabled?focus:document.querySelector('[data-action="basket-submit"], [data-action="basket-begin"]'));
  if(effect.announcement)document.querySelector('#announcer').textContent=effect.announcement;
  return;
 }
 if(['cue-transcript','thinking-hint','activity-reveal'].includes(target.dataset.action)){
  const r=currentRound(),q=currentQuestion();
  if(view!=='quiz'||roundOwner!==Progress.learner()||!r||r.finished||!q||(r.answers[r.index]&&!retrying)||retryAnswer)return;
  if(target.dataset.action==='cue-transcript'&&!q.cue)return;
  if(retrying)retryHelp();
  if(!retrying&&!r.hinted&&!Progress.markHint(currentGame.id))return;
  if(target.dataset.action==='thinking-hint'){
   if(target.getAttribute('aria-busy')==='true')return;
   target.setAttribute('aria-busy','true');
   stopSound();
   const stillHere=()=>target.isConnected&&roundOwner===Progress.learner()&&currentQuestion()?.id===q.id;
   try{
    const {showStepHints}=await import('./platform/step-hints.js?v=54');
    if(stillHere())showStepHints(target,q,currentGame);
   }catch{
    if(stillHere()){hintVisible=true;render();focusQuestionControl(document.getElementById('thinking-hint'));}
   }finally{target.removeAttribute('aria-busy');}
   return;
  }
  if(target.dataset.action==='cue-transcript'){
   transcriptVisible=true;render();focusQuestionControl(document.getElementById('cue-transcript'));return;
  }
 }
 if(target.dataset.action.startsWith('activity-')){if(view!=='quiz'||roundOwner!==Progress.learner()||!currentQuestion()||(currentRound().answers[currentRound().index]&&!retrying)||retryAnswer)return;const q=currentQuestion(),d=activityDraft(q);if(target.dataset.action==='activity-submit'){if(ActivityUI.ready(q,d))answer(ActivityUI.draftResponse(q,d));return;}ActivityUI.interact(q,d,target.dataset.action,Number(target.dataset.index));if(['activity-left','activity-right'].includes(target.dataset.action)){
   const index=Number(target.dataset.index),right=target.dataset.action==='activity-right';
   const text=right?(q.interaction.rightLabels||q.interaction.right)[index]:q.interaction.left[index];
   const lang=right?(/[a-z]/i.test(text)?'en-US':'ko-KR'):(q.interaction.leftLang||'ko-KR');
   speakNarration([{text,lang}],{onStatus:narrationStatus});
 }updateActivity(q,d);const focusSelector=target.dataset.action==='activity-digit'?`[data-action="activity-digit"][data-index="${target.dataset.index}"]`:target.dataset.action==='activity-left'?'[data-action="activity-right"]':target.dataset.action==='activity-right'?'[data-action="activity-left"]':target.dataset.action==='activity-remember'?'[data-action="activity-tile"]':target.dataset.action==='activity-tile'?(ActivityUI.ready(q,d)?'[data-action="activity-submit"]':'[data-action="activity-tile"]:not([disabled])'):`[data-action="${target.dataset.action}"]`;const preferred=document.querySelector(focusSelector);focusQuestionControl(preferred&&!preferred.disabled?preferred:document.querySelector('.activity button:not([disabled])'));return;}

 switch(target.dataset.action){case'wardrobe':openModal('wardrobe');break;case'gift-remove':Rewards.unequipCategory(target.dataset.category);render();app.inert=true;document.querySelector('.gift-wardrobe').outerHTML=wardrobe();document.querySelector('#modal .close')?.focus();break;case'image-open':openImage(target.dataset.imageKind);break;case'workbooks':move('workbooks');break;case'hanja':move('hanja');break;case'hanja-grade':if(hanjaBands.includes(target.dataset.band)){hanjaGrades[Progress.learner()]=target.dataset.band;hanjaShown.clear();render();}break;case'hanja-flip':{const key=target.dataset.glyph;if(key&&key.length<=4){if(hanjaShown.has(key))hanjaShown.delete(key);else hanjaShown.add(key);render();}break;}case'suggested-grade':if(Progress.workbookSuggestion(bookGrades[Progress.learner()])?.next===target.dataset.grade){bookGrades[Progress.learner()]=target.dataset.grade;render();}break;case'buddy-help':{const q=currentQuestion();if(retrying)retryHelp();if(view==='quiz'&&q&&!retrying)Progress.markHint(currentGame.id);companionMessage=view==='quiz'&&q?(Progress.learner()==='se'?'같이 듣고, 하나씩 살펴보자.':q.interaction?.type==='build'?'하나씩 담으며 수를 세어 보자.':q.visual?.kind==='fraction'?'전체와 색칠한 부분을 따로 세어 보자.':q.visual?.kind==='counters'?'그림의 처음 수와 달라지는 수를 하나씩 세어 보자.':'이야기에서 물어본 것을 찾고 보기를 비교해 보자.'):(Progress.learner()==='se'?'세희야, 나는 네 연보라 달 요정이야!':'태희야, 나는 네 분홍 별 요정이야!');render();if(q&&view==='quiz')speak();motion.burst('welcome');break;}case'collection-page':collectionPage=Math.max(0,collectionPage+Number(target.dataset.direction));render();break;case'collection-tab':collectionTab=target.dataset.tab;collectionPage=0;notice='';render();break;case'growth-subject':growthSubject=target.dataset.subject;render();break;case'growth-goal':Progression.setGoal(target.dataset.goal);companionMessage='내가 고른 성장 방향을 기억했어. 배움의 난이도는 실제 풀이 기록으로 맞출게!';render();motion.burst('welcome');break;case'growth-evidence':openModal('evidence');break;case'reward':chooseGift(target.dataset.reward);break;case'family-complete':Rewards.completeFamilyReward(target.dataset.request,target.dataset.profile);document.querySelector('#family-requests').outerHTML=familyRequests();render();app.inert=true;document.querySelector('#modal .close')?.focus();break;case'reflection':{const r=currentRound();Rewards.recordEffort({who:Progress.learner(),eventId:'reflection-'+r.id,kind:'reflection',gameId:currentGame.id,roundId:r.id});notice='오늘의 발견을 나눴어. 네 이야기도 소중해!';companionMessage=target.dataset.reflection==='재도전'?'다시 해 보고 싶은 마음도 소중해. 쉬었다가 만나자.':'네 이야기를 어른에게 들려줘. 함께 기억하자!';render();break;}case'home':if(view==='home'){showAll=false;modeFilter='all';filter='all';}move('home');break;case'collection':move('collection');break;case'growth':move('growth');break;case'all-games':
   showAll=!showAll;modeFilter='all';render();window.scrollTo({top:0,behavior:'instant'});
   document.querySelector('.library-home h1')?.focus({preventScroll:true});break;case'stage':{const subject=target.dataset.subject,stage=Number(target.dataset.stage);Growth.setStage(subject,stage);const entry=published().find(g=>g.growth&&g.subject===subject&&g.stage===stage);if(entry)void launch(entry.id);break;}case'filter':if(target.dataset.subject==='hanja'){move('hanja');break;}filter=target.dataset.subject;modeFilter='all';render();
   document.querySelector('.shelf-subject [aria-pressed=true]')?.focus({preventScroll:true});break;case'play':void launch(target.dataset.game,target.dataset.strategy||'adaptive',target.dataset.purpose||'');break;case'mark-count':{
   const token=target.dataset.token;
   if(countedObjects.has(token))countedObjects.delete(token);else countedObjects.add(token);
   target.setAttribute('aria-pressed',String(countedObjects.has(token)));break;
 }case'show-choices':choicesVisible=true;render();focusQuestionControl(document.querySelector('.answer'));break;case'answer':selectChoice(target);break;case'confirm-choice':if(selectedChoice!==null&&(!currentRound()?.answers[currentRound().index]||retrying))answer(selectedChoice);break;case'next':if(roundOwner!==Progress.learner()){move(currentGame?.subject==='hanja'?'hanja':'home');break;}if(currentGame){companionMessage='';retrying=false;retryAnswer=null;lastResourceGain=null;stopSound();Progress.nextQuestion(currentGame.id,currentGame);render();window.scrollTo({top:0,behavior:'instant'});document.querySelector('main h1')?.focus({preventScroll:true});}break;case'profiles':openModal('profiles');break;case'parents':cloudMessage='';openModal('parents');break;case'cloud-pair':{if(cloudBusy)break;const code=document.querySelector('#cloud-family-code')?.value||'';cloudBusy=true;target.disabled=true;try{await CloudSync.pairFamily(code);const synced=await CloudSync.syncNow();cloudMessage=synced.uploaded||synced.downloaded?'가족 기록과 이 기기 기록을 합쳤어요.':'가족 마법마을에 연결했어요.';Rewards.syncRewards(catalog,Progress.learner());render();app.inert=true;}catch(err){cloudMessage=err.message;}finally{cloudBusy=false;refreshParentDashboard();}break;}case'cloud-sync':{if(cloudBusy)break;cloudBusy=true;try{const synced=await CloudSync.syncNow();cloudMessage=synced.uploaded||synced.downloaded?'기기 기록을 안전하게 합쳤어요.':'이미 최신 기록이에요.';Rewards.syncRewards(catalog,Progress.learner());render();app.inert=true;}catch(err){cloudMessage=err.message;}finally{cloudBusy=false;refreshParentDashboard();}break;}case'cloud-unpair':{if(cloudBusy)break;cloudBusy=true;try{CloudSync.unpairFamily();cloudMessage='이 기기의 가족 연결을 해제했어요. 이 기기의 학습 기록은 그대로 남아 있어요.';}catch(err){cloudMessage=err.message;}finally{cloudBusy=false;refreshParentDashboard();}break;}case'parent-dashboard-profile':if(Object.hasOwn(Progress.LEARNERS,target.dataset.profile)){parentDashboardWho=target.dataset.profile;refreshParentDashboard();document.querySelector(`[data-action="parent-dashboard-profile"][data-profile="${parentDashboardWho}"]`)?.focus({preventScroll:true});}break;case'parent-guide':closeModal();openModal('parent-guide');break;case'parent-dashboard':closeModal();openModal('parents');break;case'close':closeModal();break;case'select-profile':hanjaShown.clear();Progress.selectLearner(target.dataset.profile);showAll=false;filter='all';modeFilter='all';collectionPage=0;rewardCategory='all';rewardFilter='all';closeModal();move('home');break;case'read':speak();break;case'pronounce':speak('answer');break;case'cue':speak('cue');break;case'explain':speak('explain');break;case'export':download();break;case'import':document.querySelector('#import-file').click();break;case'reload':location.reload();break;}
});
document.addEventListener('change',async e=>{
 if(e.target.id==='recap-range')return showStampGroup(app,e.target.selectedIndex);
 if(['gift-category','gift-filter'].includes(e.target.id)){const id=e.target.id,value=e.target.value;if(id==='gift-category')rewardCategory=value;else rewardFilter=value;collectionPage=0;render();document.getElementById(id)?.focus({preventScroll:true});return;}if(e.target.id==='grade-select'){if(BOOK_GRADES.some(([id])=>id===e.target.value)){bookGrades[Progress.learner()]=e.target.value;render();document.querySelector('#grade-select')?.focus({preventScroll:true});}return;}if(e.target.id==='mode-select'){modeFilter=e.target.value;render();document.querySelector('#mode-select')?.focus({preventScroll:true});return;}if(e.target.id!=='import-file'||!e.target.files[0])return;const status=document.querySelector('#import-status');try{if(e.target.files[0].size>10000000)throw new Error('파일이 너무 커요. 배움터에서 내보낸 10MB 이하 기록을 선택해 주세요.');const raw=JSON.parse(await e.target.files[0].text());const family=raw.familySettings?Settings.validateSettings(raw.familySettings):null;const balance=raw.playBalance?PlayBalance.validateBalance(raw.playBalance):null;Progress.importRecords(raw);if(raw.rewards)Rewards.importRewards(raw.rewards);if(family)Settings.saveSettings(family);if(raw.village)VillageState.saveVillage(VillageState.mergeVillage(VillageState.loadVillage(),raw.village));if(raw.growthGoals)Progression.importGoals(raw.growthGoals);if(raw.relationships)RelationshipState.importRelationships(raw.relationships);if(raw.ecology)EcologyState.importEcology(raw.ecology);if(raw.resources)Resources.importResources(raw.resources);if(raw.career)Careers.importCareer(raw.career);if(balance)PlayBalance.importBalance(balance);render();app.inert=Boolean(modal);const freshStatus=document.querySelector("#import-status");if(freshStatus?.isConnected)freshStatus.textContent='기록을 합쳤어요. 원래 모은 별도 그대로예요.';}catch(error){if(status?.isConnected)status.textContent='가져오지 못했어요. '+(error instanceof SyntaxError?'올바른 JSON 기록 파일을 골라 주세요.':error.message);}e.target.value='';});
document.addEventListener('keydown',e=>{
 if(!modal){
   const q=view==='quiz'?currentQuestion():null,r=q&&currentRound();
   if(!r||r.finished||roundOwner!==Progress.learner()||q.interaction?.type!=='numeric'||(!retrying&&r.answers[r.index])||retryAnswer||isBaskets()||e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input, textarea, select, [contenteditable=true], math-scratchpad'))return;
   const d=activityDraft(q);
   const digit=/^[0-9]$/.test(e.key);
   const action=digit?'activity-digit':e.key==='Backspace'?'activity-delete':e.key==='-'?'activity-sign':'';
   if(action){
     e.preventDefault();ActivityUI.interact(q,d,action,digit?Number(e.key):undefined);updateActivity(q,d);
     const output=app.querySelector('.numeric-answer output');
     if(output){output.tabIndex=-1;focusQuestionControl(output);}
   }else if(e.key==='Enter'&&e.target.matches('.numeric-answer output')&&ActivityUI.ready(q,d)){
     e.preventDefault();answer(ActivityUI.draftResponse(q,d));
   }
   return;
 }
 if(e.key==='Escape'){e.preventDefault();closeModal();return;}
 if(e.key!=='Tab')return;
 const dialog=document.querySelector('#modal');if(!dialog)return;
 const list=[...dialog.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')]
  .filter(node=>!node.hidden&&node.getClientRects().length&&getComputedStyle(node).visibility!=='hidden');
 if(!list.length)return;
 const first=list[0],last=list.at(-1);
 if(!list.includes(document.activeElement)){e.preventDefault();(e.shiftKey?last:first).focus();return;}
 if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
});
window.addEventListener('pageshow',()=>{if(catalog.length&&!modal)render();});
window.addEventListener('storage',e=>{if(e.key===Progress.LEARNER_KEY){if(modal)closeModal();showAll=false;filter='all';modeFilter='all';move('home');return;}if(e.key?.startsWith('mv-trace-items-v1:'+Progress.learner()+':')&&!modal&&view!=='quiz'){render();return;}if([Progress.KEY,Progress.LEGACY_KEY,Rewards.REWARDS_KEY,Progression.GOAL_KEY,VillageState.VILLAGE_KEY,RelationshipState.RELATIONSHIP_KEY,EcologyState.ECOLOGY_KEY,CloudSync.SESSION_KEY,CloudSync.CLOUD_STATE_KEY].includes(e.key)&&!modal)render();});
document.addEventListener('submit',e=>{if(e.target.id!=='family-settings')return;e.preventDefault();const status=document.querySelector('#settings-status');try{Settings.saveSettings({tae:{place:e.target.elements.tae.value},se:{place:e.target.elements.se.value}});render();app.inert=true;status.textContent=Settings.storageAvailable()?'이야기 속 장소를 바꿨어요.':'지금은 이 화면에서만 유지돼요. 저장 가능한 브라우저에서 다시 설정해 주세요.';}catch(err){status.textContent=err.message;}});
document.addEventListener('scroll',positionMotion,{passive:true,capture:true});
let layoutSignature=[pageSize(),window.innerWidth<700,window.innerHeight<960].join(':');
window.addEventListener('resize',()=>{
 const next=[pageSize(),window.innerWidth<700,window.innerHeight<960].join(':');
 // Quiz layout is CSS-driven. Resizing must not replace an active answer or focus.
 if(!modal&&view!=='quiz'&&next!==layoutSignature){const active=document.activeElement,action=active?.dataset?.action,id=active?.id;render();const candidates=action?[...app.querySelectorAll('[data-action]')].filter(el=>el.dataset.action===action):[];(id?document.getElementById(id):candidates[0])?.focus({preventScroll:true});}
 layoutSignature=next;positionMotion();
});
window.addEventListener('pagehide',()=>{stopSound();});
try{
 const data=await loadLearningData();
 catalog=data.catalog;
 if(data.bankError){
   adaptiveNotice='임시 기본 출제 방식으로 학습 중입니다. 보호자에게 문항 색인 점검을 요청해 주세요.';
   console.warn('Adaptive bank fallback:',data.bankError);
 }
 if(initialGame){const id=initialGame;initialGame='';await launch(id,'adaptive',id===Baskets.GAME_ID?'foundation':id==='magic-g5-challenge'?'challenge':'');}else render();if(CloudSync.isPaired()){const cloudResult=await CloudSync.autoSync();if(cloudResult?.error){cloudMessage='자동 동기화 대기: '+cloudResult.error;}else if(cloudResult?.paired){Rewards.syncRewards(catalog,Progress.learner());cloudMessage=cloudResult.uploaded||cloudResult.downloaded?'다른 기기의 기록과 자동으로 합쳤어요.':'';render();}}if(initialModal==='parents'){initialModal='';openModal('parents');}}catch(e){error=e.message;render();}
if(document.modelContext?.registerTool){const abort=new AbortController();const register=tool=>{try{Promise.resolve(document.modelContext.registerTool(tool,{signal:abort.signal})).catch(()=>{});}catch{}};
 register({name:'list_learning_games',description:'사용 가능한 학습 게임과 현재 아이의 별을 확인합니다.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:()=>({learner:currentLearner().name,games:published().map(g=>({id:g.id,title:g.title,subject:g.subject,kind:g.kind})),progress:overview()})});
 register({name:'filter_learning_games',description:'배움터의 과목 필터를 바꿉니다. 게임을 시작하거나 점수를 주지 않습니다.',inputSchema:{type:'object',properties:{subject:{type:'string',enum:Object.keys(SUBJECTS)}},required:['subject'],additionalProperties:false},annotations:{readOnlyHint:false},execute:input=>{if(!input||!Object.hasOwn(SUBJECTS,input.subject)||Object.keys(input).some(k=>k!=='subject'))throw new Error('유효한 과목을 선택해 주세요.');filter=input.subject;move('home');return{subject:filter,games:published().filter(g=>filter==='all'||g.subject===filter).map(g=>g.id)};}});
 window.addEventListener('pagehide',()=>abort.abort(),{once:true});
}
