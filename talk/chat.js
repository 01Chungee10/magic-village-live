import {conversationMic} from './auto-voice.js?v=77';
import {newChatSession} from './story-api.js?v=76';
import {echoReply} from '../supabase/functions/talk-chat/echo.mjs?v=76';
import {meaning} from '../supabase/functions/talk-chat/meaning.mjs?v=76';
import {rehearsal} from './practice-chat.mjs?v=76';
import {warmClips} from './warmup/index.js?v=76';

const $=id=>document.getElementById(id);
const norm=text=>text.toLowerCase().replace(/[^a-z가-힣0-9]/g,'');
const slowIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2M10 2h4M12 2v3"/></svg>';
const dot='<i aria-hidden="true"></i>';
const localAlt={kite:'A red kite over a meadow',balloon:'A yellow balloon in the clouds',dinosaur:'A green dinosaur and spotted eggs',picnic:'Strawberry ice cream on a beach'};

// The picture belongs to the conversation, not to the current microphone turn.
// Keep displaying the last complete image. Coalesce scenes if the child is
// already two ideas ahead while the first illustration is still being painted.
function gallery(signal){
 const stage=$('illustration'),label=$('painting');
 let waiting,painting=false,limited=false,last='',version=0;
 const urls=new Set();
 const release=url=>{if(urls.delete(url))URL.revokeObjectURL(url)};
 signal.addEventListener('abort',()=>{
  version++;waiting=null;
  for(const url of urls)release(url);
 },{once:true});
 async function display(src,alt){
  const job=++version;
  const img=new Image();
  img.alt=alt;img.lang='en';img.src=src;
  try{await img.decode()}catch{release(src);return}
  if(signal.aborted||job!==version){release(src);return}
  const old=[...stage.children];
  stage.append(img);
  requestAnimationFrame(()=>{if(img.isConnected)img.classList.add('revealed')});
  const clean=()=>old.forEach(el=>{release(el.src);el.remove()});
  setTimeout(clean,matchMedia('(prefers-reduced-motion: reduce)').matches?100:2050);
 }
 async function draw(){
  painting=true;
  label.hidden=false;label.textContent='그림을 그리고 있어';
  while(waiting&&!signal.aborted&&!limited){
   const {api,ticket,art}=waiting;waiting=null;
   try{
    const blob=await api.picture(ticket,signal);
    if(signal.aborted)break;
    if(waiting)continue;
    const url=URL.createObjectURL(blob);urls.add(url);
    await display(url,art);
   }catch(e){
    if(e.message==='limited')limited=true;
    if(!signal.aborted&&!waiting){
     label.textContent=limited?'오늘은 이 그림으로 이야기하자':'그림은 잠시 쉬어 가요';
     setTimeout(()=>{if(!painting)label.hidden=true},4500);
    }
   }
  }
  painting=false;
  if(signal.aborted||label.textContent==='그림을 그리고 있어')label.hidden=true;
 }
 return (api,ticket,art)=>{
  if(!art||art===last||signal.aborted)return;
  last=art;
  if(!api){display('./warmup/'+art+'.webp',localAlt[art]);return}
  if(limited)return;
  waiting={api,ticket,art};
  if(!painting)draw();
 };
}

