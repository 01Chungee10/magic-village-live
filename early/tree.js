import {printItem,numeral,problem,paperAnswer,responseFeedback} from './paper.js?v=71';
import {earlyParts,choiceLang} from '../platform/voice-text.js?v=66';
import {plans,journeyPlan,tailored,pickJourney,journeyKey,resume,keepJourney,logEarly} from './adaptive.js?v=65';
import {sessionId,restoreIndex} from '../platform/trace.js?v=60';
import {treeDiagram} from './branches.js?v=60';
import {grades,roles,sizeOf,bankSize,subjects,groups,paths,subjectOf,nodes,keyOf,before,after,recordKey,restore,day,mode,prepare,submit,advance,finish,nextKey,links} from './path.js?v=65';
import {esc,pic,label,nameOf,diagram} from './art.js';
import {beyond} from './beyond.js';
import {learner,selectLearner,read,write} from '../platform/learner.js';
import {readPick} from '../pixel/preferences.js';
import {speakNarration,stopNarration} from '../platform/narration.js?v=66';

const root=document.querySelector('#root'), voice=document.querySelector('#voice');
const params=new URLSearchParams(location.search);
if(['tae','se'].includes(params.get('who')))selectLearner(params.get('who'));
const who=learner(),name=who==='se'?'세희':'태희',store=recordKey(who);
const little=who==='se';
document.body.dataset.track=little?'preschool':'primary';
let showCourses=false;
const state=restore(read(store),who);
if(subjects.some(s=>s.id===params.get('subject')))state.subject=params.get('subject');
if(['0','1','2'].includes(params.get('grade')))state.grade=Number(params.get('grade'));
if(location.search)history.replaceState(null,'',location.pathname+location.hash);
let finishFit=null;
let page='home',key='',slot=0,active=null,hintOpen=false,temporary=false,lastRender=0;
const $=selector=>root.querySelector(selector);
const current=()=>subjects.find(s=>s.id===state.subject);
let syncing=false;
const save=()=>{if(!syncing)temporary=!write(store,state)};
const level=k=>state.progress[k]?.level||0;
const status=k=>state.runs[k]?'이어 풀기':state.progress[k]?.due<=day()?'다시 풀기':['시작','연습 중','새싹','꽃 피움'][level(k)];
const cardIcon=(s,i)=>s.id==='ma'?['star','abacus','strawberry','book','crystal','chest','triangle','letter','balance','clock','flower','sprout'][i]:['bunny','cat','fox','owl','squirrel'][i];
const kid=`<i class="kid" style="background-image:url(../pixel/assets/${who}.webp);background-position:0 ${(readPick(who)??0)*50}%"></i>`;
const animal=(guide,pose='ready')=>`<img class="guide" alt="" src="./icons/${guide}-${pose}.png">`;
const guideOf=p=>p.id==='kr-talk'?'fox':subjectOf(p).guide;
const head=(back='./',text='배움터',right='')=>`<header class="top"><a class="back" href="${back}">‹ ${text}</a><h1>${page==='home'?(little?'세희의 놀이':'태희의 공부'):'학년별 문제'}</h1>${right||`<a href="../village/?who=${who}" aria-label="${name}, 마을로 가기">${kid}마을</a>`}</header>`;
const warning=()=>temporary?'<div class="warning">지금은 이 화면에서만 기록돼요.</div>':'';
const tabs=()=>`<nav aria-label="과목" class="subjects">${subjects.map(s=>`<button data-subject="${s.id}" aria-pressed="${s===current()}">${pic(s.picture,'')}<span>${s.name}</span></button>`).join('')}</nav>`;
function seed(k){
 const n=nodes[k];
 return `<a class="seed" data-key="${k}" data-l="${level(k)}" href="#play/${k}" aria-label="${grades[n.g]} ${n.title}, ${status(k)}">${pic(level(k)>1?level(k)===3?'flower':'sprout':state.runs[k]?'book':'leaf','')}<span>${grades[n.g]}</span><small>${status(k)}</small></a>`;
}
// Preschool launches a short, illustrated activity. The full bank and the
// same graded questions remain available through an explicit choice.
const picturePicks=[
 ['ma-shape','triangle',['모양 찾기','모양 찾기','도형 찾기']],
 ['lf-nature','butterfly',['동물 찾기','식물 관찰','자연 관찰']],
 ['kr-sound','book',['말소리 듣기','글자 바꾸기','받침 찾기']]
];
const topicGrid=(s,g)=>s.paths.map((p,i)=>`<article>
 <a href="#path/${keyOf(p,g)}" class="branch">${pic(cardIcon(s,i),'')}<strong>${p.title}</strong><span>살펴보기 ›</span></a>
 <div class="rail">${p.nodes.map((_,i)=>seed(keyOf(p,i))).join('')}</div>
 </article>`).join('');
