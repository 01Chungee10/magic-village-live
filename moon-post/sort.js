import {showItem,logPost,suggest} from './post-trace.js?v=59';
import { learner, read, write, LEARNER_KEY } from '../platform/learner.js';
import { speakNarration, stopNarration } from '../platform/narration.js?v=66';
import { stamp, frame, sheets } from '../pixel/sprites.js';
import { readPick, selectionKey } from '../pixel/preferences.js';
import { cards, stage, rules } from './sort-rules.js?v=56';
import { shape, lamp } from './sort-art.js?v=56';

const el=id=>document.getElementById(id), scene=el('scene'), who=learner();
const key='moon-post-sort-v1:'+who, lampKey='magic-village-post-lamp-v1:'+who;
const levels={easy:'그림 찾기',hard:'두 조건'};
const saved=read(key);
let level=Object.hasOwn(levels,saved?.level)?saved.level:who==='se'?'easy':'hard';
let color='',family='',secret=[],deck=[],chosen=new Set(),canSave=true;
let drafts={},d,ruleID,rule,familyRound=null;
const button=(label,act,css='')=>`<button class="${css}" data-act="${act}">${label}</button>`;
const blank=(turn=0)=>({phase:0,turn,chosen:[],solved:false,help:0,miss:0,example:false,extraDone:false});

function loadDraft(savedDraft){
  const valid=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  if(!savedDraft||!valid(savedDraft.phase,5)||!valid(savedDraft.turn,9999)||
    !valid(savedDraft.help,2)||!valid(savedDraft.miss,2)||!Array.isArray(savedDraft.chosen))return blank();
  const {phase,turn,help,miss,chosen,solved,extraDone}=savedDraft;
  return {phase,turn,help,miss,chosen,trace:savedDraft.trace,example:savedDraft.example===true,solved:solved===true,extraDone:extraDone===true};
}
for(const id of Object.keys(levels))drafts[id]=loadDraft(saved?.drafts?.[id]);

function sortItem(id,phase){
  const hard=id==='hard', code=stage(hard,phase);
  const size=cards(hard,phase,0).length;
  const location={rose:-1.55,moon:-1.15,bottle:-.65,both:.25,counter:.8,either:1.2};
  // One named counterexample, or one of all nonempty subsets of the deck.
  return {level:id,skill:'post-sort',subject:'math',itemId:'post-sort-'+code+'-'+size,
    b:location[code]+(hard&&phase<2 ? .4 : 0),c:code==='counter'?1/size:1/(2**size-1)};
}
function item(){
  if(!family)return sortItem(level,d.phase);
  const code=family==='make'?'make':'guess-'+[...secret].sort().join('-');
  return {skill:'post-family',subject:'math',itemId:'post-family-'+code,b:0,c:0};
}
function describe(ids){
  return [...ids].map(id=>deck.indexOf(id)).sort((a,b)=>a-b).map(i=>{
    const id=deck[i];
    return (i+1)+'번 '+(id[0]==='p'?'분홍':'민트')+' '+(id[1]==='m'?'달':'별');
  }).join(', ')||'선택 없음';
}
function logSort(correct,help=''){
  const prompt=el('sortQuestion').textContent;
  const familyTask=family==='make'?'규칙 만들기':'가족이 푼 답';
  const solution=family?(family==='make'?'자유 규칙 · 한 통에서 세 통':describe(secret)):describe(deck.filter(rule.accepts));
  logPost(who,family?familyRound:d,item(),{
    context:family?'가족 참여':'편지 분류 · '+levels[level],options:deck.map(id=>describe([id])),practice:!!family,
    event:help?'hint':'answer',prompt:family?familyTask+' · '+prompt:prompt,
    response:(help?help+' / ':'')+describe(chosen),solution,correct,assisted:!!family
  });
}

