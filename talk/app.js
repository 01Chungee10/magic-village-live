import {LEARNERS,learner,selectLearner,read,write} from '../platform/learner.js';
import {scenes,rounds,plan} from '../supabase/functions/talk-turn/lessons.mjs';
import {interpret,practiceKey,readBook} from './practice.js';
import {connected,followup} from './next.js';
import {clips} from './audio/index.js';
import {createSpeech} from './speech.js';

const $=id=>document.getElementById(id);
const request=new URLSearchParams(location.search).get('who');
if(Object.hasOwn(LEARNERS,request))selectLearner(request);
const who=learner(),key=practiceKey(who),panel=$('panel');
$('profile').textContent=LEARNERS[who].name;
$('back').href='../village/?who='+who;
$('method').textContent=connected()?
 '가족 연결 기기에서는 마법마을 서버가 연결을 확인해요. OpenAI에는 정해진 영어 예문과 질문 후보만 보내요. 연결이 끊기면 준비된 질문을 사용해요.':
 'OpenAI가 미리 고른 후속 질문을 사용해요. 마이크로 말하면 기기 내 영어 인식을 먼저 시도해요. 녹음 후 받아쓰기를 선택하면 처음에 약 37MB를 내려받아요.';
let level=who==='se'?'short':'full',scene,lesson,path,branch,question,session,busy=false;
let speechState='idle',offline,autoDictate=false,transcribing=false,source,answerMode;
const message=text=>{($('feedback')||$('status')).textContent=text};
const audio=new Audio();
audio.preload='auto';
let sequence=0;
function silence(){
 sequence++;
 audio.onended=audio.onerror=null;
 audio.pause();
}
function say(lines,slow=false){
 silence();
 speech.cancel();
 const turn=sequence;
 const queue=lines.filter(Boolean);
 const failed=()=>{if(turn===sequence)message('소리를 들으려면 듣기 버튼을 한 번 더 눌러 봐.')};
 const next=()=>{
  if(turn!==sequence||!queue.length)return;
  audio.src='./audio/'+clips[queue.shift()]+'.mp3';
  audio.playbackRate=slow?0.78:1;
  audio.onended=next;audio.onerror=failed;
  audio.play().catch(failed);
 };
 next();
}
const micIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8"/></svg>';
const sound='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/></svg>';
const speech=createSpeech({
 onState(state){
  const was=speechState;
  speechState=state;
  updateMic();
  if(state==='idle'&&was==='processing'&&speech.hasClip()){
   if(autoDictate)dictate();
   else message('내 목소리를 들어 보거나 받아쓰기로 글을 확인해 봐.');
  }
 },
 onText:showText,onError:message
});
function showText(text){
 if(!$('words')||busy)return;
 $('words').value=text.slice(0,100);
 message('들은 대로 적었어. 맞으면 보내기를 눌러 봐.');
}
function updateMic(){
 if(!$('mic'))return;
 const active=speechState!=='idle',playing=speechState==='playing';
 $('mic').disabled=transcribing||speechState==='processing';
 $('mic').dataset.active=String(active&&!playing);
 const labels={starting:'준비 중 · 취소',recording:'녹음 끝내기',listening:'말하기 끝내기',processing:'확인 중'};
 $('mic').innerHTML=micIcon+(labels[speechState]||'말하기');
 $('local').hidden=!speech.hasClip();
 $('mine').textContent=playing?'멈추기':'내 목소리 듣기';
 $('dictate').disabled=transcribing;
 $('dictate').textContent=transcribing?'받아쓰는 중…':autoDictate?'다시 받아쓰기':'받아쓰기 · 처음 37MB';
}
async function dictate(){
 const blob=speech.getClip();
 if(!blob||transcribing||busy)return;
 silence();speech.cancel();transcribing=true;updateMic();
 message(autoDictate?'영어로 받아쓰고 있어.':'이 기기에서 쓸 영어 인식 도구를 준비하고 있어.');
 try{
  offline??=await import('./offline.js');
  if(blob!==speech.getClip())return;
  await offline.prepare();
  if(blob!==speech.getClip())return;
  autoDictate=true;
  const result=await offline.transcribe(blob);
  if(blob!==speech.getClip())return;
  if(result?.trim()&&/[a-z]/i.test(result))showText(result.trim());
  else message('잘 들리지 않았어. 다시 말하거나 보기를 골라 봐.');
 }catch{
  if(blob===speech.getClip()){
   autoDictate=false;
   message('받아쓰기를 쓸 수 없어. 글로 쓰거나 아래 보기를 골라 봐.');
  }
 }finally{
  transcribing=false;updateMic();
 }
}
function resetMedia(){silence();speech.clear();message('')}
function focusStart(){
 window.scrollTo(0,0);
 panel.querySelector('h2')?.focus({preventScroll:true});
}
function menu(){
 session?.abort();session=null;busy=false;
 resetMedia();scene=null;
 const counts=readBook(read(key));
 panel.innerHTML=`
 <div class="welcome">
  <p class="kicker" lang="en">Shell Bay · English Club</p>
  <h2 tabindex="-1">누구랑 이야기할까?</h2>
  <p>친구의 말을 듣고 영어로 대답해 봐.</p>
 </div>
 <div class="level" role="group" aria-label="대화 길이">
  <button data-level="short" aria-pressed="${level==='short'}">짧게 말하기 <small>3번</small></button>
  <button data-level="full" aria-pressed="${level==='full'}">문장으로 말하기 <small>4번</small></button>
 </div>
 <div class="places">${Object.entries(scenes).map(([id,s])=>`
  <button class="card ${s.color}" data-scene="${id}">
   <img src="../pixel/assets/shore/${s.image}.webp" alt="">
   <span><small>${s.host}${counts[id]?' · '+counts[id]+'번 완료':''}</small>
   <strong>${s.title}</strong><span lang="en">${s.steps[0].answers[0][level]}</span></span>
   <b aria-hidden="true">›</b>
  </button>`).join('')}</div>`;
 for(const b of panel.querySelectorAll('[data-level]'))b.onclick=()=>{
  level=b.dataset.level;menu();panel.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 };
 for(const b of panel.querySelectorAll('[data-scene]'))b.onclick=()=>{
  scene=b.dataset.scene;session=new AbortController();
  path=[];branch=0;lesson=plan(scene,level,path);source='prepared';
  present();
 };
}
function heading(done){
 const s=scenes[scene];
 return `<div class="bar"><button id="menu">‹ 상황 선택</button>
 <h2 tabindex="-1">${s.title}</h2>
 <strong>${done?'완료':(path.length+1)+' / '+rounds(level)}</strong></div>`;
}
function guide(text,ko){
 const s=scenes[scene];
 return `<div class="guide ${s.color}">
 <div class="friend"><img src="../pixel/assets/shore/${s.image}.webp" alt=""><b>${s.host}</b></div>
 <div class="bubble">
 <p lang="en">${lesson.last?`<span>${lesson.last}</span> `:''}${text}</p>
 <p id="meaning" hidden>${ko}</p>
 <div class="controls"><button id="hear">${sound} 듣기</button><button id="slow">천천히</button><button id="translate" aria-expanded="false">뜻 보기</button></div>
 </div></div>`;
}
function connectGuide(text){
 $('menu').onclick=()=>{menu();focusStart()};
 const play=slow=>say([lesson.last,text],slow);
 $('hear').onclick=()=>play(false);
 $('slow').onclick=()=>play(true);
 $('translate').onclick=()=>{
  $('meaning').hidden=!$('meaning').hidden;
  $('translate').setAttribute('aria-expanded',String(!$('meaning').hidden));
  $('translate').textContent=$('meaning').hidden?'뜻 보기':'뜻 닫기';
 };
 focusStart();play(false);
}
function present(){
 const s=scenes[scene],last=lesson.pairs.at(-1);
 question=lesson.choices[branch];
 const short=level==='short';
 panel.innerHTML=heading(false)+`
 <div class="progress" aria-hidden="true">${Array.from({length:rounds(level)},(_,i)=>`<i class="${i<path.length?'done':i===path.length?'now':''}"></i>`).join('')}</div>
 ${last?`<div class="previous"><span>${answerMode==='match'?'이렇게 말해 봐':'내 대답'}</span><button id="last" lang="en">${last.a[level]} ${sound}</button></div>`:`<p class="goal">${s.goal}</p>`}
 ${guide(question.line,question.ko)}
 <fieldset id="reply">
  <legend>영어로 대답하기</legend>
  <div class="tools"><button id="mic">${micIcon}말하기</button><button id="hint" aria-expanded="false">힌트 보기</button></div>
  <div id="local" hidden><button id="mine"></button><button id="dictate"></button></div>
  <form id="type" autocomplete="off">
   <input id="words" type="text" aria-label="영어로 답하기" lang="en" maxlength="100" autocapitalize="sentences" spellcheck="false" placeholder="영어로 직접 써도 돼" enterkeyhint="send">
   <button type="submit">보내기</button>
  </form>
  <p id="tip" hidden>${question.hint}</p>
  <p id="feedback" role="status"></p>
  <p class="choose">보기를 눌러 대답해도 좋아</p>
  <div class="suggestions">${question.answers.map((a,i)=>`
   <div><button class="answer" data-index="${i}">
    <span aria-hidden="true">${a.icon}</span><span><strong lang="en">${a[level]}</strong><small ${short?'':'hidden'}>${a.ko}</small></span>
   </button><button class="example" data-example="${i}" aria-label="${i+1}번 예시 듣기">${sound}</button></div>`).join('')}</div>
 </fieldset>
 <p class="source">${source==='live'?'OpenAI가 고른 다음 질문':source==='backup'?'연결이 느려 준비된 질문으로 이어 가요':'OpenAI로 준비한 대화'} · AI 음성</p>`;
 if(last)$('last').onclick=()=>say([last.a[level]]);
 $('mic').onclick=()=>{
  silence();message('');$('feedback').textContent='';
  if(speechState==='playing'||speechState==='idle')speech.start();else speech.stop();
 };
 $('dictate').onclick=dictate;
 $('mine').onclick=()=>{silence();if(speechState==='playing')speech.stop();else speech.play()};
 $('hint').onclick=()=>{
  const show=$('tip').hidden;
  $('tip').hidden=!show;
  $('hint').setAttribute('aria-expanded',String(show));
  $('hint').textContent=show?'힌트 닫기':'힌트 보기';
  for(const label of panel.querySelectorAll('.answer small'))label.hidden=!short&&!show;
 };
 $('type').onsubmit=e=>{
  e.preventDefault();
  if(busy)return;
  const value=$('words').value.trim(),match=interpret(question,value);
  if(Number.isInteger(match)){answer(match,'match');return}
  if(match==='repeat'){$('words').value='';$('slow').click();return}
  if($('tip').hidden)$('hint').click();
  if(match==='hint'){$('words').value='';if($('meaning').hidden)$('translate').click();return}
  $('feedback').textContent='아직 어떤 뜻인지 모르겠어. 보기에서 한 가지를 골라 말해 볼까?';
 };
 for(const b of panel.querySelectorAll('[data-example]'))b.onclick=()=>say([question.answers[b.dataset.example][level]],true);
 for(const b of panel.querySelectorAll('[data-index]'))b.onclick=()=>answer(Number(b.dataset.index),'choice');
 updateMic();connectGuide(question.line);
}
async function answer(index,mode){
 if(busy||!session)return;
 const current=session;
 busy=true;answerMode=mode;
 resetMedia();$('reply').disabled=true;$('words').value='';
 path.push(branch*2+index);
 lesson=plan(scene,level,path);
 if(!lesson.choices.length){complete();return}
 $('feedback').textContent=scenes[scene].host+'가 대답을 준비하고 있어…';
 const result=await followup(scene,level,path,lesson.options,current.signal);
 if(session!==current||current.signal.aborted)return;
 branch=result.index;source=result.source;busy=false;
 present();
}
function complete(){
 const s=scenes[scene];
 const book=readBook(read(key));book[scene]++;
 const saved=write(key,book);
 panel.innerHTML=heading(true)+guide(s.finish,s.done)+`
 <section class="postcard">
  <h3>오늘 나눈 대화</h3>
  <p>한 줄씩 눌러 듣고, 다시 말해 봐.</p>
  ${lesson.pairs.map(({q,a},i)=>`
   <div><button data-review="${i}" lang="en"><small>${s.host}</small>${q.line}</button>
   <button data-review="${i}" class="mine" lang="en"><small>나</small>${a[level]} ${sound}</button></div>`).join('')}
 </section>
 <div class="finish"><button id="retry">다시 연습하기</button><button id="more">다른 상황 고르기</button></div>`;
 if(!saved)message('이 기기에 완료 횟수를 저장하지 못했어.');
 $('retry').onclick=()=>{const id=scene;menu();panel.querySelector('[data-scene="'+id+'"]').click()};
 $('more').onclick=()=>{menu();focusStart()};
 for(const b of panel.querySelectorAll('[data-review]'))b.onclick=()=>{
  const {q,a}=lesson.pairs[Number(b.dataset.review)];
  say([b.classList.contains('mine')?a[level]:q.line]);
 };
 connectGuide(s.finish);
}
window.addEventListener('pagehide',()=>{
 session?.abort();resetMedia();offline?.release();offline=null;autoDictate=false;
 if($('words'))$('words').value='';
});
window.addEventListener('pageshow',e=>{if(e.persisted)menu()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetMedia()});
menu();