function home(){
 const s=current(),g=state.grade,total=s.paths.length*3;
 const agenda=plans(who,s.id).filter(a=>!a.resolved&&nodes[a.key].g<=g);
 const due=agenda.find(a=>a.ready&&!state.runs[a.key]),saved=resume(who,s.id);
 const usual=nextKey(state,s,g);
 const k=!state.runs[usual]&&due&&nodes[due.key].g===g?due.key:usual,n=nodes[k];
 const fit=journeyPlan(who,s,g);
 const pace=saved?'resume':due?'review':fit.support?'support':fit.ceiling>g?'preview':fit.strong?'challenge':'fit';
 const action={
  resume:'맞춤 문제 이어 풀기',review:'다시 풀어 보기',support:'한 걸음씩 세 문제',
  preview:'한 단계 더 도전하기',challenge:'새로운 문제에 도전하기',fit:little?'내게 맞는 세 문제':'맞춤 문제 3개 풀기'
 }[pace];
 const note=saved?`${(saved.blocks||0)*3+saved.past.length+1}번부터 이어서 풉니다.`:
  due?`${nodes[due.key].title} · 다른 문제로 다시 만나요.`:
  pace==='support'?'쉬운 예로 연습하고 혼자 풀어 봐요.':
  pace==='preview'?grades[fit.ceiling]+' 문제도 조금씩 만나 봐요.':
  pace==='challenge'?'배운 방법을 다른 문제에 써 봐요.':
  agenda.length?'내일 다른 문제로 한 번 더 만나요.':'한 문제씩 풀면서 난이도를 맞춰요.';
 const clear=s.paths.flatMap(p=>p.nodes.map((v,g)=>keyOf(p,g))).filter(k=>level(k)>1).length;
 const recommend=state.runs[k]?'이어서 풀기':due?.key===k?'다시 풀기':state.progress[k]?.due<=day()?'복습하기':'문제 풀기';
 const last=state.last&&state.runs[state.last]&&state.last!==k?nodes[state.last]:null;
 const lastLink=last?`<a class="resume" href="#play/${state.last}">${last.title} <b>이어 풀기 ›</b></a>`:'';
 const prefs=`<div class="prefs"><b>추천 단계</b><div role="group" aria-label="추천 단계">${grades.map((text,i)=>`<button data-grade="${i}" aria-pressed="${i===g}">${text}</button>`).join('')}</div>
 <a href="#map">학습 순서 ›</a></div>`;
 const overview=`<div class="subtitle"><h2>${s.name} 주제 <span>${clear} / ${total}</span></h2><a href="#bank">문제 모음 ›</a></div>`;
 const hero=`<section class="hero" data-scene="${s.id}"><div><b>${name}의 ${s.name} · ${grades[g]}</b>
 <h2>${n.title}</h2>${little?
   `<button class="gold" data-hear="${k}">${pic('listen','')}${state.runs[k]?'이어 풀기':'듣고 풀기'}</button>`:
   `<a class="gold" href="#play/${k}">${recommend} <i>›</i></a>`}</div>
 <div class="friends">${animal(guideOf(n.p))}${kid}</div></section>`;
 const adaptive=`<a class="adapt-link" data-pace="${pace}" href="#fit/${s.id}${saved?.continuous?'/set':''}">${pic('crystal','')}<div><strong>${saved?.continuous?'3문제로 마무리하기':action}</strong>${!little||saved||due||pace==='preview'?`<small>${note}</small>`:''}</div><b>›</b></a>`;
 const series=`<a class="more-paper" data-continue href="#fit/${s.id}/keep"><span>${saved?.continuous?'연속 학습 이어 풀기':'맞춤 문제 계속 풀기'}<small>${little?'한 문제씩, 쉬고 싶을 때까지':'한 문제씩 채점하고 다음 문제를 추천해요.'}</small></span><b>›</b></a>`;
 const start=`${head('../learning.html?who='+who,'배움터')}<main class="wrap study-home">${warning()}`;
 if(little){
  const choices=picturePicks.map(([id,icon,titles])=>{
   const key=id+'-'+g,title=titles[g];
   return `<button data-hear="${key}" aria-label="${title} · 듣고 풀기">${pic(icon,'')}<span>${title}</span></button>`;
  }).join('');
  return `${start}${hero}${lastLink}
  <nav class="picture-choices" aria-label="그림을 눌러 시작하기">${choices}</nav>
  ${adaptive}${series}
  ${prefs}
  <details class="branches more-choices" ${showCourses?'open':''}>
   <summary>${pic('book','')}다른 과목과 단계</summary>
   ${tabs()}${overview}
   <div class="course-list">${topicGrid(s,g)}</div>
  </details>
  <div class="endlinks"><a href="../pixel/?who=${who}#shop">${pic('star','')}옷장</a><a href="#bank">문제 모음</a></div></main>`;
 }
 const reviews=s.paths.map(p=>keyOf(p,g)).filter(id=>state.progress[id]?.due<=day()&&!state.runs[id]);
 const revisit=due?.key||reviews.sort((a,b)=>state.progress[a].due-state.progress[b].due)[0];
 const review=revisit?`<a class="review-link" href="#play/${revisit}">${pic('clock','')}<div><strong>오늘 복습하기</strong><small>${nodes[revisit].title}</small></div><b>›</b></a>`:'';
 const count=s.paths.filter(p=>level(keyOf(p,g))>=2).length;
 return `${start}${tabs()}${hero}${lastLink}
 <nav class="learning-plan" aria-label="오늘 할 일">${adaptive}${series}${review}
  <a class="growth-link" href="#map">${pic('sprout','')}<div><strong>${grades[g]} ${s.name} 기록</strong><small>혼자 해결한 주제 ${count} / ${s.paths.length}개</small></div><b>›</b></a>
 </nav>
 ${prefs}${overview}
 <div class="branches">${topicGrid(s,g)}</div>
 <div class="endlinks"><a href="../pixel/?who=${who}#shop">${pic('star','')}옷장</a><a href="#map">학습 순서와 기록</a><a href="#bank">문제 모음</a></div></main>`;
}
const futureNames=['초3~4','초5~6','중학교','고등학교'];
function ladder(p){
 return `<div class="ladder">${p.nodes.map((v,i)=>`<a href="#path/${keyOf(p,i)}"><b>${grades[i]}</b><span>${v.title}</span><small>${status(keyOf(p,i))} ›</small></a>`).join('')}${p.future.map((v,i)=>`<div><b>${futureNames[i]}</b><span>${v}</span></div>`).join('')}</div>`;
}
function badges(arr){
 return arr.map(k=>`<a class="badge" href="#path/${k}">${grades[nodes[k].g]} · ${nodes[k].p.title} ›</a>`).join('');
}
function map(){
 const s=current();
 const due=Object.keys(state.progress).filter(k=>state.progress[k].due<=day());
 const learned=Object.keys(state.progress).filter(k=>level(k)>1);
 return `${head('#home','나무로', '<button data-print>인쇄</button>')}<main class="wrap records">
 <div class="section-title"><div><h2>유치부터 고교까지</h2><p>${paths.length}개 주제 · ${Object.keys(nodes).length}개 단계 · ${bankSize}문제</p></div><a href="#bank">문제 모음 ›</a></div>
 <p class="print-intro">마법마을 배움 나무 · 보라색으로 표시된 유치, 초1, 초2 학습 주제를 누르면 문제로 연결됩니다. 초3 이후는 개념이 이어지는 예시입니다. 학년은 시작점을 찾는 안내이며, 영어와 한자는 선택 놀이입니다.</p>
 <a class="history-link" href="../review/?from=early&amp;who=${who}">보호자 · 모든 풀이와 난이도 기록 ›</a>
 <div class="notes">${warning()}<b>${name}의 배움 기록</b>
 <p>새싹과 꽃 ${learned.length}개 · 혼자 다시 풀어 피운 꽃 ${learned.filter(k=>level(k)===3).length}개</p>
 ${due.length?`<h3>다시 만날 때가 됐어요</h3>${badges(due)}`:''}
 <p>핵심과 적용을 첫 시도에 혼자 풀면 새싹이 납니다. 다음 날 다른 문제로 확인해 꽃을 피우고, 이후 3일, 7일 간격으로 다시 만납니다. 도움이 필요하면 디딤돌로 돌아갑니다.</p>
 <p>유치·초1·초2는 풀 수 있는 추천 단계입니다. 초3 이후는 연계 예시로, 고교 선택과목은 관심에 따라 갈라집니다. 초1~2의 학년 배치는 학년군 안에서 정한 활동 순서입니다. 영어와 한자는 선택 놀이입니다.</p>
 <p>모든 제출과 힌트를 이 브라우저에 아이별로 기록합니다. 맞춤 모험에서 처음에 틀리거나 도움을 받았다면 다음 날 다른 문제로 다시 확인합니다. 새싹은 가지별로 완주하면 얻습니다.</p>
 <p><b>옷장에서 쓰는 별</b> · 힌트를 보거나 다시 풀어 맞히면 별 4개를 받습니다. 혼자 맞히면 기본 문제는 6개, 적용·복습·도전 문제는 10개를 받습니다. 별 4개를 받은 기본 문제를 나중에 혼자 맞히면 2개를 더 받습니다. 문제 모음의 연습에는 별이 없습니다.</p></div>
 ${tabs()}${treeDiagram(s,state.grade,status,level)}
 ${subjects.map(subject=>`<section class="mapblock ${s===subject?'chosen':''}"><h2>${subject.name} · ${subject.paths.length}가지 <small class="print-info">마법마을 &nbsp; / &nbsp; ${sizeOf(subject)}문제</small></h2>
 <div class="mapgrid">${subject.paths.map((p,index)=>`${index===6?'<h2 class="print-part">수학 · 도형과 측정, 규칙, 자료</h2>':''}<article class="sheet"><h3>${p.title} <small>${groups[p.id]||subject.name}</small></h3>${ladder(p)}</article>`).join('')}</div></section>`).join('')}
 <section class="sources"><h3>구성 기준</h3><p>공식 교육과정을 참고해 만든 마법마을 자체 문제입니다. 아래 자료가 제시하는 내용의 연관성을 바탕으로 연결했으며, 모든 성취기준을 평가하는 검사는 아닙니다.</p>
 <a href="https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=294&amp;boardSeq=78061&amp;lev=0&amp;m=020402&amp;opType=N&amp;s=moe&amp;statusYN=W">교육부 · 2019 개정 누리과정</a>
 <a href="https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=141&amp;boardSeq=93458&amp;lev=0&amp;m=040401&amp;opType=N&amp;page=12&amp;s=moe&amp;searchType=null&amp;statusYN=W">교육부 · 2022 개정 초·중등학교 교육과정</a>
 <a href="https://www.goe.go.kr/resource/old/BBSMSTR_000000030136/BBS_202411110127574203.pdf#page=63">경기도교육청 · 수학 내용 체계와 성취기준</a>
 <a href="https://www.goe.go.kr/resource/old/BBSMSTR_000000030136/BBS_202312050603474391.pdf#page=40">경기도교육청 · 고등학교 과목 선택 안내</a></section></main>`;
}
function bank(){
 const s=current();
 return `${head('#home','나무로','<a href="#map">계통도</a>')}<main class="wrap">
 <div class="section-title"><div><h2>문제 모음</h2><p>연습도 기록해요. 난이도 추정과 새싹에는 반영하지 않아요.</p></div></div>${tabs()}
 <div class="prefs"><b>단계</b><div>${grades.map((v,i)=>`<button data-grade="${i}" aria-pressed="${i===state.grade}">${v}</button>`).join('')}</div><span>${s.paths.length*roles.length}문제</span></div>
 <div class="bankgrid">${s.paths.map(p=>questionList(keyOf(p,state.grade))).join('')}</div>
 </main>`;
}
function questionList(k){
 const n=nodes[k];
 return `<section class="list"><a class="list-title" href="#path/${k}">${grades[n.g]} · ${n.title} <b>›</b></a>${n.items.map((q,i)=>`<a href="#try/${k}/${i}"><small>${roles[i]}</small><span>${esc(printItem(k,i,q).q)}</span><b>›</b></a>`).join('')}</section>`;
}
function realLife(k){
 const {p,g}=nodes[k];
 return `<aside class="life">${animal(guideOf(p),'think')}<div><b>화면 밖에서 해 보기</b><p>${esc(beyond[p.id][g])}</p></div></aside>`;
}
function path(){
 const n=nodes[key],p=n.p,g=n.g,pr=state.progress[key],base=before(p,g),next=after(p,g);
 return `${head('#home','나무로','<a href="#map">계통도</a>')}<main class="wrap path">${warning()}
 <section class="section-title"><div><small>${grades[g]} · ${p.title}</small><h2>${n.title}</h2></div>
 <a class="gold" href="#play/${key}">${state.runs[key]?'이어 풀기':'풀어 보기'} ›</a></section>
 ${pr?`<section class="notes"><b>${status(key)} · ${pr.rounds}회</b><p>지난번에 혼자 푼 문제 ${pr.independent} / ${pr.total}개 · ${pr.due<=day()?'오늘 다시 만나기':(pr.due-day())+'일 뒤 복습'}</p>${pr.trouble.length?'도움을 받은 곳 · '+pr.trouble.map(i=>roles[i]).join(', '):''}</section>`:''}
 <div class="pathgrid"><div><h3>함께 볼 주제</h3>${base.length?`<h4>먼저 익히면 좋아요</h4>${badges(base)}`:''}
 <div class="here">${pic('sprout','')}${n.title}</div>
 ${next.length?`<h4>다음에 도전할 수 있어요</h4>${badges(next)}`:''}
 <h3>한 문제씩 연습</h3>${questionList(key)}</div>
 <div><h3>어디까지 이어질까요?</h3>${ladder(p)}${realLife(key)}</div></div></main>`;
}

