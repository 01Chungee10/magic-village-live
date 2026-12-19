import {schoolArt} from '../pixel/school-art.js';
import {earnedStars} from '../platform/round-recap.js?v=67';
import {choiceOrder} from '../platform/choice-order.js';
import {speakNarration,stopNarration} from '../platform/narration.js?v=66';
import {looks} from '../pixel/sprites.js';
import {readPick,selectionKey} from '../pixel/preferences.js';
import { QUESTIONS } from './questions.js';
import {newSessionId,recommendedCourse,planNext,traceGarden,suggestPercentages} from './garden-irt.js?v=69';

const COURSES = {
  length:{name:'길이 놀이터',emoji:'🎀',units:'cm · m',desc:'리본을 잘라 봐요',title:'길이를 재는 마법',intro:'cm는 작은 길이, m는 더 긴 길이를 잴 때 써요.',rule:'100 cm = 1 m',total:100,unit:'cm',factor:100,big:'m',label:'남은 리본'},
  weight:{name:'무게 주방',emoji:'🍓',units:'g · kg',desc:'과일을 나눠 봐요',title:'무게를 재는 마법',intro:'g는 가벼운 무게, kg는 더 무거운 무게를 잴 때 써요.',rule:'1,000 g = 1 kg',total:1000,unit:'g',factor:1000,big:'kg',label:'남은 딸기'},
  distance:{name:'숲속 산책',emoji:'🌳',units:'m · km',desc:'지도에서 길을 찾아요',title:'먼 길을 재는 마법',intro:'m를 1,000개 모으면 km가 돼요. 멀리 가는 길에 써요.',rule:'1,000 m = 1 km',total:1000,unit:'m',factor:1000,big:'km',label:'앞으로 갈 길'},
  mix:{name:'퍼센트 마법',emoji:'🪄',units:'단위 × %',desc:'남은 비율을 알아봐요',title:'100조각의 마법',intro:'%는 전체를 똑같이 100조각으로 나누었을 때 몇 조각인지 알려줘요.',rule:'전체 = 100% · 절반 = 50%',total:100,unit:'cm',factor:100,big:'m',label:'남은 리본'}
};
const AWARDS=[{score:30,emoji:'🌱',name:'호기심 새싹'},{score:80,emoji:'🌸',name:'발견의 꽃'},{score:150,emoji:'🦋',name:'반짝 나비'},{score:240,emoji:'👑',name:'단위 요정'}];
const KEY='fairy-math-garden-v1';
const app=document.querySelector('#app');
const fmt=n=>Number(n.toFixed(4)).toLocaleString('ko-KR',{maximumFractionDigits:4});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const freshProfile=()=>({level:1,records:{},sessions:0,active:null,paused:{}});
const blank=()=>({version:1,selected:'tae',profiles:{tae:freshProfile(),se:freshProfile()}});
const names={tae:'태희',se:'세희'};
let storageOK=true, state=blank(), view='home', lessonCourse='length', modal=null, previousFocus=null, explanationPage=0, reviewingQuestion=false, questionPage=1, collectionPanel=0;
let motion=null, motionReady=null;
const fairyTitle=id=>looks[id][readPick(id)??0];
function syncLooks(){
  for(const who of Object.keys(names))document.documentElement.style.setProperty('--'+who+'-row',((readPick(who)??0)*50)+'%');
}
syncLooks();
window.addEventListener('pageshow',syncLooks);
window.addEventListener('storage',e=>{if(!e.key||Object.keys(names).some(id=>selectionKey(id)===e.key))syncLooks();});
function avatar(id=state.selected){return `<span class="fairy-avatar ${id}" role="img" aria-label="${fairyTitle(id)}"></span>`;}
function companion(mode,message){return `<aside class="companion ${state.selected} ${mode}" aria-label="${names[state.selected]}의 학습 도우미">${avatar()}<div class="companion-copy"><small>${fairyTitle(state.selected)}</small><p>${esc(message)}</p></div></aside>`;}
function motionMode(){const a=profile().active?.answers[profile().active?.index];return view==='result'?'finished':view==='quiz'&&a&&!reviewingQuestion?(a.correct?'success':'retry'):['lesson','quiz'].includes(view)?'thinking':'welcome';}
function equipped(){try{const id=JSON.parse(localStorage.getItem('sparkle-rewards-v1'))?.profiles?.[state.selected]?.equipped?.id;return ['trail-stars','halo','comet'].includes(id)?[id]:[];}catch{return [];}}
function syncMotion(){const stage=document.querySelector('#motion-stage'),portrait=document.querySelector('main .fairy-avatar');if(!stage)return;stage.hidden=!portrait;if(portrait){const r=portrait.getBoundingClientRect();Object.assign(stage.style,{left:`${r.left}px`,top:`${r.top}px`,width:`${r.width}px`,height:`${r.height}px`});}motion?.update({who:state.selected,mode:motionMode(),equipped:equipped()});}
function fitScreen(){app.classList.remove('scroll-fallback');if(view==='quiz'||view==='lesson'){syncMotion();return;}requestAnimationFrame(()=>{const main=document.querySelector('#main'),boxes=[app,main,...document.querySelectorAll('main .card,main .concept-controls,main .explanation-step')].filter(Boolean);if(boxes.some(box=>box.scrollHeight>box.clientHeight+4))app.classList.add('scroll-fallback');syncMotion();});}
function loadMotion(){if(motionReady||!app.querySelector('main .fairy-avatar')?.offsetWidth||matchMedia('(prefers-reduced-motion: reduce)').matches)return;motionReady=import('../pixel/lesson-sparks.js').then(async({initMotion})=>{motion=await initMotion(document.querySelector('#motion-stage'));syncMotion();}).catch(()=>{document.body.classList.add('css-motion');});}
window.addEventListener('scroll',syncMotion,{passive:true});
window.addEventListener('resize',()=>{if(view==='collection'&&!modal)render();else fitScreen();});
window.addEventListener('pagehide',e=>{if(!e.persisted)motion?.dispose();});
window.addEventListener('pageshow',e=>{if(e.persisted){try{const shared=JSON.parse(localStorage.getItem('sparkle-learner-v1'));if(shared&&Object.hasOwn(names,shared.id)&&state.selected!==shared.id){state.selected=shared.id;go('home');}}catch{}fitScreen();}});
document.fonts?.ready.then(fitScreen);
function sanitize(raw){
  if(!raw||raw.version!==1||!raw.profiles)throw new Error('지원하지 않는 기록 파일이에요.');
  const next=blank();next.selected=['tae','se'].includes(raw.selected)?raw.selected:'tae';
  for(const id of ['tae','se']){
    const source=raw.profiles[id];if(!source||typeof source!=='object')throw new Error('아이별 기록을 찾을 수 없어요.');
    const p=next.profiles[id];p.level=source.level===2?2:1;p.sessions=Math.max(0,Math.min(100000,Math.floor(Number(source.sessions)||0)));
    for(const q of QUESTIONS){const r=source.records?.[q.id];if(r&&[2,10].includes(r.best))p.records[q.id]={best:r.best,seen:Math.max(1,Math.min(100000,Math.floor(Number(r.seen)||1)))};}
    const s=source.active;
    if(s&&COURSES[s.course]&&[1,2].includes(s.level)&&Array.isArray(s.ids)&&s.ids.length===5&&new Set(s.ids).size===5&&s.ids.every(id=>QUESTIONS.some(q=>q.id===id&&q.course===s.course&&q.level===s.level))&&Number.isInteger(s.index)&&s.index>=0&&s.index<=5&&Array.isArray(s.answers)){
      const answers=s.answers.slice(0,5).filter((a,i)=>a&&a.id===s.ids[i]&&Number.isInteger(a.choice)&&a.choice>=0&&a.choice<3&&Number.isInteger(a.earned)&&a.earned>=0&&a.earned<=10).map(a=>({...a,correct:a.choice===QUESTIONS.find(q=>q.id===a.id).answer}));
      if(answers.length>=s.index&&answers.length<=Math.min(s.index+1,5))p.active={traceId:typeof s.traceId==='string'&&/^garden-[a-z0-9-]{8,70}$/.test(s.traceId)?s.traceId:newSessionId(),course:s.course,level:s.level,ids:[...s.ids],index:s.index,answers,finished:s.finished===true&&s.index===5};
    }
  }
  for(const id of ['tae','se']){const paused=raw.profiles[id].paused;if(paused&&typeof paused==='object')for(const [key,session] of Object.entries(paused)){if(!/^(length|weight|distance|mix)-[12]$/.test(key))continue;const temp=blank();temp.profiles[id].active=session;const valid=sanitize(temp).profiles[id].active;if(valid&&!valid.finished&&key===valid.course+'-'+valid.level)next.profiles[id].paused[key]=valid;}}
  return next;
}
try{const raw=localStorage.getItem(KEY);if(raw)state=sanitize(JSON.parse(raw));}catch{storageOK=false;}
// Shared learner choice from the family launchpad; existing scores keep their original key.
try{const shared=JSON.parse(localStorage.getItem('sparkle-learner-v1'));if(shared&&Object.hasOwn(names,shared.id))state.selected=shared.id;}catch{}
const profile=()=>state.profiles[state.selected];
const score=(p=profile())=>Object.values(p.records).filter(r=>r.best===10).length*10;
function mergeRecords(incoming){for(const id of ['tae','se']){const p=state.profiles[id],src=incoming.profiles[id];for(const [qid,r] of Object.entries(src.records)){const old=p.records[qid];p.records[qid]={best:Math.max(old?.best||0,r.best),seen:Math.max(old?.seen||0,r.seen)};}p.sessions=Math.max(p.sessions,src.sessions);}}
function save(){try{const stored=localStorage.getItem(KEY);if(stored){try{mergeRecords(sanitize(JSON.parse(stored)));}catch{}}localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;}catch{storageOK=false;}}
function stopSpeech(){
  stopNarration();
  const node=document.getElementById('garden-voice');
  if(node)node.textContent='';
}
let shownAt=0;
function go(next){stopSpeech();if(next==='quiz')shownAt=Date.now();if(next!=='quiz'){reviewingQuestion=false;retryMode=false;retryChoice=null;}view=next;render();window.scrollTo({top:0,behavior:'instant'});document.querySelector('main h1,main h2')?.focus({preventScroll:true});}
function header(){return `<header class="header"><button class="brand" data-action="home" aria-label="반짝 단위 정원 처음으로"><b class="brand-mark" aria-hidden="true">✦</b><span>단위 정원</span></button><div class="userbar"><span class="score-pill" aria-label="단위 정원의 누적 별 ${score()}개">⭐ ${score()}</span><button class="profile-button" data-action="profiles" aria-label="아이 바꾸기, 현재 ${names[state.selected]}">${avatar()}${names[state.selected]}<span class="chevron" aria-hidden="true">⌄</span></button></div><nav class="nav" aria-label="주 메뉴"><a class="hub-link" href="../village/?who=${state.selected}">‹ 마을로</a><button data-action="home" class="${view!=='collection'?'active':''}" ${view!=='collection'?'aria-current="page"':''}>놀이하기</button><button data-action="collection" class="${view==='collection'?'active':''}" ${view==='collection'?'aria-current="page"':''}>별 보관함</button></nav></header>`;}
function footer(){return `<footer class="footer"><a class="garden-exit" href="../village/?who=${state.selected}">‹ 마법마을</a><button data-action="parents">보호자 안내</button></footer>`;}
function nextAward(){return AWARDS.find(a=>a.score>score());}
function home(){const p=profile(),next=nextAward(),suggested=recommendedCourse(state.selected,p);return `<div class="home-screen"><section class="welcome"><div class="welcome-copy"><h1 tabindex="-1">${names[state.selected]}야, <em>같이 발견해 볼까?</em></h1><p>재고, 나누고, 얼마나 남았는지 알아봐요.</p></div>${companion('idle','무엇부터 재 볼까?')}</section><div class="section-head"><div class="section-title"><h2>오늘의 놀이</h2><span>한 번에 5문제</span></div><div class="segmented" aria-label="난이도"><button data-action="level" data-level="1" aria-pressed="${p.level===1}">🌱 새싹</button><button data-action="level" data-level="2" aria-pressed="${p.level===2}">✨ 반짝</button></div></div><div class="course-grid">${Object.entries(COURSES).map(([id,c])=>`<button class="course ${id}" data-action="lesson" data-course="${id}"><span class="course-icon" aria-hidden="true">${courseArt(id)}</span><span class="course-copy"><span class="units">${suggested===id?'추천 · ':''}${c.units}</span><h3>${c.name}</h3><p>${c.desc}</p></span><span class="play-dot" aria-hidden="true">▶</span></button>`).join('')}</div><p class="level-note">${p.level===1?'전체와 절반부터 차근차근 배워요.':'10%, 25%, 75%처럼 여러 비율을 만나요.'}</p>${p.active&&!p.active.finished?`<div class="resume"><span>${COURSES[p.active.course].emoji} 하던 놀이가 있어요</span><button data-action="resume">이어서 풀기</button></div>`:''}<section class="reward-preview"><span class="gift-icon" aria-hidden="true">${next?next.emoji:'👑'}</span><div class="reward-copy"><h3>${next?`‘${next.name}’까지 별 ${next.score-score()}개`:'단위 요정의 정원이 반짝여요!'}</h3><p>문제를 처음 맞히면 별 10개를 받아요.</p><div class="reward-track" role="progressbar" aria-label="다음 단위 정원 선물까지 누적 별" aria-valuenow="${Math.min(score(),next?.score||240)}" aria-valuemin="0" aria-valuemax="${next?.score||240}"><span style="width:${Math.min(100,score()/(next?.score||240)*100)}%"></span></div></div><a class="text-button" href="../pixel/?who=${state.selected}#shop">옷장 열기 ›</a></section></div>`;}
function bar(percent,{grid=false}={}){const count=grid?100:20;return `<div class="${grid?'grid100':'bar'}" role="img" aria-label="전체 중 ${percent}%가 남아 있는 그림">${Array.from({length:count},(_,i)=>`<span class="${i<count*percent/100?'filled':''}"></span>`).join('')}</div>`;}
const percentPreview=()=>state.selected==='tae'&&profile().level===2;
function lesson(){
  const c=COURSES[lessonCourse], p=profile();
  const active=p.active&&!p.active.finished&&p.active.course===lessonCourse&&p.active.level===p.level;
  const resume=active||p.paused[lessonCourse+'-'+p.level];
  const instructions=percentPreview()?{
    length:'리본 100cm의 75%를 쓰면 몇 cm가 남을까요?',
    weight:'딸기 1kg의 75%를 먹으면 몇 g이 남을까요?',
    distance:'1km의 75%를 걸으면 몇 m가 남을까요?',
    mix:'리본의 75%를 쓰면 몇 %가 남을까요?'
  }:{
    length:'리본을 절반만큼 남겨 볼까요?',
    weight:'딸기 1kg의 절반은 몇 g일까요?',
    distance:'1km 중 절반이 남으면 몇 m일까요?',
    mix:'리본의 25%만 남겨 볼까요?'
  };
  return `<div class="garden-studio first-look">
    <div class="bench-header"><button class="back" data-action="home">‹ 단위 정원</button><strong>${c.name}</strong><a href="../village/?who=${state.selected}">마법마을</a></div>
    <section class="bench-pane lesson-lab">
      <div class="lesson-intro">
        ${courseArt(lessonCourse)}
        <h1 tabindex="-1">${instructions[lessonCourse]}</h1>
        <p>${c.rule}</p>
      </div>
      <div class="try-unit">
        <div class="concept-label"><label for="portion">남은 양</label><span id="portion-label">100%</span></div>
        <div id="concept-picture">${bar(100,{grid:lessonCourse==='mix'})}</div>
        <input id="portion" class="range" type="range" min="0" max="100" step="25" value="100" aria-valuetext="100퍼센트, 전체">
        <div class="range-labels"><span>없음</span><span>절반</span><span>전체</span></div>
        <div class="concept-result" aria-live="polite" id="concept-result">${conceptResult(100)}</div>
      </div>
      <button class="primary" data-action="start" data-course="${lessonCourse}">${resume?'이어서 풀기':'다섯 이야기 시작'} →</button>
    </section>
  </div>`;
}
function conceptResult(percent){
  const c=COURSES[lessonCourse],v=c.total*percent/100;
  const detail={0:'하나도 남지 않았어요.',25:'똑같이 나눈 네 칸 중 한 칸이에요.',50:'둘로 나눈 한쪽이 전체의 50%예요.',75:'네 칸 중 세 칸이 남았어요.',100:'동그란 손잡이를 움직여 보세요.'};
  const target=lessonCourse==='mix'||percentPreview()?25:50;
  const note=percent===target?'찾았어요! '+detail[percent]:detail[percent];
  return `<strong>${fmt(v)} ${c.unit} = ${fmt(v/c.factor)} ${c.big}</strong><p>${note}</p>`;
}
function courseArt(id){
  const art={length:'scroll',weight:'strawberry',distance:'tree',mix:'crystal'}[id];
  return `<img class="course-picture" src="${schoolArt(art)}" width="82" height="82" alt="">`;
}
let pendingChoice=null, questionKey='', removed=new Set(), retryMode=false, retryChoice=null;
function unitModel(q){
  const steps=q.level===1?4:q.percent%25===0?4:q.percent%20===0?5:10;
  if(q.baseUnit==='m')return {steps,kind:'route',label:'지나온 길',action:'지금 있는 곳으로 옮겨 보세요.',marker: /🚲|🚗|🚌|⛴️|🚂|🚀/.test(q.emoji)?q.emoji:'🥾'};
  if(q.baseUnit==='g')return {steps,kind:'weight',label:'덜어 낸 양',action:'쓴 만큼 눌러 덜어요. 한 번 더 누르면 돌아와요.'};
  const built=/기찻길|울타리/.test(q.story);
  if(built)return {steps,kind:'build',label:'만든 길이',action:'지금까지 만든 곳에 표시해 보세요.',marker:q.story.includes('울타리')?'🌷':'🚂'};
  if(q.emoji==='🍜')return {steps,kind:'ribbon',label:'먹은 길이',action:'먹은 길이만큼 젓가락을 옮겨 보세요.',marker:'🥢'};
  return {steps,kind:'ribbon',label:'쓴 길이',action:'쓴 길이만큼 가위를 옮겨 보세요.',marker:'✂️'};
}
function readout(q,amount){
  const model=unitModel(q), percent=Math.round(100*amount/model.steps);
  return `<span>${model.label} <b>${percent}%</b></span><span>남은 부분 <b>${100-percent}%</b></span>`;
}
function workbench(q){
  const model=unitModel(q), amount=removed.size;
  const perPiece=fmt(q.total/model.steps)+' '+q.baseUnit;
  const isWeight=model.kind==='weight';
  const cells=Array.from({length:model.steps},(_,i)=>{
    if(isWeight)return `<button type="button" data-action="weigh" data-piece="${i}" aria-label="${i+1}번째 ${perPiece} 묶음 덜기" aria-pressed="${removed.has(i)}"><span aria-hidden="true">${q.emoji}</span></button>`;
    return '<i aria-hidden="true"></i>';
  }).join('');
  const board=isWeight
    ? `<div class="fruit-tray" style="--cols:${Math.min(5,model.steps)}">${cells}</div>`
    : `<div class="unit-path" style="--done:${amount*100/model.steps}%">
        <div class="unit-track">${cells}</div>
        <span class="unit-marker" aria-hidden="true">${model.marker}</span>
        <input id="unit-tool" aria-label="${model.label}" aria-valuetext="${fmt(amount*q.total/model.steps)} ${q.baseUnit}" type="range" min="0" max="${model.steps}" step="1" value="${amount}">
      </div>`;
  return `<div class="workshop ${model.kind}">
    <h2>${model.action}</h2>
    <p>한 ${isWeight?'묶음':'칸'}은 ${perPiece}</p>
    ${board}
    <output aria-live="polite">${readout(q,amount)}</output>
  </div>`;
}
function quiz(){
  const session=profile().active;
  if(!session)return home();
  if(session.index===5)return result();
  const q=QUESTIONS.find(q=>q.id===session.ids[session.index]), answered=session.answers[session.index];
  const key=[state.selected,session.traceId,session.index].join(':');
  if(key!==questionKey){
    questionKey=key;pendingChoice=null;removed=new Set();questionPage=1;explanationPage=0;retryMode=false;retryChoice=null;
  }
  const progress=session.ids.map((_,i)=>`<i class="${i<session.index?'filled':i===session.index?'now':''}"></i>`).join('');
  const top=`<div class="bench-header">
    <button class="back" data-action="home">‹ 정원</button>
    <div class="bench-count"><strong>${COURSES[q.course].name} · ${session.index+1} / 5</strong><div aria-hidden="true">${progress}</div></div>
    <button class="back" data-action="listen" aria-label="현재 화면 읽어주기">▷ 듣기</button>
  </div><div class="bench-voice" role="status" id="garden-voice"></div>`;
  let body;
  if(answered&&!reviewingQuestion&&!retryMode)body=feedback(q,answered,session);
  else {
    const nav=`<nav class="bench-tabs" aria-label="문제 화면">
      <button type="button" data-action="bench-page" data-page="1" aria-pressed="${questionPage===1}">직접 해 보기</button>
      <button type="button" data-action="bench-page" data-page="2" aria-pressed="${questionPage===2}">답 고르기</button>
    </nav>`;
    const picked=retryMode?retryChoice:answered?answered.choice:pendingChoice;
    const options=choiceOrder(q,session.ids.join(':')).map((i,pos)=>`<button type="button" class="choice" data-action="answer" data-choice="${i}" aria-pressed="${picked===i}" ${answered&&!retryMode?'disabled':''}><span class="choice-num">${pos+1}</span>${esc(q.choices[i])}</button>`).join('');
    const stem=`<div class="bench-story"><h1 tabindex="-1"><span aria-hidden="true">${q.emoji}</span> ${esc(q.title)}</h1><p>${esc(q.story)}</p><strong>${esc(q.prompt)}</strong></div>`;
    const answerLabel=retryMode?'다시 확인하기':'이 답으로 확인';
    const submit=answered&&!retryMode?'<button class="primary" data-action="back-feedback">풀이로 돌아가기</button>':`<button class="primary" data-action="confirm-garden" ${picked===null?'disabled':''}>${answerLabel}</button>`;
    const activity=questionPage===1?workbench(q):`<div class="choices" role="group" aria-label="답 고르기">${options}</div>`;
    const next=questionPage===1?'<button class="primary" data-action="bench-page" data-page="2">답 고르기 →</button>':submit;
    body=`<section class="bench-pane garden-sheet">${stem}<div class="work-side">${nav}${activity}${next}</div></section>`;
  }
  return `<div class="garden-studio">${top}${body}</div>`;
}
function correctionHint(q,picked){
  const target=q.choices[q.answer], own=q.choices[picked];
  const sameAmount=target.split('·')[0]===own.split('·')[0];
  const used=unitModel(q).label;
  const pair=used+(used.endsWith('이')?'와':'과')+' 남은 부분';
  return sameAmount
    ? `남은 양은 찾았어요. ${q.baseUnit==='cm'?'100':'1,000'} ${q.baseUnit} = 1 ${q.convertUnit}예요. 큰 단위로 바꿔 볼까요?`
    : `${pair}을 합치면 전체의 100%예요. 남은 칸을 다시 세어 보세요.`;
}
function traceSubmission(s,q,choice,event){
  const model=unitModel(q);
  const operation=model.label+' '+fmt(removed.size*q.total/model.steps)+' '+q.baseUnit;
  traceGarden(state.selected,s,q,shownAt,event,choice,'',operation);
  // An incorrect submission immediately displays a specific hint. Repaints,
  // speech and revisiting the same feedback page must never add attempts.
  if(choice!==q.answer)traceGarden(state.selected,s,q,shownAt,'hint',null,correctionHint(q,choice));
}
function feedback(q,a,session){
  const final=explanationPage>=q.explain.length;
  const why=explanationPage>0;
  const correcting=retryChoice!==null;
  const picked=correcting?retryChoice:a.choice;
  const correct=picked===q.answer;
  const target=q.choices[q.answer], own=q.choices[picked];
  const hint=correctionHint(q,picked);
  const showSolution=correct||correcting;
  const retry=!correct&&!correcting&&!why;
  const title=why?esc(q.visualLabel):correct?(correcting?'다시 생각해 냈어요!':'맞았어요!'):correcting?'두 답을 비교해 볼까요?':'한 번 더 생각해 봐요';
  const content=why?`<p>${esc(q.explain[explanationPage-1])}</p>${bar(q.percent)}`
    : `${!correct?'<p>고른 답 <b>'+esc(own)+'</b></p>':''}
      ${showSolution?'<p>정답 <b>'+esc(target)+'</b></p>':''}
      <p>${correct?esc(q.explain[0]):hint}</p>`;
  return `<section class="bench-pane bench-feedback" id="feedback" tabindex="-1">
    <div class="bench-discovery">
      <img width="72" height="72" src="${schoolArt(correct?'star':'sprout')}" alt="">
      <small>${why?'풀이 '+explanationPage+' / '+q.explain.length:esc(q.title)}</small>
      <h1>${title}</h1>${content}
    </div>
    <div class="bench-foot">
      <button class="back" data-action="${why?'explain-prev':'review-question'}">${why?'‹ 이전':'문제 보기'}</button>
      ${final?'':`<button class="back" data-action="explain-next">${why?'다음 풀이':'풀이 보기'} ›</button>`}
      ${retry?'<button class="primary" data-action="retry-garden">다시 풀기</button>':''}
      <button class="${retry?'back':'primary'}" data-action="next">${session.index===4?'놀이 마치기':'다음 문제'} →</button>
    </div>
  </section>`;
}
function result(){
  const s=profile().active;
  if(!s)return home();
  const offer=suggestPercentages(state.selected,s);
  const action=offer
    ? '<button class="secondary" data-action="challenge">반짝 도전</button>'
    : '<button class="secondary" data-action="home">정원으로</button>';
  const correct=s.answers.filter(a=>a.correct).length,earned=s.answers.reduce((n,a)=>n+earnedStars(a),0);
  const reflection={length:'집에서 1m쯤 되는 물건을 함께 찾아볼까?',weight:'1kg 과일의 절반은 왜 500g일까?',distance:'1km를 절반 걸으면 몇 m가 남을까?',mix:'크기가 다른 두 리본도 절반은 둘 다 50%일까?'}[s.course];
  return `<div class="activity result-screen"><section class="card result"><h1 tabindex="-1">${names[state.selected]}의 생각이 자랐어!</h1>${companion('celebrate','어떤 방법으로 남은 양을 찾았어?')}<p class="result-sub">${offer?'이제 반짝에서 여러 비율을 만나 볼까요?':correct===5?'새로운 발견이 반짝반짝!':'함께 배운 문제도 소중한 발견이야.'}</p><div class="result-stats">${earned?`<div class="stat"><strong>⭐ +${earned}</strong><span>이번에 모은 별</span></div>`:''}<div class="stat"><strong>${correct} / 5</strong><span>처음 맞힌 답</span></div></div><div class="reflection"><small>엄마 아빠에게 들려줘</small>${reflection}</div><a class="primary reward-link" href="../pixel/?who=${state.selected}#shop">옷장 열기 ›</a><div class="result-actions">${action}<button class="secondary" data-action="collection">단위 정원의 별 보기</button></div></section></div>`;
}
function collection(){const p=profile(),mastered=Object.values(p.records).filter(r=>r.best===10).length,compact=window.innerWidth<=590&&window.innerHeight<760;return `<div class="collection-screen ${compact?'collection-paged':''}"><section class="collection-head"><div><h1 tabindex="-1">${names[state.selected]}의 누적 별 ${score()}개</h1><p>단위 정원에서 차곡차곡 모은 발견</p></div><a class="secondary" href="../learning.html?view=collection&amp;who=${state.selected}">쓸 수 있는 별 보기 ›</a></section>${compact?`<div class="collection-tabs" aria-label="보관함 보기"><button class="secondary" data-action="collection-panel" data-panel="0" aria-pressed="${collectionPanel===0}">🌱 단위 정원 선물</button><button class="secondary" data-action="collection-panel" data-panel="1" aria-pressed="${collectionPanel===1}">📖 찾은 이야기</button></div>`:''}${!compact||collectionPanel===0?`<div class="award-grid">${AWARDS.map(a=>`<article class="award ${score()<a.score?'locked':''}"><span class="award-icon" aria-hidden="true">${a.emoji}</span><div><h3>${a.name}</h3><p>${score()>=a.score?'✨ 정원에 도착!':`별 ${a.score}개에 만나요`}</p></div></article>`).join('')}</div>`:''}${!compact||collectionPanel===1?`<section class="mastery"><h2>내가 찾은 이야기</h2>${Object.entries(COURSES).map(([id,c])=>`<div class="mastery-row"><span>${c.emoji} ${c.name}</span><span>${QUESTIONS.filter(q=>q.course===id&&p.records[q.id]?.best===10).length} / ${QUESTIONS.filter(q=>q.course===id).length}</span></div>`).join('')}<p class="saved-note">총 ${mastered}개의 이야기에서 정답을 찾았어요. 기록은 이 기기에 저장돼요.</p></section>`:''}${companion('idle','별은 우리 배움의 발자국이야. 배움터에서 다른 놀이의 별도 함께 만나!')}</div>`;}