function save(){
  if(!write(key,{level,drafts})){
    canSave=false;el('voice').textContent='지금은 이 화면에서만 이어갈 수 있어요.';
  }
}
function showLamp(value){
  color=['gold','mint'].includes(value)?value:'';
  document.documentElement.dataset.postLamp=color;
  window.dispatchEvent(new CustomEvent('moon-post-lamp',{detail:{who,color}}));
}
function loadLamp(){
  try{showLamp(localStorage.getItem(lampKey));}catch{showLamp(color);}
}
function stop(){
  stopNarration();
  el('voice').dataset.reading='no';
  if(canSave)el('voice').textContent='';
}
async function drawFriend(){
  const canvas=el('courier');
  if(!canvas)return;
  const pose=family||d.phase===5?frame.wave:d.solved?frame.jump:frame.front;
  try{
    const images=await sheets(who);
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,236,220);
    stamp(ctx,images,who,readPick(who)??0,118,212,208,pose);
  }catch{canvas.hidden=true;}
}
function next(phase){
  // Phase 5 is the decorating screen, shared by both endings.
  Object.assign(d,blank(d.turn),{phase,extraDone:phase===5&&d.phase===4});
  save();render();
}
function switchLevel(value){
  level=value;d=drafts[level];family='';secret=[];
  el('level').textContent=levels[level]+' ▾';
  el('level').setAttribute('aria-label',levels[level]+', 난이도 바꾸기');
  for(const b of el('levels').querySelectorAll('button:not([value=close])')){
    b.setAttribute('aria-pressed',String(b.value===level));
  }
  save();render();
}
function render(){
  stop();
  const end=d.phase===5&&!family, pass=family==='pass';
  let question,label,body;
  el('hint').hidden=end||!!family||d.solved;
  if(end){
    label='달빛 우체국 · 배달 완료';
    question=color?'등불을 밝혔어!':'등불은 어떤 빛이 좋을까?';
    body=`<div class="lampChoices">${['gold','mint'].map((value,i)=>
      `<button data-act="${value}" aria-pressed="${color===value}">${lamp(value)}${i?'민트빛':'금빛'}</button>`).join('')}</div>
      <p id="sortTip" role="status">${color?'언제든 불빛을 바꿀 수 있어.':'원하는 등불을 눌러 봐.'}</p>
      <div class="sortMoves">${button('문제 내기','make')}${button('다시 놀기','reset')+(d.extraDone?'':button('더 해보기','extra'))}</div>
      <a class="gold" href="../village/?who=${who}">마을로 가기</a>`;
  }else if(pass){
    label='우리 가족의 규칙';question='가족에게 규칙을 알려 줘.';
    body=`<p id="sortTip">번호는 비밀이야. 말이나 몸짓으로 설명해 봐.</p>
      ${button('가족에게 건네기','guess','gold')}
      <div class="sortMoves">${button('다시 고르기','make')}${button('우체국으로','return')}</div>`;
  }else{
    const hard=level==='hard';
    ruleID=stage(hard,d.phase);rule=rules[ruleID];
    const make=family==='make';
    if(family){
      deck=cards(false,0,d.turn+(make?0:2));chosen=new Set();
      label=make?'우리 가족의 규칙':'가족이 풀 차례';
      question=make?'나만의 규칙으로 편지를 골라 봐.':'들은 규칙에 맞는 편지를 찾아 줘.';
    }else{
      deck=cards(hard,d.phase,d.turn);
      chosen=new Set(d.chosen.filter(id=>deck.includes(id)));
      label=d.phase<3?'바뀐 배달 규칙 · '+(d.phase+1)+' / 3':'더 해보기 · '+(d.phase-2)+' / 2';
      question=rule.question;
    }
    if(family||!d.solved)showItem(family?familyRound:d,item().itemId);
    const bottle=['bottle','either'].includes(ruleID);
    const tip=family?(make?'한 통에서 세 통까지 몰래 골라 줘.':'편지 자리가 달라졌어.'):d.help?rule.hints[d.help-1]:'한 번 더 누르면 뺄 수 있어.';
    body=`<div id="mailGrid" class="slots-${deck.length}" role="group" aria-label="${bottle?'물병':'편지'}">
      ${deck.map((id,i)=>{
        const name=(id[0]==='p'?'분홍':'민트')+' '+(id[1]==='m'?'달':'별')+' '+(bottle?'물병':'편지');
        return `<button data-envelope="${id}" aria-label="${i+1}번 ${name}" aria-pressed="${chosen.has(id)}">
          ${shape(id,bottle)}<span>${i+1}번 · ${id[0]==='p'?'분홍':'민트'}</span></button>`;
      }).join('')}</div>
      <p id="sortTip" role="status">${tip}</p>
      <div class="sortMoves" id="sortActions">${family?button('우체국으로','return'):''}${button(make?'비밀로 하기':family?'함께 보기':bottle?'물병 담기':'편지 보내기','send','gold')}</div>`;
  }
  scene.innerHTML=`<div class="sortStory">
      <div class="sortLabel">${label}</div>
      <div class="sortFriends">${lamp(color)}<canvas id="courier" width="236" height="220" aria-hidden="true"></canvas>${lamp(color)}</div>
      <h1 id="sortQuestion" tabindex="-1">${question}</h1>
    </div><div class="sortTray">${body}</div>`;
  drawFriend();
  if(!end&&!pass){
    if(d.solved&&!family)finish(false);
    else mark();
  }
  el('sortQuestion').focus({preventScroll:true});
}
function note(text,tone='hint'){
  el('sortTip').textContent=text;
  el('sortTip').className=tone;
}
function mark(){
  scene.querySelectorAll('[data-envelope]').forEach(b=>{
    b.setAttribute('aria-pressed',String(chosen.has(b.dataset.envelope)));
    b.classList.remove('inspect');
  });
  const send=scene.querySelector('[data-act="send"]');
  send.disabled=!chosen.size;
  if(!family){
    d.chosen=[...chosen];save();
    el('hint').querySelector('span').textContent=d.miss>=2||d.help>=2?'같이 보기':d.help?'다음 힌트':'힌트';
  }
}
function deliver(){
  if(!Element.prototype.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const target=el('courier').getBoundingClientRect();
  scene.querySelectorAll('[aria-pressed=true] svg').forEach((icon,i)=>{
    const pos=icon.getBoundingClientRect();
    const x=target.left+target.width/2-pos.left-pos.width/2;
    const y=target.top+target.height/2-pos.top-pos.height/2;
    const copy=icon.cloneNode(true);
    copy.classList.add('inFlight');
    Object.assign(copy.style,{left:pos.left+'px',top:pos.top+'px',width:pos.width+'px',height:pos.height+'px'});
    document.body.append(copy);
    const animation=copy.animate([
      {transform:'none',opacity:1},
      {transform:`translate(${x*.5}px,${y*.5-22}px) scale(.8)`,opacity:.94},
      {transform:`translate(${x}px,${y}px) scale(.2)`,opacity:0}
    ],{duration:470,delay:i*56,fill:'both',easing:'ease-out'});
    animation.onfinish=()=>copy.remove();
  });
}
function finish(animate){
  scene.querySelectorAll('[data-envelope]').forEach(b=>b.disabled=true);
  if(family){
    const same=secret.length===chosen.size&&secret.every(id=>chosen.has(id));
    const ids=secret.map(id=>deck.indexOf(id)+1).sort().join(', ');
    note(same?'같은 편지를 골랐어! 다른 말로도 알려 줄 수 있니?':`처음 고른 건 지금 자리로 ${ids}번이야. 차이를 찾아봐.`,same?'correct':'hint');
    el('sortActions').innerHTML=button('한 번 더','make')+button('우체국으로','return','gold');
    if(same)deliver();
    return;
  }
  if(!d.solved){d.solved=true;save();}
  scene.querySelector('.sortLabel').textContent=d.example?'함께 본 예시':d.help?'힌트를 보고 해결했어':d.miss?'고쳐서 해결했어':'배달 성공!';
  const last=d.phase===2||d.phase===4;
  note(rule.reason,'correct');
  el('hint').hidden=true;
  el('sortActions').innerHTML=button(last?'등불 꾸미기':'다음 배달','next','gold');
  if(animate){drawFriend();deliver();}
  el('sortActions').firstElementChild.focus({preventScroll:true});
}
function notify(){
  if(!chosen.size)return;
  if(family==='make'){
    logSort(null);
    if(chosen.size>3)return note('한 통은 남기고 골라 보자.');
    secret=[...chosen];family='pass';render();return;
  }
  if(family==='guess'){
    logSort(secret.length===chosen.size&&secret.every(id=>chosen.has(id)));
    return finish(false);
  }
  const wrong=[...chosen].find(id=>!rule.accepts(id));
  const missing=deck.some(id=>rule.accepts(id)&&!chosen.has(id));
  logSort(!wrong&&!missing);
  if(!wrong&&!missing)return finish(true);
  d.miss=Math.min(2,d.miss+1);
  mark();
  if(!wrong)return note('고른 건 모두 맞아. 빠진 게 또 있을까?');
  const n=deck.indexOf(wrong);
  scene.querySelectorAll('[data-envelope]')[n].classList.add('inspect');
  note(n+1+'번을 봐. '+rule.wrong(wrong));
}
scene.onclick=e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  stop();
  const id=b.dataset.envelope;
  if(id){
    if(chosen.has(id))chosen.delete(id);
    else{
      if(ruleID==='counter')chosen.clear();
      chosen.add(id);
    }
    mark();
    if(el('sortTip').className==='hint')note('고른 것들을 다시 살펴봐.','');
    return;
  }
  const act=b.dataset.act;
  if(act==='gold'||act==='mint'){
    try{localStorage.setItem(lampKey,act);}catch{canSave=false;}
    showLamp(act);render();
    if(!canSave)note('이 기기에서는 지금만 등불이 켜져 있어.');
    scene.querySelector('[data-act="'+act+'"]').focus({preventScroll:true});
  }else if(act==='send')notify();
  else if(act==='next')next(d.phase===2?5:d.phase+1);
  else if(act==='extra')next(3);
  else if(act==='reset'){
    d=drafts[level]=blank((d.turn+1)%10000);save();render();
  }else if(['make','guess','return'].includes(act)){
    if(act==='make')familyRound={};
    family=act==='return'?'':act;
    if(!family)secret=[];
    render();
  }
};
el('hint').onclick=()=>{
  if(family||d.solved||d.phase===5)return;
  stop();
  if(d.miss>=2||d.help>=2){
    logSort(null,'함께 보기 · 정답 예시');
    d.example=true;
    chosen=new Set(deck.filter(rule.accepts));
    mark();finish(true);return;
  }
  logSort(null,rule.hints[d.help]);
  note(rule.hints[d.help++]);mark();
};
el('speak').onclick=()=>{
  if(el('voice').dataset.reading==='yes'){stop();return;}
  const tip=el('sortTip').textContent;
  const correction=tip.match(/^(\d+번을 봐\.) (.+)$/u);
  const parts=[el('sortQuestion').textContent,...(correction?correction.slice(1):[tip])];
  if(family!=='pass'&&el('mailGrid')?.querySelector('button:enabled')){
    for(const b of el('mailGrid').querySelectorAll('button')){
      const label=b.getAttribute('aria-label'),split=label.indexOf(' ');
      parts.push(label.slice(0,split),label.slice(split+1));
    }
  }
  speakNarration(parts,{onStatus:text=>{
    el('voice').textContent=text.includes('없어요')?'함께 읽어 주세요.':text;
    el('voice').dataset.reading=text&&!text.includes('없어요')?'yes':'no';
  }});
};
el('level').onclick=()=>{
  stop();
  suggest(el('levels'),who,Object.keys(levels).map(id=>sortItem(id,2)));
  el('levels').returnValue='';el('levels').showModal();
};
el('levels').onclose=()=>{
  const id=el('levels').returnValue;
  if(id!==level&&Object.hasOwn(levels,id))switchLevel(id);
};
function refresh(){
  const current=learner();
  if(current!==who)location.replace('./?mission=sort&who='+current);
  else if(canSave&&JSON.stringify(read(key))!==JSON.stringify({level,drafts}))location.reload();
  else{loadLamp();drawFriend();}
}
window.addEventListener('storage',event=>{
  if(event.key===LEARNER_KEY||event.key===key)refresh();
  if(event.key===selectionKey(who))drawFriend();
  if(event.key===lampKey){loadLamp();render();}
});
window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});

el('post').classList.add('sorting');
el('levels-title').textContent='어떻게 찾아볼까?';
el('levels').querySelector('[value=easy]').innerHTML='그림 찾기<small>색과 도장으로 분류해요.</small>';
el('levels').querySelector('[value=hard]').innerHTML='두 조건<small>두 가지 단서를 함께 살펴요.</small>';
loadLamp();
switchLevel(level);