function itemOf(){return nodes[key].items[active.queue[active.i]]}
const needOf=q=>q.order?.length||q.pick||1;
const ready=(q,r)=>mode(q)==='number'?r.digits.length>0:r.selected.length===needOf(q);
const answer=q=>q.answer!==undefined?String(q.answer):q.order?q.order.map(nameOf).join(' → '):q.choices.slice(0,q.pick||1).map(nameOf).join(' · ');
function selectedReply(q,r){
 return mode(q)==='number'?r.digits:r.selected.map(i=>nameOf((q.order||q.choices)[i])).join(q.order?' → ':' · ');
}
function keys(r){
 return `<div class="number"><output aria-label="내 답" aria-live="polite">${r.digits||'□'}</output><div class="keys">${[1,2,3,4,5,6,7,8,9,0].map(v=>`<button data-digit="${v}">${v}</button>`).join('')}<button data-erase aria-label="한 자리 지우기">⌫</button></div></div>`
}
function controls(q,r){
 const t=mode(q);
 if(t==='number')return keys(r);
 const opts=q.order||q.choices,compact=opts.every(v=>v.length<=8||v.startsWith('@'));
 return `<div class="options count${opts.length} ${compact?'short':''} ${opts.every(v=>v.startsWith('@'))?'images':''}">${r.options.map((i,position)=>{
   const j=r.selected.indexOf(i),value=opts[i];
   return `<button data-pick="${i}" aria-pressed="${j>=0}"><i class="option-no">${numeral(position)}</i><b>${j>=0?t==='order'?j+1:'✓':''}</b><span>${label(value)}</span></button>`;
 }).join('')}</div>`
}
function question(){
 const r=active,n=nodes[key],s=subjectOf(n.p),q=printItem(key,r.queue[r.i],itemOf()),t=mode(q),f=r.feedback;
 const pos=r.roaming?r.past.length:r.i,total=r.roaming?3:r.queue.length;
 const final=pos+1===total,flow=page==='fit'&&r.continuous;
 const number=flow?(r.blocks||0)*3+pos+1:pos+1;
 const count=page==='try'?'연습':flow?number+'번':(pos+1)+' / '+total;
 const exit=page==='try'?'#bank':'#home';
 const selected=r.selected.length;
 const progress=t==='multi'?'두 개 선택　'+selected+' / '+needOf(q):t==='order'?
  (selected?'선택한 순서　'+r.selected.map(i=>numeral(r.options.indexOf(i))).join(' → '):'순서대로 선택하세요.'):'';
 const instruction=hintOpen?'<em>힌트</em> '+label(q.hint):r.tries?'답을 바꾸어 다시 풀어 보세요.':progress;
 const status=hintOpen?' help':!instruction?' empty':'';
 const submit=r.tries?'다시 채점':'채점하기';
 const labelNext=page==='try'?'목록으로':final&&!flow?'결과 보기':'다음 문제';
 const right=f?responseFeedback(q,r,paperAnswer(q,r),selectedReply(q,r)):
  `<div class="task">${controls(q,r)}<div class="instruction${status}" aria-live="polite">${instruction}</div></div>`;
 return `<main class="quiz paper type-${t} ${f?'answered':''} ${hintOpen?'hinted':''}" id="quiz" data-sub="${s.id}" data-mode="${flow?'continuous':page}">
 <div class="qtop"><a href="${exit}" aria-label="${page==='try'?'문제 모음':'저장하고 학습 목록으로'}">‹ ${page==='try'?'목록':'쉬기'}</a><span>${grades[n.g]} · ${n.p.title}</span><b>${count}</b></div>
 <div class="track" aria-hidden="true">${Array.from({length:total},(_,i)=>`<i class="${i<pos||i===pos&&f?'complete':i===pos?'at':''}"></i>`).join('')}</div>
 <div class="desk">${problem(q,r,s.id,number,r.i===0&&r.reason==='revisit',temporary)}${right}</div>
 <div class="qbar"><button data-listen>${pic('listen','')}듣기</button>
 ${!f?`<button data-hint aria-pressed="${hintOpen}">${hintOpen?'힌트 닫기':'힌트'}</button><button data-send class="gold" ${ready(q,r)?'':'disabled'}>${submit}</button>`:
 `${page==='try'?'<button data-repeat>한 번 더</button>':flow&&final?'<button data-stop>결과 보기</button>':''}<button data-next class="gold">${labelNext} ›</button>`}</div></main>`;
}

