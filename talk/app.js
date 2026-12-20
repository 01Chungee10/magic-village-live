import {LEARNERS,learner,selectLearner,read,write} from '../platform/learner.js';
import {scenes,rounds,plan} from '../supabase/functions/talk-turn/lessons.mjs';
import {interpret,practiceKey,readBook} from './practice.js';
import {connected,followup} from './next.js?v=74';
import {createStory,invitation} from './story.js?v=76';
import {createChat} from './chat.js?v=77';
import {sceneArt} from './art.js?v=73';
import {mission,stampKey,titles} from './missions.js?v=73';
import {clips} from './audio/index.js?v=73';
import {createSpeech} from './speech.js?v=75';
import {cloudSpeech,voiceStatus} from './cloud-voice.js?v=77';

const $=id=>document.getElementById(id);
const request=new URLSearchParams(location.search).get('who');
if(Object.hasOwn(LEARNERS,request))selectLearner(request);
const who=learner(),key=practiceKey(who),panel=$('panel');
$('profile').textContent=LEARNERS[who].name;
$('back').href='../village/?who='+who;
$('pair').href+='&who='+who;
let challenge=false,task=null,seed=Math.floor(Math.random()*32),liveCount=0;
const stamps=()=>readBook(read(stampKey(who)));
const collected=book=>Object.values(book).filter(n=>n>0).length;
const prop=(id,pairs,kind='prop')=>'<span class="'+kind+'">'+sceneArt(id,pairs)+'</span>';
let level=who==='se'?'short':'full',scene,lesson,path,branch,question,session,busy=false;
let speechState='idle',offline,transcribing=false,source;
let mode=connected()?'checking':'local',checkVersion=0;
const modeLabel={
 checking:'음성 연결을 확인하고 있어.',
 cloud:'말하기를 누르면 목소리가 OpenAI로 바로 전송돼. 최대 10초 동안 말할 수 있어.',
 local:'가족 연결 전에는 기기에서만 영어를 알아들어.',
 pending:'OpenAI 받아쓰기는 보호자의 무보관 설정 확인을 기다리고 있어.',
 unsupported:'이 브라우저에서는 녹음 연습만 할 수 있어.',
 offline:'연결을 확인할 수 없어. 녹음은 이 기기 안에서만 재생돼.'
};
async function refreshVoice(){
 const version=++checkVersion;
 if(speechState!=='idle'||transcribing||speech.hasClip())return;
 mode=connected()?'checking':'local';updateMic();
 const next=await voiceStatus();
 if(version===checkVersion&&speechState==='idle'&&!speech.hasClip()){
  mode=next;updateMic();
 }
}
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
function micState(state){
 const was=speechState;
 speechState=state;
 updateMic();
 if(state==='idle'&&was==='processing'&&localSpeech.hasClip()){
  message('내 목소리를 다시 듣거나 받아쓴 뒤에 보낼 수 있어.');
 }
}
const localSpeech=createSpeech({onState:micState,onError:message,recordOnly:true});
const liveSpeech=cloudSpeech({
 onState:micState,onText:showText,onError:message,
 onPartial:text=>{const el=$('partial');if(el)el.textContent=text}
});
const speech={
 start:()=>mode==='cloud'?liveSpeech.start():localSpeech.start(),
 stop:()=>mode==='cloud'?liveSpeech.stop():localSpeech.stop(),
 cancel(){liveSpeech.cancel();localSpeech.cancel()},
 clear(){liveSpeech.clear();localSpeech.clear()},
 play:()=>localSpeech.play(),hasClip:()=>localSpeech.hasClip(),getClip:()=>localSpeech.getClip()
};
function showText(text){
 const input=$('words');
 if(!input||busy)return;
 input.value=text.slice(0,input.maxLength>0?input.maxLength:160);
 message('맞게 들었는지 확인하고 보내기를 눌러 봐.');
}
function updateMic(){
 if(!$('mic'))return;
 const active=speechState!=='idle',playing=speechState==='playing';
 const cloud=mode==='cloud';
 $('mic').disabled=transcribing||speechState==='processing'||mode==='checking';
 $('mic').dataset.active=String(active&&!playing);
 const labels={starting:'준비 중 · 취소',recording:'녹음 끝내기',listening:'말하기 끝내기',processing:cloud?'받아쓰는 중…':'확인 중'};
 $('mic').innerHTML=micIcon+(labels[speechState]||(cloud?'OpenAI 말하기':mode==='checking'?'연결 확인 중':'녹음 연습'));
 $('mic-info').dataset.mode=mode;
 if($('auto-voice'))chat.updateMic(mode,active||transcribing||mode==='checking');
 $('mic-info').textContent=speechState==='listening'?'지금 말해 봐. 다 말하면 끝내기를 눌러 줘.':modeLabel[mode];
 $('local').hidden=cloud||!speech.hasClip();
 $('mine').textContent=playing?'멈추기':'내 목소리 듣기';
 $('dictate').disabled=transcribing;
 $('dictate').textContent=transcribing?'받아쓰는 중…':'기기 받아쓰기 · 37MB';
 const input=$('words');
 if(input){
  input.readOnly=cloud&&active;
  $('type').querySelector('button').disabled=cloud&&active;
 }
}
async function dictate(){
 const blob=speech.getClip();
 if(!blob||transcribing||busy)return;
 silence();speech.cancel();transcribing=true;updateMic();
 message('이 기기에서 쓸 영어 인식 도구를 준비하고 있어.');
 try{
  offline??=await import('./offline.js');
  if(blob!==speech.getClip())return;
  await offline.prepare();
  if(blob!==speech.getClip())return;

  const result=await offline.transcribe(blob);
  if(blob!==speech.getClip())return;
  if(result?.trim()&&/[a-z]/i.test(result))showText(result.trim());
  else message('잘 들리지 않았어. 다시 말하거나 글로 답해 봐.');
 }catch{
  if(blob===speech.getClip()){

   message('받아쓰기를 쓸 수 없어. 글로 답해 봐.');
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
 const counts=readBook(read(key)),book=stamps(),have=collected(book);
 panel.dataset.page='menu';
 panel.innerHTML=`
 <a class="to-chat" href="#chat">‹ 도담이와 자유 대화</a>
 <div class="welcome">
  <div class="hello">
   <p class="kicker" lang="en">Shell Bay · English Club</p>
   <h2 tabindex="-1">누구랑 이야기할까?</h2>
   <p>친구의 말을 듣고 영어로 답해 봐.</p>
  </div>
 </div>
 ${invitation(who)}
 <div class="level" role="group" aria-label="대화 길이">
  <button data-level="short" aria-pressed="${level==='short'}">짧게 말하기 <small>3번</small></button>
  <button data-level="full" aria-pressed="${level==='full'}">문장으로 말하기 <small>4번</small></button>
 </div>
 <button id="challenge" aria-pressed="${challenge}">
  <span class="switch" aria-hidden="true"></span><span>친구의 부탁</span>
  <small>${challenge?'부탁대로 말하고 도장을 받아 봐!':'켜면 도장 모으기에 도전해!'}</small>
 </button>
 <div class="places">${Object.entries(scenes).map(([id,s])=>`
  <button class="card ${s.color}" data-scene="${id}">
   <img src="../pixel/assets/shore/${s.image}.webp" alt="">
   <span class="label"><small>${s.host}${counts[id]?' · '+counts[id]+'번 완료':''}</small>
   <strong>${s.title}</strong><span lang="en">${s.steps[0].answers[id==='lost'?1:0][level]}</span></span>
   ${prop(id,[])}
  </button>`).join('')}</div>
 <section class="album">
  <div><h3>포구 도장 <strong>${have} / 3</strong></h3>
  <p>${have===3?'모든 친구의 부탁을 들어줬어!':'친구의 부탁을 들어주면 하나씩 모여.'}</p></div>
  <div class="stamps">${Object.entries(scenes).map(([id,s])=>`
   <span class="${s.color} seal${book[id]?' earned':''}" role="img" aria-label="${s.title} 도장 ${book[id]?'받음':'아직 없음'}">${sceneArt(id)}</span>`).join('')}</div>
 </section>
 <div class="mode">${connected()?'가족 연결 · 실시간 질문 준비됨 · AI 음성':`미리 준비한 대화 · AI 음성 <a href="../learning.html?view=parents&who=${who}">실시간 질문 연결 ›</a>`}</div>`;
 for(const b of panel.querySelectorAll('[data-level]'))b.onclick=()=>{
  level=b.dataset.level;menu();panel.querySelector('[data-level][aria-pressed=true]').focus({preventScroll:true});
 };
 $('challenge').onclick=()=>{challenge=!challenge;menu();$('challenge').focus({preventScroll:true})};
 for(const b of panel.querySelectorAll('[data-scene]'))b.onclick=()=>start(b.dataset.scene);
}
function start(id){
 session?.abort();resetMedia();
 scene=id;session=new AbortController();busy=false;liveCount=0;
 seed=(seed+13)%32;
 task=challenge?mission(scenes[id],seed):null;
 path=[];branch=0;lesson=plan(scene,level,path);source=connected()?'ready':'prepared';
 present();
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
function connectGuide(text,cue){
 $('menu').onclick=()=>{menu();focusStart()};
 const play=slow=>say([lesson.last,text],slow);
 $('hear').onclick=()=>play(false);
 $('slow').onclick=()=>play(true);
 $('translate').onclick=()=>{
  $('meaning').hidden=!$('meaning').hidden;
  $('translate').setAttribute('aria-expanded',String(!$('meaning').hidden));
  $('translate').textContent=$('meaning').hidden?'뜻 보기':'뜻 닫기';
 };
 focusStart();
 if(!document.hidden)say([lesson.last,cue,text]);
}
function detail({q,a}){
 const alternate={
  holder:['컵','콘'],topping:['스프링클 추가','스프링클 없이'],
  spoon:['숟가락 받기','숟가락은 있어요'],map:['지도 받기','지도는 있어요'],
  tickets:['표 두 장','표 세 장'],place:['공원','가게 안']
 };
 return alternate[q.id]?.[q.answers.indexOf(a)]||a.ko;
}
const micControls=`  <div class="tools"><button id="mic">${micIcon}말하기</button><button id="hint" aria-expanded="false">힌트 보기</button></div>
  <p id="mic-info"></p><p id="partial" lang="en" aria-live="off"></p>
  <div id="local" hidden><button id="mine"></button><button id="dictate"></button></div>
`;
function wireMic(pause=()=>{}){
 $('mic').onclick=()=>{
  if(mode==='checking')return;
  pause();silence();message('');$('feedback').textContent='';
  if(speechState==='playing'||speechState==='idle')speech.start();else speech.stop();
 };
 $('dictate').onclick=()=>{pause();dictate()};
 $('mine').onclick=()=>{pause();silence();if(speechState==='playing')speech.stop();else speech.play()};
 refreshVoice();
}
function present(){
 const s=scenes[scene],last=lesson.pairs.at(-1);
 question=lesson.choices[branch];
 const short=level==='short';
 panel.dataset.page='play';
 const info={ready:'실시간 질문 준비됨',live:'OpenAI 실시간 질문',backup:'준비한 질문으로 이어 가요',prepared:'미리 준비한 대화'};
 panel.innerHTML=heading(false)+`
 <div class="progress" aria-hidden="true">${Array.from({length:rounds(level)},(_,i)=>`<i class="${i<path.length?'done':i===path.length?'now':''}"></i>`).join('')}</div>
 <div class="scene ${s.color}">
  ${prop(scene,task?[...lesson.pairs,{q:question,a:question.answers[task[question.id].index]}]:lesson.pairs)}
  <div class="scene-note">
   ${last?`<div class="previous"><button id="last" lang="en" aria-label="예시 듣기 ${last.a[level]}">${last.a[level]} ${sound}</button></div>`:''}
   ${task?`<button class="task" id="cue"><b>부탁</b> ${task[question.id].text} ${sound}</button>`:last?`<p class="picked">${lesson.pairs.map(detail).join(' · ')}</p>`:`<p class="goal">${s.goal}</p>`}
  </div>
 </div>
 ${guide(question.line,question.ko)}
 <fieldset id="reply">
  <legend>영어로 대답하기</legend>
  ${micControls}
  <form id="type" autocomplete="off">
   <input id="words" type="text" aria-label="영어로 답하기" lang="en" maxlength="100" autocapitalize="sentences" spellcheck="false" placeholder="영어로 직접 써도 돼" enterkeyhint="send">
   <button type="submit">보내기</button>
  </form>
  <p id="tip" hidden>${question.hint}</p>
  <p id="feedback" role="status"></p>
  <div class="choice-head"><p class="choose">${task?'영어로 먼저 말해 봐.':'보기로 대답해도 좋아.'}</p>
   <button id="examples" aria-controls="answers" aria-expanded="${!task}">${task?'보기 열기':'보기 가리기'}</button></div>
  <div id="answers" class="suggestions" ${task?'hidden':''}>${question.answers.map((a,i)=>`
   <div><button class="answer" data-index="${i}">
    <span aria-hidden="true">${a.icon}</span><span><strong lang="en">${a[level]}</strong><small ${short?'':'hidden'}>${a.ko}</small></span>
   </button><button class="example" data-example="${i}" aria-label="${i+1}번 예시 듣기">${sound}</button></div>`).join('')}</div>
 </fieldset>
 <p class="source" data-source="${source}">${info[source]} · AI 음성</p>`;
 if(last)$('last').onclick=()=>say([last.a[level]]);
 wireMic();
 $('examples').onclick=()=>{
  const show=$('answers').hidden;
  $('answers').hidden=!show;
  $('examples').setAttribute('aria-expanded',String(show));
  $('examples').textContent=show?'보기 가리기':'보기 열기';
 };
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
  if(Number.isInteger(match)){answer(match);return}
  if(match==='repeat'){$('words').value='';$('slow').click();return}
  if($('tip').hidden)$('hint').click();
  if(match==='hint'){$('words').value='';if($('meaning').hidden)$('translate').click();return}
  if($('answers').hidden)$('examples').click();
  $('feedback').textContent='아직 어떤 뜻인지 모르겠어. 보기에서 한 가지를 골라 말해 볼까?';
 };
 for(const b of panel.querySelectorAll('[data-example]'))b.onclick=()=>say([question.answers[b.dataset.example][level]],true);
 for(const b of panel.querySelectorAll('[data-index]'))b.onclick=()=>answer(Number(b.dataset.index));
 if(task)$('cue').onclick=()=>say([task[question.id].text]);
 connectGuide(question.line,task?.[question.id].text);
}
async function answer(index){
 if(busy||!session)return;
 const current=session,s=scenes[scene];
 if(task&&task[question.id].index!==index){
  silence();speech.cancel();
  $('feedback').textContent='“'+question.answers[index].ko+'”라고 했구나. 부탁을 듣고 다시 말해 볼까?';
  say([task[question.id].text]);
  if(document.activeElement===$('words'))$('words').select();
  return;
 }
 busy=true;resetMedia();$('reply').disabled=true;$('words').value='';
 path.push(branch*2+index);
 lesson=plan(scene,level,path);
 if(!lesson.choices.length){complete();return}
 // Snapshot the selection immediately. Canceling a pending request cannot
 // advance a new lesson, even when its old response arrives late.
 const turn=new AbortController();
 const cancel=()=>turn.abort();
 current.signal.addEventListener('abort',cancel,{once:true});
 if(connected()){
  const last=lesson.pairs.at(-1).a;
  panel.innerHTML=heading(false)+`
   <div class="scene ${s.color} waiting">
    ${prop(scene,lesson.pairs)}
    <div class="scene-note"><strong lang="en">${last[level]}</strong></div>
   </div>
   <div class="guide ${s.color}">
    <div class="friend"><img src="../pixel/assets/shore/${s.image}.webp" alt=""><b>${s.host}</b></div>
    <div class="bubble thinking" role="status">잠깐만, 생각 중이야<span aria-hidden="true">•••</span></div>
   </div>
   <button id="continue" hidden>준비된 질문으로 계속하기</button>`;
  $('menu').onclick=()=>{menu();focusStart()};
  $('continue').onclick=cancel;
  focusStart();
 }
 const skip=$('continue');
 const timer=skip?setTimeout(()=>{skip.hidden=false},2200):null;
 const result=await followup(scene,level,path,lesson.options,turn.signal);
 clearTimeout(timer);current.signal.removeEventListener('abort',cancel);
 if(session!==current||current.signal.aborted)return;
 branch=result.index;source=result.source;busy=false;
 if(source==='live')liveCount++;
 present();
}
function complete(){
 const s=scenes[scene];
 panel.dataset.page='done';
 const book=readBook(read(key));book[scene]++;
 const saved=write(key,book),earned=stamps();
 const first=!earned[scene];
 if(task)earned[scene]++;
 const savedStamp=!task||write(stampKey(who),earned);
 const reward=task?(first?'새 도장을 받았어!':'한 번 더 해냈어!'):'대화를 마쳤어!';
 panel.innerHTML=heading(true)+`
 <section class="souvenir ${s.color}">
  ${prop(scene,lesson.pairs)}
  <div><p>${reward}${task?' · '+collected(earned)+'/3':''}</p>
   <h3>${titles[scene]}</h3>
   <ul>${lesson.pairs.map(p=>`<li>${detail(p)}</li>`).join('')}</ul>
  </div>
 </section>`+guide(s.finish,s.done)+`
 <div class="finish"><button id="retry">${task?'다른 부탁 받기':'다시 연습하기'}</button><button id="more">다른 상황 고르기</button></div>
 ${task?'':'<button id="try-task">친구의 부탁에 도전하기 ›</button>'}
 <section class="postcard">
  <h3>오늘 나눈 대화</h3>
  <p>한 줄씩 눌러 듣고, 예문을 따라 말해 봐.</p>
  ${lesson.pairs.map(({q,a},i)=>`
   <div><button data-review="${i}" lang="en"><small lang="ko">${s.host}</small>${q.line}</button>
   <button data-review="${i}" class="mine" lang="en"><small lang="ko">예시</small>${a[level]} ${sound}</button></div>`).join('')}
 </section><p class="source">${liveCount?'OpenAI 실시간 질문 '+liveCount+'개':'미리 준비한 대화'} · AI 음성</p>`;
 if(!saved||!savedStamp)message('이 기기에 활동 기록을 저장하지 못했어.');
 $('retry').onclick=()=>start(scene);
 if($('try-task'))$('try-task').onclick=()=>{challenge=true;start(scene)};
 $('more').onclick=()=>{menu();focusStart()};
 for(const b of panel.querySelectorAll('[data-review]'))b.onclick=()=>{
  const {q,a}=lesson.pairs[Number(b.dataset.review)];
  say([b.classList.contains('mine')?a[level]:q.line]);
 };
 connectGuide(s.finish);
}
const stories=createStory({who,panel,micControls,wireMic,resetMedia,speech,sound,focusStart});
const chat=createChat({who,panel,micControls,wireMic,resetMedia,speech,sound,focusStart});
function route(){
 session?.abort();session=null;busy=false;
 chat.leave();stories.leave();delete panel.dataset.coaching;
 if(location.hash==='#guided')stories.shelf();
 else if(location.hash==='#practice'){menu();window.scrollTo(0,0)}
 else chat.open();
}
for(const event of ['online','offline','magic-family-linked','magic-family-unlinked']){
 window.addEventListener(event,()=>{if($('mic')){speech.clear();refreshVoice()}});
}
window.addEventListener('hashchange',route);
window.addEventListener('pagehide',()=>{
 session?.abort();chat.leave();stories.leave();resetMedia();offline?.release();offline=null;
 if($('words'))$('words').value='';
});
window.addEventListener('pageshow',e=>{if(e.persisted)route()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){chat.stopVoice();stories.stopVoice();resetMedia()}});
route();
