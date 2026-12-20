import {settings,lengthOf} from '../supabase/functions/talk-story/scenes.mjs?v=74';
import {newStorySession,intent} from './story-api.js?v=76';
import {recommend,finishStory,historyFor} from './story-log.js?v=74';
import {samples,sampleClips} from './sample/index.js?v=74';
import {panorama,propIds} from './panorama.js?v=74';
import {connected} from './next.js?v=74';

const $=id=>document.getElementById(id);
// All interpolated strings from the service must be rendered as text.
const esc=value=>String(value||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const topics=Object.keys(settings);
const aims={picnic:'간식 나눠 먹기',garden:'다람쥐의 집 찾기',boat:'종이배 띄우기',stars:'달까지 길 찾기'};
function picture(scene,n,items=[]){
 const s=settings[scene];
 return `<div class="scenery">${panorama(scene,n,items)}<img src="../pixel/assets/shore/${s.picture}.webp" alt=""></div>`;
}
export function invitation(who){
 const scene=recommend(who).scene,s=settings[scene];
 return `<a class="invitation" href="#guided"><img src="../pixel/assets/shore/${s.picture}.webp" width="60" height="60" alt=""><span><small>${connected()?'실시간 AI 이야기':'영어 이야기 체험'}</small><b>친구와 이야기 만들기</b></span><span aria-hidden="true">›</span></a>`;
}
export function createStory({who,panel,micControls,wireMic,resetMedia,speech,sound,focusStart}){
 let level,scene,live,total,round,log,asked,own,twist,controller,session,turns=[],busy=false,chosenLevel;
 const twists=new Map();
 function badges(t,answer){
  const keys=new Set(answer?.ids||[]);
  for(const word of (t.echo+' '+t.line).toLowerCase().match(/[a-z]+/g)||[]){
   keys.add(word);
   if(word.endsWith('s'))keys.add(word.slice(0,-1));
   if(word==='sandwiches')keys.add('sandwich');
   if(word==='lemonade')keys.add('juice');
   if(word==='cheese')keys.add('sandwich');
  }
  return [...keys].filter(id=>propIds.includes(id)).slice(0,2);
 }
 let voiceSource,context,voiceVersion=0;
 function stopVoice(){
  voiceVersion++;
  if(voiceSource){try{voiceSource.stop()}catch{}voiceSource=null}
 }
 function prime(){
  try{
   context??=new AudioContext();
   if(context.state==='suspended')context.resume().catch(()=>{});
  }catch{}
 }
 function reset(){
  controller?.abort();controller=null;
  session=null;stopVoice();resetMedia();busy=false;
 }
 function leave(){
  reset();turns=[];
  if(context){context.close().catch(()=>{});context=null}
 }
 function banner(){
  return `<div class="bar"><button id="shelf">‹ 장면 선택</button><h2 tabindex="-1">${settings[scene].title}</h2>
   <strong>${round>=total?'마침':(round+1)+' / '+total}</strong></div>`;
 }
 function shelf(){
  leave();log=historyFor(who);
  const suggested=recommend(who,log);
  level=chosenLevel||suggested.level;
  const s=settings[suggested.scene],ready=connected();
  panel.dataset.page='stories';
  panel.innerHTML=`
   <div class="bar"><a class="old" href="#practice">‹ 회화 연습</a><h2 tabindex="-1">친구와 이야기 만들기</h2></div>
   <button class="feature" id="today" data-story="${suggested.scene}">
    ${picture(suggested.scene,1)}
    <span class="ribbon"><span><small>오늘의 친구 · ${s.host}</small><b>${s.title}</b></span><span class="go">${ready?'시작하기':'체험하기'} ›</span></span>
   </button>
   <p class="intro">${ready?'친구가 먼저 영어로 말을 걸 거야. 네 생각을 말하거나 친구에게 물어봐.':'친구의 첫마디를 듣고 대답해 봐. 가족 기기를 연결하면 내 말에 따라 이야기가 이어져.'}</p>
   ${ready?`<div class="level" role="group" aria-label="대화 길이"><button data-length="short" aria-pressed="${level==='short'}">짧게 말하기 · 3번</button><button data-length="full" aria-pressed="${level==='full'}">문장으로 · 5번</button></div>`:
    `<a class="link-family" href="../learning.html?view=parents&who=${who}">보호자용 가족 기기 연결 ›</a>`}
   <div class="category"><h3>다른 장면</h3><span>${ready?'OpenAI 실시간 생성':'한 번씩 말해 보기'}</span></div>
   <div class="locations">${topics.filter(id=>id!==suggested.scene).map(id=>`
    <button data-story="${id}">${picture(id,2)}<span>${settings[id].title}</span></button>`).join('')}
   </div>
   <p class="my-log">${log.practice?'직접 답한 횟수 '+log.practice+'번 · 내가 물어본 횟수 '+log.questions+'번':'말문이 막히면 “Can you help me?”라고 해 봐.'}</p>`;
  for(const b of panel.querySelectorAll('[data-length]'))b.onclick=()=>{
   level=chosenLevel=b.dataset.length;
   for(const other of panel.querySelectorAll('[data-length]'))other.setAttribute('aria-pressed',String(other===b));
  };
  for(const b of panel.querySelectorAll('[data-story]'))b.onclick=()=>start(b.dataset.story);
  focusStart();
 }
 function start(id,preview=false){
  reset();prime();scene=id;turns=[];asked=own=round=0;
  session=preview?null:newStorySession();live=!!session;
  total=live?lengthOf(level):1;
  twist=((twists.get(id)??(log.plays[id]+new Date().getDate()-1))+1)%settings[id].twists.length;
  twists.set(id,twist);
  run(null);
 }
 function flash(text){
  const el=$('feedback')||$('story-status');if(el)el.textContent=text;
 }
 async function play(record,part='line',rate=1,automatic=false){
  if(!record||document.hidden||record.fetching)return;
  if(!automatic){prime();speech.cancel()}
  stopVoice();
  const n=voiceVersion;
  if(!record[part+'Blob']&&live){
   if(record.fetching||busy)return;
   record.fetching=true;
   flash('소리를 준비하고 있어.');
   try{record[part+'Blob']=await session.speak(record.ticket,part,controller.signal)}
   catch{}finally{record.fetching=false}
  }
  if(n!==voiceVersion||document.hidden)return;
  try{
   const blob=live?record[part+'Blob']:await (await fetch('./sample/'+sampleClips[record.turn[part]]+'.mp3')).blob();
   if(!blob||context?.state!=='running')throw Error('retry');
   const buffer=await context.decodeAudioData(await blob.arrayBuffer());
   if(n!==voiceVersion||document.hidden)return;
   const source=voiceSource=context.createBufferSource();
   source.buffer=buffer;source.playbackRate.value=rate;source.connect(context.destination);
   source.start();
   if(!automatic)flash('');
  }catch{if(n===voiceVersion)flash('소리를 들으려면 듣기를 다시 눌러 봐.')}
 }
 function waiting(){
  panel.dataset.page='conversation';
  panel.innerHTML=banner()+picture(scene,Math.round(5*round/total))+`
   <div class="talk-load" role="status"><span></span>${settings[scene].host}가 ${round?'다음 이야기를 생각하고 있어.':'이야기를 준비하고 있어.'}</div>
   <p class="my-log">${aims[scene]} · AI 음성</p>`;
  $('shelf').onclick=shelf;focusStart();
 }
 function failure(error,reply,independent){
  const reason=error.message==='limited'?'가족 연결을 확인하거나 잠시 뒤에 다시 시도해 봐. 오늘 쓸 수 있는 횟수를 다 썼을 수도 있어.':
   error.message==='expired'?'이야기를 이어 갈 시간이 지났어. 새로 시작해 봐.':'연결이 잠시 끊겼어. 여기서 다시 이어 갈 수 있어.';
  panel.innerHTML=banner()+picture(scene,Math.round(5*round/total))+`
   <p class="intro" role="alert">${reason}</p>
   <div class="finish"><button id="sample">체험판으로 놀기</button><button id="try-again">${error.message==='expired'?'새로 시작하기':'다시 시도'}</button></div>
   <a class="link-family" href="../learning.html?view=parents&who=${who}">보호자용 가족 기기 연결 ›</a>`;
  $('shelf').onclick=shelf;$('sample').onclick=()=>start(scene,true);
  $('try-again').onclick=()=>{prime();if(error.message==='expired'||!session||!connected())start(scene);else run(reply,independent)};
 }
 async function run(reply,independent=false){
  if(busy)return;
  busy=true;controller?.abort();
  const current=controller=new AbortController(),before=turns.at(-1);
  stopVoice();resetMedia();waiting();
  let record,autoplay;
  function show(packet){
   if(current.signal.aborted)return;
   if(reply){
    round++;
    if(independent&&reply.act!=='unsure'&&reply.act!=='bye')own++;
    if(independent&&(reply.act==='ask'||(reply.example!==undefined&&before.turn[reply.example?'second':'first'].includes('?'))))asked++;
   }
   if(packet.turn.last&&live&&round===total&&reply?.act!=='bye'){
    finishStory(who,scene,own,asked,total);
    log=historyFor(who);
   }
   record={...packet,items:badges(packet.turn,reply)};
   turns.push(record);busy=false;render(record);autoplay=voiceVersion;
  }
  if(!live){
   const item=samples[scene];
   show({turn:reply?item.ends[reply.example]:item.intro});
   play(record,'line',1,true);
   return;
  }
  try{
   const payload=reply?{ticket:before.ticket,reply}:{scene,level,twist};
   const wav=await session.turn(payload,current.signal,show);
   if(record)record.lineBlob=wav;
  }catch(err){
   if(!record&&!current.signal.aborted){busy=false;failure(err,reply,independent)}
  }finally{
   if(record&&!current.signal.aborted){
    if($('line-audio')){$('line-audio').textContent='듣기';$('line-audio').disabled=false}
    if($('gentle'))$('gentle').disabled=false;
    if(voiceVersion===autoplay){
     if(record.lineBlob)play(record,'line',1,true);else flash('글을 보며 이어 가거나 듣기를 눌러 봐.');
    }
   }
  }
 }
 function dialogue(t){
  return `<section class="dialogue">
   <div class="speaker"><b>${settings[scene].host}</b><small>${live?'OpenAI 실시간 대화':'미리 만든 이야기'} · AI 음성</small></div>
   <p lang="en" class="spoken" aria-live="polite">${esc(t.line)}</p>
   <p class="korean" id="gloss" hidden>${esc(t.meaning)}</p>
   <div class="controls">
    <button id="line-audio" ${live?'disabled':''}>${live?'음성 준비 중':'듣기'}</button>
    <button id="gentle" ${live?'disabled':''}>천천히</button>
    <button id="translate-story" aria-expanded="false">뜻 보기</button>
   </div></section>`;
 }
 function examples(t){
  return `<div id="suggestions" ${live?'hidden':''}>
   <p class="korean">${esc(t.hint)}</p>
   ${['first','second'].map((key,i)=>`<div class="sample-row">
     <button data-use="${i}" lang="en">${esc(t[key])}</button>
     <button data-listen="${key}" aria-label="${i+1}번 예시 듣기">${sound}</button></div>`).join('')}
    <small>문장을 누르면 그 뜻으로 대답해. 스피커를 누르면 소리를 들어 볼 수 있어.</small>
  </div>`;
 }
 function replyForm(t){
  return `<fieldset id="reply"><legend>${live&&round===total-1?'이번엔 네가 물어볼 차례야.':'네 생각을 영어로 말해 봐.'}</legend>
   ${micControls}
   <form id="type" autocomplete="off">
    <input id="words" aria-label="영어로 답하기" maxlength="160" lang="en" placeholder="영어로 직접 써도 돼" spellcheck="false" enterkeyhint="send">
    <button type="submit">보내기</button>
   </form>
   <p id="feedback" role="status"></p>
   ${examples(t)}
   </fieldset>`;
 }
 function render(record){
  const t=record.turn;
  const phase=t.last?5:Math.round(5*round/total);
  panel.innerHTML=banner()+picture(scene,phase,record.items)+
   (t.echo&&live?`<button id="expression"><small>이렇게도 말해</small><b lang="en">${esc(t.echo)}</b> ${sound}</button>`:'')+
   dialogue(t)+(t.last?recap():replyForm(t));
  $('shelf').onclick=shelf;
  $('line-audio').onclick=()=>play(record);
  $('gentle').onclick=()=>play(record,'line',.78);
  $('translate-story').onclick=()=>{
   const show=$('gloss').hidden;$('gloss').hidden=!show;
   $('translate-story').textContent=show?'뜻 닫기':'뜻 보기';
   $('translate-story').setAttribute('aria-expanded',String(show));
  };
  if($('expression'))$('expression').onclick=()=>play(record,'echo');
  if(t.last){
   $('restart').onclick=()=>start(scene);
   $('choose-story').onclick=shelf;
   for(const b of panel.querySelectorAll('[data-replay]'))b.onclick=()=>play(turns[Number(b.dataset.replay)],'echo');
  }else{
   wireMic(stopVoice);
   $('words').oninput=stopVoice;
   $('hint').hidden=!live;
   $('hint').textContent='예시 보기';
   $('hint').onclick=()=>hints($('suggestions').hidden);
   $('type').onsubmit=e=>{e.preventDefault();submit(t)};
   for(const b of panel.querySelectorAll('[data-use]'))b.onclick=()=>{prime();run({example:Number(b.dataset.use)})};
   for(const b of panel.querySelectorAll('[data-listen]'))b.onclick=()=>play(record,b.dataset.listen);
  }
  focusStart();
 }
 function hints(open){
  $('suggestions').hidden=!open;
  $('hint').setAttribute('aria-expanded',String(open));
  $('hint').textContent=open?'예시 닫기':'예시 보기';
 }
 function submit(t){
  const text=$('words').value.trim();
  if(!text||busy)return;
  const r=intent(text,t);
  if(r.act==='repeat'){play(turns.at(-1),'line',.78);$('words').value='';return}
  if(r.act==='help'){hints(true);$('gloss').hidden=false;$('translate-story').textContent='뜻 닫기';$('translate-story').setAttribute('aria-expanded','true');$('words').value='';return}
  if(!live){
   if(r.example!==undefined){run(r);return}
   const keywords={picnic:[['apple'],['sandwich']],garden:[['follow','agree'],['decline','there']],boat:[['red'],['blue']],stars:[['left'],['right']]}[scene];
   const hits=keywords.map(words=>words.some(x=>r.ids.includes(x)||x===r.act));
   if(hits[0]!==hits[1]){run({example:hits[0]?0:1});return}
   flash('체험판에서는 아래 두 가지 중 하나를 말해 봐.');return;
  }
  if(r.act==='unknown'){
   flash('아직 뜻을 잘 모르겠어. 예시에서 한 낱말을 골라 다시 말해 볼까?');hints(true);return;
  }
  prime();run(r,true);
 }
 function recap(){
  return `<p id="story-status" role="status"></p>
   <div class="finish"><button id="restart">한 번 더</button><button id="choose-story">장면 고르기</button></div>
   ${live?`<div class="review-story">
    <h3>오늘의 표현</h3>
    <p>직접 답한 횟수 ${own}번 · 내가 질문한 횟수 ${asked}번</p>
    <p>한 줄씩 눌러 듣고, 네 목소리로 다시 말해 봐.</p>
    ${turns.map(({turn},i)=>turn.echo?`<button data-replay="${i}" lang="en">${esc(turn.echo)}${sound}</button>`:'').join('')}</div>`:
    `<p class="intro">가족 기기를 연결하면 내 생각을 말하고 친구에게 질문할 수 있어.</p>
    <a class="link-family" href="../learning.html?view=parents&who=${who}">보호자용 가족 기기 연결 ›</a>`}`;
 }
 return {shelf,leave,stopVoice};
}