const shopLink=`<a class="shop-link" href="../pixel/?who=${who}#shop">${pic('star','')}옷장</a>`;
function done(){
 const n=nodes[key],pr=state.progress[key],next=links(key,state);
 if(!pr)return home();
 return `${head('#home','나무로','<a href="#map">계통도</a>')}<main class="wrap finish">${warning()}
 <section class="celebrate">${animal(guideOf(n.p),'glad')}<div><small>${grades[n.g]} · ${n.title}</small><h2>${['','기초 연습을 마쳤어요.','단원 학습을 마쳤어요.','복습을 마쳤어요.'][pr.level]}</h2>
 <p>${pr.total}문제 중 ${pr.independent}문제를 혼자 맞혔어요.</p></div>${pic(pr.level===3?'flower':'sprout','')}</section>
 ${realLife(key)}
 <div class="notes">${pr.level===1?'아래 단원에서 기초부터 연습해 보세요.':'같은 방법으로 다른 문제도 풀어 보세요.'} ${pr.due-day()<=0?'오늘 복습할 수 있어요.':(pr.due-day())+'일 뒤에 복습해 보세요.'}</div>
 <a class="more-paper" href="#fit/${state.subject}/keep">맞춤 문제 계속 풀기 <b>›</b></a>
 <h3>${pr.level===1?'기초 연습':'다음 단원'}</h3>
 <div class="next">${next.map(k=>`<a href="#play/${k}"><small>${grades[nodes[k].g]} · ${nodes[k].p.title}</small><b>${nodes[k].title} ›</b></a>`).join('')}</div>
 <div class="endlinks"><a href="#home">나무로</a><a href="#play/${key}">한 번 더</a><a href="../village/?who=${who}">마을로</a>${shopLink}</div></main>`;
}
let speaking=false,call=0;
function hush(){call++;stopNarration();speaking=false;voice.textContent='';voice.classList.remove('bad')}
function say(){
 if(speaking){hush();$('[data-listen]').innerHTML=pic('listen','')+'듣기';return}
 const q=itemOf(),r=active;
 const {parts,add}=earlyParts(q,nodes[key].p.id.startsWith('en-'));
 if(r.feedback){
  parts.length=0;
  add(r.feedback.ok?'맞았어!':'같이 살펴보자.');add(q.why);
 }else{
  if(hintOpen)add(q.hint);
  else if(r.options.length){
   const values=q.order||q.choices;
   if(!values.some(v=>v.startsWith('@')||/[㐀-鿿]/u.test(v)))
    r.options.forEach((id,i)=>{add((i+1)+'번');add(values[id],choiceLang(values[id]))});
  }
 }
 const token=++call;
 speaking=true;$('[data-listen]').textContent='멈춤';
 speakNarration(parts,{slow:little,onStatus:t=>{
   if(token!==call)return;
   if(t.includes('없어요')){voice.textContent=t;voice.classList.add('bad');setTimeout(()=>{if(token===call)voice.classList.remove('bad')},3000)}
 }}).finally(()=>{
   if(token!==call)return;
   speaking=false;
   if($('[data-listen]'))$('[data-listen]').innerHTML=pic('listen','')+'듣기';
 });
}
const playing=()=>page==='play'||page==='try'||page==='fit';
function persist(){
 if(page==='play')save();
 if(page==='fit'&&!syncing)temporary=!keepJourney(who,state.subject,active);
}
function fitEnd(){
 const {misses,solved,count}=finishFit;
 const solo=solved.filter(x=>x.solo).length;
 const next=journeyPlan(who,current(),state.grade);
 const tip=misses.length?'다음 날 같은 주제의 다른 문제로 복습할 수 있습니다.':
  next.ceiling>next.base?grades[next.ceiling]+' 문제도 함께 풀 수 있습니다.':'다음 문제는 지금까지의 풀이 결과에 따라 달라집니다.';
 const stamps=solved.map((x,i)=>{
  const mark=x.solo?'flower':x.ok?'sprout':'book';
  return `<li>${pic(mark,'')}<strong>${nodes[x.key].p.title}</strong><span>${x.solo?'혼자 정답':x.ok?'도움 후 정답':'복습 필요'}</span></li>`;
 }).join('');
 const review=[...new Set(misses)];
 return `${head('#home','학습 목록')}<main class="wrap finish paper-end">
 <section class="celebrate">${animal(guideOf(nodes[key].p),'glad')}<div><small>${current().name} · 총 ${count}문제</small><h2>${count>3?'최근 ':''}3문제 중 ${solo}문제를 혼자 맞혔어요.</h2>
 <p>${tip}</p></div></section>
 <ol class="stamps" aria-label="최근 세 문제">${stamps}</ol>
 <a class="more-paper" href="#fit/${state.subject}/keep">맞춤 문제 계속 풀기 <b>›</b></a>
 ${review.length?`<h3>다시 볼 주제</h3><div class="next">${review.map(k=>`<a href="#play/${k}"><small>${grades[nodes[k].g]} · ${nodes[k].p.title}</small><b>${nodes[k].title} ›</b></a>`).join('')}</div>`:''}
 <div class="endlinks"><a href="#home">학습 목록</a><a href="#fit/${state.subject}">3문제 풀기</a>${shopLink}</div></main>`;
}