function render(){app.dataset.learner=state.selected;const content=({home,lesson,quiz,collection,result}[view]||home)();app.innerHTML=`${header()}<main id="main" class="view-${view}">${!storageOK?'<div class="status-message" role="status">기록 저장이 어려워요. 보호자 안내에서 내보내 주세요.</div>':''}${content}</main>${footer()}`;fitScreen();loadMotion();}
function start(course){
  if(!Object.hasOwn(COURSES,course))throw new Error('알 수 없는 놀이예요.');
  questionPage=1;
  explanationPage=0;
  const p=profile(),key=course+'-'+p.level;
  let resume=null;
  if(p.active&&!p.active.finished){
    if(p.active.course===course&&p.active.level===p.level)resume=p.active;
    else p.paused[p.active.course+'-'+p.active.level]=p.active;
  }
  resume=resume||p.paused[key];
  if(resume){
    p.active=resume;
    delete p.paused[key];
  }else {
    p.active={course,level:p.level,traceId:newSessionId(),ids:[],index:0,answers:[],finished:false};
    planNext(state.selected,p,p.active);
  }
  save();
  go('quiz');
  return {course,count:p.active.ids.length,resumed:Boolean(resume)};
}
function answer(choice){
  const p=profile(),s=p.active;
  if(view!=='quiz'||!s||s.index>=5||s.answers[s.index])return false;
  if(!Number.isInteger(choice)||choice<0||choice>2)throw new Error('답을 하나 골라 주세요.');
  const q=QUESTIONS.find(q=>q.id===s.ids[s.index]),correct=choice===q.answer;
  const old=p.records[q.id]?.best||0,best=Math.max(old,correct?10:2),earned=best-old;
  p.records[q.id]={best,seen:(p.records[q.id]?.seen||0)+1};
  s.answers.push({id:q.id,choice,correct,earned});
  explanationPage=0;
  reviewingQuestion=false;
  save();
  traceSubmission(s,q,choice,'answer');
  render();
  document.querySelector('#feedback')?.focus({preventScroll:true});
  if(correct)motion?.burst('success');
  document.querySelector('#announcer').textContent=correct?'맞았어요. 정답 해설을 한 걸음씩 확인해요.':'함께 알아봐요. 정답 해설을 한 걸음씩 확인해요.';
  return true;
}
function next(){
  const p=profile(),s=p.active;
  if(!s||s.finished||!s.answers[s.index])return;
  s.index++;
  explanationPage=0;
  questionPage=1;
  reviewingQuestion=false;
  if(s.index===5){s.finished=true;p.sessions++;}
  else planNext(state.selected,p,s);
  save();
  go(s.finished?'result':'quiz');
  if(s.finished)motion?.burst('finished');
}
function selectProfile(id){if(!names[id])throw new Error('아이를 선택해 주세요.');state.selected=id;try{localStorage.setItem('sparkle-learner-v1',JSON.stringify({id}));}catch{}save();closeModal();go('home');}
function openModal(type){modal=type;previousFocus=document.activeElement;const wrap=document.createElement('div');wrap.className='overlay';wrap.id='modal';wrap.innerHTML=`<section role="dialog" aria-modal="true" aria-labelledby="dialog-title" class="dialog"><div class="dialog-top"><h2 id="dialog-title">${type==='profiles'?'누구의 정원으로 갈까?':'보호자 안내'}</h2><button class="close" data-action="close" aria-label="닫기">×</button></div>${type==='profiles'?`<div class="profiles">${Object.entries(names).map(([id,name])=>`<button class="profile-choice" data-action="select-profile" data-profile="${id}">${avatar(id)}<span>${name}</span><small>${fairyTitle(id)}</small></button>`).join('')}</div>`:`<div class="parent-copy"><p><strong>새싹</strong>은 전체·절반과 단위 변환을, <strong>반짝</strong>은 다양한 백분율과 단위를 함께 배웁니다. 0.5는 절반으로 먼저 소개합니다.</p><p>총 48문항이며 한 번에 5개씩 만납니다. 고른 놀이와 단계 안에서 이전 풀이를 바탕으로 다음 문제를 고릅니다. 난도는 문제의 단위와 비율을 기준으로 추정한 값입니다. 실제 물건을 재거나 아이가 풀이를 말로 설명하도록 함께해 주세요.</p><p><strong>별 모으기</strong><br>한 문제를 처음 맞히면 별 10개를 받습니다. 틀렸던 문제도 다음 회차에 맞히면 10개를 받습니다. 같은 문제에서 별은 한 번만 받습니다. 단위 정원에는 누적 별이 표시되며, 옷장에서는 선물을 사고 남은 별을 확인할 수 있습니다.</p><p><strong>기록 저장</strong><br>현재 기기의 이 브라우저에 태희·세희 기록을 따로 저장합니다. 다른 기기로 자동 동기화되지 않으며, 방문 기록 삭제나 비공개 모드 종료 시 사라질 수 있습니다. 이곳의 내보내기 파일은 단위 정원의 별과 진행 상황을 담습니다. 답변과 힌트의 상세 내역은 별도로 기록합니다.</p><div class="parent-actions"><button class="secondary" data-action="export">기록 내보내기</button><button class="secondary" data-action="import">기록 가져오기</button></div><input id="import-file" type="file" accept="application/json,.json" hidden><p id="import-status" role="status" style="margin-top:12px"></p><p>읽어주기 버튼을 누르면 지금 사용하는 음성을 화면에서 확인할 수 있어요.</p></div>`}</section>`;document.body.append(wrap);app.inert=true;document.body.style.overflow='hidden';wrap.querySelector('button').focus();}
function closeModal(){document.querySelector('#modal')?.remove();app.inert=false;document.body.style.overflow='';modal=null;previousFocus?.focus();}
function exportData(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`fairy-garden-records-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function mergeData(imported){for(const id of ['tae','se']){const p=state.profiles[id],src=imported.profiles[id];for(const [qid,r]of Object.entries(src.records)){const old=p.records[qid];p.records[qid]={best:Math.max(old?.best||0,r.best),seen:Math.max(old?.seen||0,r.seen)};}p.sessions=Math.max(p.sessions,src.sessions);}save();render();}
window.addEventListener('pagehide',stopSpeech);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpeech();});
function listen(){
  const session=profile().active,q=session&&QUESTIONS.find(item=>item.id===session.ids[session.index]);
  if(!q)return;
  const a=session.answers[session.index];
  let parts=[q.story+' '+q.prompt];
  if(a&&!reviewingQuestion&&!retryMode) {
    const discovery=document.querySelector('.bench-discovery');
    parts=Array.from(discovery.querySelectorAll('h1,p')).flatMap(node=>{
      const text=node.textContent;
      if(text.startsWith('고른 답'))return [];
      return text.startsWith('정답 ')?['정답',text.slice(3)]:[text];
    });
  } else if(questionPage===1)parts.push(unitModel(q).action);
  else choiceOrder(q,session.ids.join(':')).forEach((i,n)=>parts.push((n+1)+'번',q.choices[i]));
  speakNarration(parts.map(text=>text.replaceAll('태희','루미').replaceAll('세희','모모')),{onStatus:message=>{const node=document.getElementById('garden-voice');if(node)node.textContent=message;}});
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const action=b.dataset.action;if(view==='quiz'&&action!=='listen')stopSpeech();switch(action){
    case'bench-page':questionPage=Number(b.dataset.page);render();document.querySelector('.bench-tabs [aria-pressed=true]')?.focus({preventScroll:true});break;
    case'weigh':{
      const session=profile().active;
      const q=QUESTIONS.find(item=>item.id===session?.ids[session.index]);
      if(!q)break;
      const index=Number(b.dataset.piece);
      if(removed.has(index))removed.delete(index);
      else removed.add(index);
      b.setAttribute('aria-pressed',String(removed.has(index)));
      document.querySelector('.workshop output').innerHTML=readout(q,removed.size);
      break;
    }
    case'retry-garden':
      retryMode=true;
      shownAt=Date.now();
      retryChoice=null;
      questionPage=1;
      render();
      document.querySelector('.bench-story h1')?.focus({preventScroll:true});
      break;
    case'challenge':{
      const p=profile();
      if(view!=='result'||!suggestPercentages(state.selected,p.active))break;
      lessonCourse=p.active.course;
      p.level=2;
      save();go('lesson');
      break;
    }
    case'home':go('home');break;case'collection':go('collection');break;case'collection-panel':collectionPanel=Number(b.dataset.panel)===1?1:0;render();break;case'level':profile().level=Number(b.dataset.level);save();render();break;case'lesson':lessonCourse=b.dataset.course;go('lesson');break;case'start':start(b.dataset.course);break;case'answer':{
      if(view!=='quiz'||(!retryMode&&profile().active?.answers[profile().active.index]))break;
      const picked=Number(b.dataset.choice);
      if(retryMode)retryChoice=picked;
      else pendingChoice=picked;
      for(const option of document.querySelectorAll('.garden-sheet [data-choice]'))option.setAttribute('aria-pressed',String(Number(option.dataset.choice)===picked));
      const submit=document.querySelector('[data-action="confirm-garden"]');if(submit)submit.disabled=false;
      break;
    }
    case'confirm-garden':
      if(retryMode&&Number.isInteger(retryChoice)){
        const s=profile().active,q=QUESTIONS.find(x=>x.id===s.ids[s.index]);
        retryMode=false;
        traceSubmission(s,q,retryChoice,'retry');
        explanationPage=0;
        render();
        document.querySelector('#feedback')?.focus({preventScroll:true});
      }else if(!retryMode&&Number.isInteger(pendingChoice))answer(pendingChoice);
      break;
    case'next':next();break;
    case'explain-next':
    case'explain-prev':{
      const s=profile().active,q=QUESTIONS.find(x=>x.id===s.ids[s.index]);
      explanationPage+=action==='explain-next'?1:-1;
      if(explanationPage>0)traceGarden(state.selected,s,q,shownAt,'hint',null,'풀이 '+explanationPage+' · '+q.explain[explanationPage-1]);
      render();
      document.querySelector('#feedback')?.focus({preventScroll:true});
      break;
    }
    case'review-question':reviewingQuestion=true;questionPage=1;render();break;
    case'back-feedback':reviewingQuestion=false;render();break;
    case'resume':save();go(profile().active?.finished?'result':'quiz');break;case'profiles':openModal('profiles');break;case'parents':openModal('parents');break;case'close':closeModal();break;case'select-profile':selectProfile(b.dataset.profile);break;case'listen':listen();break;case'export':exportData();break;case'import':document.querySelector('#import-file').click();break;}});
document.addEventListener('input',e=>{
  if(e.target.id==='unit-tool'){
    const session=profile().active;
    const q=QUESTIONS.find(item=>item.id===session?.ids[session.index]);
    if(!q)return;
    const amount=Number(e.target.value), steps=unitModel(q).steps;
    removed=new Set(Array.from({length:amount},(_,i)=>i));
    e.target.closest('.unit-path').style.setProperty('--done',amount*100/steps+'%');
    e.target.setAttribute('aria-valuetext',fmt(amount*q.total/steps)+' '+q.baseUnit);
    document.querySelector('.workshop output').innerHTML=readout(q,amount);
    return;
  }
  if(e.target.id!=='portion')return;const v=Number(e.target.value);document.querySelector('#portion-label').textContent=`${v}%`;document.querySelector('#concept-picture').innerHTML=bar(v,{grid:lessonCourse==='mix'});document.querySelector('#concept-result').innerHTML=conceptResult(v);e.target.setAttribute('aria-valuetext',`${v}퍼센트`);fitScreen();});
document.addEventListener('change',async e=>{if(e.target.id!=='import-file'||!e.target.files[0])return;const status=document.querySelector('#import-status');try{if(e.target.files[0].size>1000000)throw new Error('파일이 너무 커요. 내보낸 기록 파일을 선택해 주세요.');const imported=sanitize(JSON.parse(await e.target.files[0].text()));mergeData(imported);app.inert=true;status.textContent='기록을 합쳤어요. 기존 별과 기록도 지켰어요.';}catch(error){status.textContent=`가져오지 못했어요. ${error instanceof SyntaxError?'올바른 기록 JSON 파일을 선택해 주세요.':error.message}`;}e.target.value='';});
document.addEventListener('keydown',e=>{if(!modal)return;if(e.key==='Escape'){closeModal();return;}if(e.key==='Tab'){const focusable=[...document.querySelector('#modal').querySelectorAll('button,input:not([hidden]),a[href]')].filter(x=>!x.disabled),first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
// Cross-tab edits merge best results without dropping the active tab's session.
window.addEventListener('storage',e=>{if(e.key==='sparkle-rewards-v1'){syncMotion();return;}if(e.key==='sparkle-learner-v1'){try{const shared=JSON.parse(e.newValue);if(shared&&Object.hasOwn(names,shared.id)){if(modal)closeModal();state.selected=shared.id;go('home');}}catch{}return;}if(e.key!==KEY||!e.newValue)return;try{const incoming=sanitize(JSON.parse(e.newValue));for(const id of ['tae','se']){const p=state.profiles[id],src=incoming.profiles[id];for(const [qid,r]of Object.entries(src.records)){const old=p.records[qid];p.records[qid]={best:Math.max(old?.best||0,r.best),seen:Math.max(old?.seen||0,r.seen)};}p.sessions=Math.max(p.sessions,src.sessions);}const differs=['tae','se'].some(id=>JSON.stringify(state.profiles[id].records)!==JSON.stringify(incoming.profiles[id].records)||state.profiles[id].sessions!==incoming.profiles[id].sessions);if(differs)save();if(!modal)render();}catch{}});
const gardenParams=new URLSearchParams(location.search);
const requestedCourse=gardenParams.get('course'), requestedWho=gardenParams.get('who');
if (Object.hasOwn(names,requestedWho)) {
  state.selected=requestedWho;
  try{localStorage.setItem('sparkle-learner-v1',JSON.stringify({id:requestedWho}));}catch{}
}
if(Object.hasOwn(COURSES,requestedCourse)){lessonCourse=requestedCourse;view='lesson';}
render();
// Progressive WebMCP enhancement; unsupported browsers use the normal interface.
if(document.modelContext?.registerTool){
 const lifecycle=new AbortController();
 const register=tool=>{try{Promise.resolve(document.modelContext.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{});}catch{}};
 register({name:'read_learning_progress',description:'현재 아이의 누적 별과 코스별 완료 기록을 읽습니다.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:()=>({profile:names[state.selected],stars:score(),mastered:Object.values(profile().records).filter(r=>r.best===10).length,view})});
 register({name:'open_learning_concept',description:'선택한 놀이의 개념 화면을 엽니다. 문제에 답하거나 점수를 주지 않습니다.',inputSchema:{type:'object',properties:{course:{type:'string',enum:Object.keys(COURSES)}},required:['course'],additionalProperties:false},annotations:{readOnlyHint:false},execute:input=>{if(!input||!COURSES[input.course]||Object.keys(input).some(k=>k!=='course'))throw new Error('유효한 course가 필요합니다.');lessonCourse=input.course;go('lesson');return{view,course:lessonCourse};}});
 window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});
}