export function createChat({who,panel,micControls,wireMic,resetMedia,speech,sound,focusStart}){
 const level=who==='se'?'short':'full';
 let current,context,source,voiceId=0,seed=Math.floor(Math.random()*10000);
 const auto=conversationMic({
  short:level==='short',
  onState(state){
   if(!current)return;
   panel.dataset.auto=state;
   const s=current;
   s.autoState=state;
   paintMic(s);
  },
  onPartial:text=>{if(current)$('live-words').textContent=text},
  onReady:()=>play(current?.item),
  onText:text=>respond(text),
  onError:text=>{if(current)$('feedback').textContent=text}
 });
 function paintMic(s){
  const button=$('auto-voice');
  if(!button||s!==current)return;
  const mode=s.micMode,state=s.autoState||'off',running=state!=='off',cloud=mode==='cloud';
  const capable=!!(navigator.mediaDevices?.getUserMedia&&globalThis.AudioWorkletNode);
  $('automatic').hidden=!capable||!!s.done;
  button.dataset.mode=cloud?'cloud':'device';
  button.disabled=!running&&(!s.item||s.wait||s.micBlocked||!mode);
  button.setAttribute('aria-pressed',String(running));
  $('auto-label').textContent=running?'마이크 끄기':'연속 대화 시작';
  $('auto-message').textContent=({
   off:cloud?'OpenAI 음성 인식 · 말하면 자동 전송':'기기 영어 인식 · 처음에 약 37MB 다운로드',
   starting:cloud?'OpenAI에 연결하고 있어':'기기에서 영어 인식을 준비하고 있어',
   listening:'지금 말해 봐. 잠시 쉬면 자동으로 보낼게.',
   transcribing:'말을 듣고 있어…',
   waiting:'도담이가 생각 중이야',
   speaking:'도담이가 말하고 있어'
  })[state];
  $('manual').hidden=running;
  $('type').hidden=running;
  $('listen').disabled=$('slow').disabled=running||s.wait||!s.item;
  $('example').disabled=running;
  $('live-words').hidden=!running;
  if(!running)$('live-words').textContent='';
 }
 function updateMic(mode,blocked){
  if(!current)return;
  current.micMode=mode;current.micBlocked=blocked;
  paintMic(current);
 }
 function toggle(){
  const s=current;
  if(!s)return;
  if(auto.active()){s.paused=true;auto.stop();stopVoice();return}
  if(s.wait||s.done||!s.item||s.micBlocked)return;
  prime();stopVoice();resetMedia();
  s.paused=false;$('retry-chat').hidden=true;$('words').value='';
  auto.start($('auto-voice').dataset.mode);
 }
 function prime(){
  try{
   context??=new AudioContext();
   if(context.state!=='running')context.resume().catch(()=>{});
  }catch{}
 }
 function stopVoice(){
  voiceId++;
  if(source){try{source.stop()}catch{}source=null}
  delete panel.dataset.speaking;
 }
 function leave(){
  if(!current)return;
  auto.stop();current.stop.abort();current=null;stopVoice();resetMedia();delete panel.dataset.auto;
  if(context){context.close().catch(()=>{});context=null}
 }
 function audioFor(item,field){
  if(!item.clips[field]){
   const {api,ticket,turn,signal}=item;
   const clip=api?api.speak(ticket,field,signal):
    fetch('./warmup/'+warmClips[turn[field]]+'.mp3',{signal}).then(r=>{if(!r.ok)throw Error('clip');return r.blob()});
   item.clips[field]=clip;
  }
  return item.clips[field];
 }
 async function play(item,field='line',slow=false){
  if(!item?.turn[field]||document.hidden)return;
  stopVoice();speech.cancel();auto.speaking();
  const id=voiceId;
  const alive=()=>id===voiceId&&item===current?.item&&!document.hidden;
  try{
   const blob=await audioFor(item,field);
   if(!alive())return;
   if(!blob||!context)throw Error('voice');
   const buffer=await context.decodeAudioData(await blob.arrayBuffer());
   if(!alive())return;
   if(context.state!=='running')throw Error('context');
   const node=source=context.createBufferSource();
   node.buffer=buffer;node.playbackRate.value=slow?0.8:1;
   node.connect(context.destination);
   node.onended=()=>{if(node===source){source=null;delete panel.dataset.speaking;auto.afterVoice()}};
   node.start();panel.dataset.speaking='true';
  }catch{
   if(alive()){
    auto.stop();delete item.clips[field];
    $('feedback').textContent='소리를 한 번 더 눌러 봐. 글로도 계속 이야기할 수 있어.';
   }
  }
 }
 function playingNow(field,slow=false){
  prime();play(current?.item,field,slow);
 }
 function hint(open){
  $('example').hidden=!open;
  $('hint').setAttribute('aria-expanded',String(open));
  $('hint').textContent=open?'예시 닫기':'예시 듣기';
  if(open)playingNow('example',true);
 }
 function finish(){
  const s=current;
  if(!s)return;
  auto.stop();resetMedia();
  s.done=true;$('automatic').hidden=true;s.stop.abort();s.item=null;
  $('words').value='';$('reply-box').hidden=true;$('example').hidden=true;
  $('finish').hidden=true;$('again').hidden=false;
  $('chat-bubble').removeAttribute('aria-busy');
  $('again').focus({preventScroll:true});
 }
 function show(s,item,autoplay){
  if(s!==current||s.done)return;
  s.item=item;s.wait=false;
  const {turn,ticket,api}=item;
  panel.dataset.coaching=String(turn.coaching);
  $('chat-bubble').removeAttribute('aria-busy');
  $('chat-line').textContent=turn.line;
  $('chat-example').textContent=turn.coaching?'Your turn':'';
  $('retry-chat').onclick=null;
  $('example-text').textContent=turn.example;
  $('reply-box').disabled=false;
  $('reply-box').hidden=turn.end;
  $('words').value='';
  $('listen').disabled=$('slow').disabled=false;
  $('listen-label').textContent=autoplay&&!s.paused?'다시 듣기':'듣기';
  $('hint').setAttribute('aria-expanded',String(turn.coaching));
  $('hint').textContent=turn.coaching?'예시 닫기':'예시 듣기';
  $('example').hidden=!turn.coaching;
  if(!turn.end)s.draw(api,ticket,turn.art);
  if(turn.end)auto.stop();
  paintMic(s);
  if(autoplay&&!s.paused)play(item);
  if(turn.end){
   s.done=true;$('automatic').hidden=true;
   s.artStop.abort();
   $('finish').hidden=true;$('again').hidden=false;
  }
 }
 function warmup(s,reply,failed){
  if(failed){
   auto.stop();s.artStop.abort();
   s.artStop=new AbortController();
   s.draw=gallery(s.artStop.signal);
   s.api=null;
   $('connection').textContent='체험 대화';
   $('connection').dataset.live='false';
   $('note').textContent='지금은 실시간 연결이 어려워서 준비된 대화로 이어갈게.';
  }
  const previous=s.item?.api?rehearsal(null,null,s.variant,level):s.item?.turn;
  const turn=rehearsal(previous,reply,s.variant,level);
  show(s,{turn,clips:{},signal:s.stop.signal},!!context);
 }
 async function advance(s,reply){
  if(!s||s!==current||s.wait||s.done)return;
  s.wait=true;stopVoice();resetMedia();paintMic(s);
  $('words').blur();$('words').value='';
  $('example').hidden=true;
  const api=s.api;
  if(!api){warmup(s,reply,false);return}
  $('chat-bubble').setAttribute('aria-busy','true');
  $('listen').disabled=$('slow').disabled=true;
  $('reply-box').disabled=true;
  const signal=s.stop.signal;
  const payload=reply?{ticket:s.item.ticket,reply}:{level};
  let item;
  // The model text arrives first. Accept the next answer before the WAV or
  // painting arrives, and never play a late voice over a more recent reply.
  const voice=api.turn(payload,signal,({ticket,turn})=>{
   if(current!==s||signal.aborted)return;
   item={turn,ticket,api,signal,clips:{line:voice}};
   show(s,item,!!context);
  });
  try{
   if(!(await voice)&&item)delete item.clips.line;
  }catch(e){
   if(current!==s||signal.aborted)return;
   if(item){delete item.clips.line;return}
   if(!reply||e.message==='limited'||e.message==='expired'||e.message==='disconnected'){
    const localReply=reply?.example?meaning(s.item.turn.example):reply;
    warmup(s,localReply,true);return;
   }
   s.wait=false;auto.stop();paintMic(s);
   $('chat-bubble').removeAttribute('aria-busy');
   $('listen').disabled=$('slow').disabled=$('reply-box').disabled=false;
   $('feedback').textContent='잠시 연결이 끊겼어. 다시 보내 볼까?';
   $('retry-chat').hidden=false;
   $('retry-chat').onclick=()=>{prime();$('retry-chat').hidden=true;advance(s,reply)};
  }
 }
 function submit(e){
  e.preventDefault();
  const s=current,txt=$('words').value.trim();
  if(!s?.item||s.wait||s.done)return;
  if(!txt){$('words').focus();return}
  if(auto.active())return;
  s.paused=false;prime();respond(txt);
 }
 function respond(txt){
  const s=current;
  if(!s?.item||s.wait||s.done||document.hidden)return;
  $('retry-chat').hidden=true;
  const input=meaning(txt);
  if(input.act==='repeat'){$('words').value='';playingNow('line',true);return}
  const matched=s.api&&norm(txt)&&norm(txt)===norm(s.item.turn.example);
  const reply=s.api?echoReply(txt,input,s.item.turn):input;
  advance(s,matched?{example:true}:reply);
 }
 function open(){
  leave();
  const s=current={api:newChatSession(),variant:seed++,stop:new AbortController(),artStop:new AbortController()};
  s.stop.signal.addEventListener('abort',()=>s.artStop.abort(),{once:true});
  panel.dataset.auto='off';panel.dataset.page='chat';panel.dataset.coaching='false';
  panel.innerHTML=`
   <div class="art-window">
    <div id="illustration"></div>
    <span id="connection" data-live="${!!s.api}">${dot}${s.api?'실시간 AI':'체험 대화'}</span>
    <span id="painting" hidden aria-live="polite"></span>
   </div>
   <div id="chat-bubble">
    <div class="chat-speaker">
     <div class="otter"><img src="../pixel/assets/shore/otter.webp" alt=""></div>
     <h2 tabindex="-1">도담이</h2>
     <span class="chat-wave" aria-hidden="true">${dot.repeat(3)}</span>
     <button id="listen" disabled>${sound}<span id="listen-label">듣기</span></button>
     <button id="slow" disabled>${slowIcon}천천히</button>
    </div>
    <p id="chat-line" lang="en" role="status" aria-live="polite"></p>
    <div id="drawing-dots" role="status" aria-label="도담이가 생각하고 있어요">${dot.repeat(3)}</div>
   </div>
   <div id="automatic" hidden>
    <button id="auto-voice" aria-pressed="false" aria-describedby="auto-message" disabled>
     <span class="sound-bars" aria-hidden="true">${dot.repeat(5)}</span><span id="auto-label">연속 대화 시작</span>
    </button>
    <p id="auto-message" role="status"></p><p id="live-words" lang="en" hidden></p>
   </div>
   <fieldset id="reply-box" disabled>
    <button id="example" hidden>${sound}<span lang="en" id="chat-example"></span><span id="example-text" lang="en"></span></button>
    <div id="manual">${micControls}</div>
    <form id="type" autocomplete="off">
     <input id="words" lang="en" enterkeyhint="send" maxlength="160" placeholder="Your turn…" aria-label="영어로 대답하기" autocapitalize="sentences">
     <button type="submit">보내기</button>
    </form>
   </fieldset>
   <p id="feedback" role="status"></p>
   <button id="retry-chat" hidden>다시 보내기</button>
   <button id="again" hidden>새 대화 시작하기</button>
   <div class="chat-bottom">
    <a href="#practice">미션 연습</a>
    <span id="note">${s.api?'OpenAI 음성 · 그림':'<a href="../learning.html?view=parents&who='+who+'">실시간 대화 연결 ›</a>'}</span>
    <button id="finish">대화 끝내기</button>
   </div>`;
  s.draw=gallery(s.artStop.signal);
  $('auto-voice').onclick=toggle;
  wireMic(stopVoice);
  $('words').addEventListener('input',()=>{$('retry-chat').hidden=true});
  $('listen').onclick=()=>{playingNow('line');$('listen-label').textContent='다시 듣기'};
  $('slow').onclick=()=>playingNow('line',true);
  $('example').onclick=()=>playingNow('example',true);
  $('hint').onclick=()=>hint($('example').hidden);
  $('type').onsubmit=submit;
  $('finish').onclick=()=>{
   stopVoice();finish();
   $('chat-line').textContent='See you next time!';
   $('listen').hidden=$('slow').hidden=$('retry-chat').hidden=true;
  };
  $('again').onclick=()=>{open();prime();if(!current.api)playingNow('line')};
  focusStart();advance(s,null);
 }
 return {open,leave,stopVoice,updateMic};
}