function fit(){
 const wrap=$('.quiz');
 if(!wrap)return;
 wrap.dataset.size='0';
 const bounds=()=>$('.desk').getBoundingClientRect().bottom>$('.qbar').getBoundingClientRect().top-3||$('.desk').getBoundingClientRect().top<$('.track').getBoundingClientRect().bottom+3||[wrap,...wrap.querySelectorAll('.desk,.story,.task,.options,.qbar,.options button,.prompt,.number,.instruction,.evidence')].some(el=>el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2);
 for(let i=1;i<=3&&bounds();i++)wrap.dataset.size=String(i);
}
function paintQuiz(focus=false){
 const f=document.activeElement;
 const focusAttrs=['data-pick','data-digit','data-erase','data-hint'];
 const attr=focusAttrs.find(a=>f?.hasAttribute(a));
 hush();
 active.session??=sessionId();active.shownAt??=Date.now();persist();
 root.innerHTML=question();fit();
 if(focus)$('#ask').focus({preventScroll:true});
 else if(attr&&document.body.matches(':focus-within')===false)root.querySelector('['+attr+'="'+f.getAttribute(attr)+'"]')?.focus({preventScroll:true});
}
function go(path,replace=false){
 const hash='#'+path;
 if(location.hash!==hash)history[replace?'replaceState':'pushState'](null,'',hash);
 render();
}
function render(){
 const [view,k,i]=location.hash.slice(1).split('/');
 page=['map','bank','path','play','try','done','fit','fitEnd'].includes(view)?view:'home';
 key=Object.hasOwn(nodes,k)?k:'';
 if(page==='fit'){
   if(subjects.some(s=>s.id===k))state.subject=k;
   active=resume(who,state.subject)||pickJourney(who,current(),state.grade,state);
   if(active){key=active.key;active.continuous=i==='keep'||i!=='set'&&active.continuous===true}else page='home';
 }else active=null;
 if(page==='fitEnd'&&!finishFit)page='home';
 if(!['home','bank','map'].includes(page)&&!key)page='home';
 if(page==='try'&&!/^[0-5]$/.test(i))page='home';
 slot=Number(i);hintOpen=false;
 hush();window.scrollTo(0,0);
 document.body.classList.toggle('playing',playing());
 if(key&&!['home','fit','fitEnd'].includes(page)){
   const n=nodes[key];state.grade=n.g;state.subject=subjectOf(n.p).id;
 }
 if(playing()){
  if(page==='fit')hintOpen=active.hint&&!active.feedback;
  else if(page==='try')active=prepare({queue:[slot],i:0,practice:true,results:[]},nodes[key].items[slot]);
  else{
   active=state.runs[key]??=tailored(who,key,state.progress[key]);state.last=key;
   hintOpen=active.hint&&!active.feedback;
  }
  paintQuiz(true);
 }else{
  if(page==='home'&&!state.last)save();
  root.innerHTML=({home,map,path,bank,done,fitEnd})[page]();
 }
 document.title=playing()?nodes[key].title+' · 배움 나무':(page==='map'?'유치부터 고교까지 · ':'')+'배움 나무 · 마법마을';
}
function input(a){
 const r=active,q=printItem(key,r.queue[r.i],itemOf());
 if(a.listen!=null){say();return}
 if(r.feedback){
   if(a.next!=null||a.stop!=null){
     if(page==='try'){go('bank',true);return}
     if(r.roaming){
       if(r.past.length===2&&(!r.continuous||a.stop!=null)){
         const solved=[...r.past,{key,slot:r.queue[0],...r.feedback}];
         finishFit={solved,count:((r.blocks||0)+1)*3,misses:solved.filter(a=>!a.solo).map(a=>a.key)};
         keepJourney(who,state.subject,null);go('fitEnd/'+key,true);return;
       }
       active=pickJourney(who,current(),state.grade,state,r);
       if(!active){go('home',true);return}
       key=active.key;hintOpen=false;paintQuiz(true);return;
     }
     if(advance(r,nodes[key])){
       state.progress[key]=finish(r,state.progress[key]);delete state.runs[key];state.last='';
       state.completed=key;
       save();go('done/'+key,true);return;
     }
     r.shownAt=Date.now();hintOpen=false;paintQuiz(true);return;
   }else if(a.repeat!=null)render();
   return;
 }
 if(a.dot!=null){
   const i=Number(a.dot);r.marked=r.marked.includes(i)?r.marked.filter(v=>v!==i):r.marked.concat(i);
   $('[data-dot="'+i+'"]').setAttribute('aria-pressed',r.marked.includes(i));persist();return;
 }
 if(a.pick!=null){
   const i=Number(a.pick),sel=r.selected;
   if(sel.includes(i))r.selected=sel.filter(v=>v!==i);
   else if(needOf(q)===1)r.selected=[i];
   else if(sel.length<needOf(q))r.selected.push(i);
   else{$('.instruction').textContent='선택한 보기를 다시 누르면 취소됩니다.';return}
 }else if(a.digit!=null){
   if(r.digits.length>=5)return;
   r.digits=(r.digits==='0'?'':r.digits)+a.digit;
 }else if(a.erase!=null)r.digits=r.digits.slice(0,-1);
 else if(a.hint!=null){
   hintOpen=!hintOpen;r.hint=true;
   if(hintOpen)logEarly(who,key,r,q,'hint',answer(q),'');
 }
 else if(a.send!=null&&ready(q,r)){
   const {earned}=logEarly(who,key,r,q,r.tries?'retry':'answer',answer(q),selectedReply(q,r));
   const result=submit(r,q);
   if(earned>0&&r.feedback?.ok)r.feedback.earned=earned;
   if(result==='retry')logEarly(who,key,r,q,'hint',answer(q),'','auto');
   hintOpen=result==='retry';paintQuiz(true);return;
 }else return;
 paintQuiz();
}
root.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b||b.disabled)return;
 const a=b.dataset;
 if(playing()){input(a);return}
 if(a.hear&&little&&Object.hasOwn(nodes,a.hear)){
  // Stay within the initiating tap so Safari can unlock the speech player.
  go('play/'+a.hear);say();return;
 }
 if(a.print!=null){window.print();return}
 if(little&&page==='home')showCourses=!!$('.more-choices[open]');
 if(a.subject)state.subject=a.subject;
 else if(a.grade!=null)state.grade=Number(a.grade);
 else return;
 save();const y=scrollY;
 render();window.scrollTo(0,y);
 const target=a.subject?'[data-subject="'+a.subject+'"]':'[data-grade="'+a.grade+'"]';
 root.querySelector(target)?.focus({preventScroll:true});
});
root.addEventListener('toggle',ev=>{
 if(ev.target.matches('.more-choices'))showCourses=ev.target.open;
},true);
addEventListener('keydown',ev=>{
 if(ev.altKey||ev.ctrlKey||ev.metaKey||!playing())return;
 if(ev.key==='Escape'){go(page==='try'?'bank':'home');return}
 if(active.feedback||mode(itemOf())!=='number')return;
 if(ev.key==='Backspace'){ev.preventDefault();input({erase:''})}
 if(/^[0-9]$/.test(ev.key))input({digit:ev.key});
 if(ev.key==='Enter'&&!ev.target.closest('button,a'))input({send:''});
});
addEventListener('hashchange',render);
addEventListener('pagehide',hush);
addEventListener('resize',()=>{cancelAnimationFrame(lastRender);lastRender=requestAnimationFrame(fit)});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
addEventListener('storage',event=>{
 if(event.key==='sparkle-learner-v1'&&learner()!==who){location.replace('./');return}
 if(event.key===journeyKey(who,state.subject)&&page==='fit'){
   syncing=true;
   try{if(event.newValue==='null')go('home',true);else render()}finally{syncing=false}
 }
 if(event.key===store&&event.newValue!==JSON.stringify(state)){
  syncing=true;
  try{
   Object.assign(state,restore(read(store),who));
   if(page==='play'&&!state.runs[key])go('home',true);
   else if(page!=='try')render();
  }finally{syncing=false}
 }
});
// Give exported PDF lessons distinct URLs, so readers can follow the links outside this page.
addEventListener('beforeprint',()=>{
 if(page!=='map')return;
 for(const a of root.querySelectorAll('.sheet .ladder a'))a.href='./?lesson=tree'+a.hash;
});
addEventListener('afterprint',()=>{
 for(const a of root.querySelectorAll('.sheet .ladder a'))a.href=a.hash;
});
// If an older installation has only the immutable log, recover first attempts
// before choosing or grading the first item.
await restoreIndex(who);
if(learner()===who){render();document.fonts.ready.then(fit)}
root.addEventListener('load',e=>{
 if(playing()&&e.target.classList.contains('guide')){cancelAnimationFrame(lastRender);lastRender=requestAnimationFrame(fit)}
},true);
