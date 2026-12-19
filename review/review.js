import {learner} from '../platform/learner.js';
import {preview,mergeArtwork} from './import.js?v=62';
import {readAll,ability,addArchiveRows,activityKind} from '../platform/trace.js?v=62';

const $=id=>document.getElementById(id);
const names={tae:'태희',se:'세희'};
const sources={season:'마을 이야기 2~6장',festival:'물가의 축제',school:'배움터',early:'배움 나무',garden:'단위 정원',post:'달빛 우체국',practice:'보충 연습'};
const subjects={science:'과학',math:'수학',korean:'국어',english:'영어',life:'통합생활',hanja:'한자'};
const modes={season:'이야기 놀이',festival:'일곱 번째 초대장',practice:'문제 모음',lesson:'가지 학습',review:'간격 복습',fit:'맞춤 모험'};
const reasons={fit:'난이도에 맞춘 문제',support:'쉬운 문제로 다시 접근',apply:'같은 개념의 다른 문제',revisit:'다른 날 다시 확인'};
const hintType=e=>e.trigger==='auto'?'오답 후 자동 힌트':e.trigger==='request'?'직접 누른 힌트':'힌트';
const kinds={answer:'첫 풀이',retry:'다시 풀기',hint:'힌트'};
const lookup=(obj,key)=>Object.hasOwn(obj,key)?obj[key]:String(key||'기타');
const params=new URLSearchParams(location.search);
const active=()=>learner()==='se'?'se':'tae';
const initial=params.get('who');
let who=Object.hasOwn(names,initial)?initial:active();
if(params.get('from')==='early') $('back').href='../early/#map';
const count=n=>n.toLocaleString('ko-KR');
const fixed=n=>Number.isFinite(n)?n.toFixed(2):'—';
const pct=n=>Number.isFinite(n)?Math.round(100*n)+'%':'—';
const stamp=t=>{
  if(!Number.isFinite(t))return '';
  const d=new Date(t+9*3600000);
  return Number.isFinite(+d)?d.toISOString().slice(0,19).replace('T',' '):'';
};
const day=e=>stamp(e.at).slice(0,10);
const creation=e=>activityKind(e)==='creation';
const choice=e=>activityKind(e)==='choice';
const activityLabel=e=>choice(e)?'이야기 선택':e.source==='post'?'가족 출제':e.source==='season'?'작품 만들기':'깃발 만들기';
const practice=e=>!activityKind(e)&&(e.source==='practice'||e.practice===true);
const helped=e=>!activityKind(e)&&(e.event==='hint'||e.assisted===true);
const counted=e=>!e.duplicateEvidence&&!e.reference&&e.event==='answer'&&!!e.independent&&!helped(e)&&!practice(e)&&typeof e.correct==='boolean';
const outcome=e=>activityKind(e)?activityLabel(e):e.event==='hint'?hintType(e):e.correct===true?'정답':e.correct===false?'오답':'미판정';
const duration=e=>Number.isFinite(e.ms)&&e.ms>=0?(e.ms/1000).toFixed(1)+'초':'—';
const match={
  wrong:e=>outcome(e)==='오답',correct:e=>outcome(e)==='정답',help:helped,
  hint:e=>e.event==='hint',automatic:e=>e.trigger==='auto',requested:e=>e.trigger==='request',retry:e=>e.event==='retry'&&!activityKind(e),independent:counted,practice,creation,choice
};
const controls=['source','subject','result','query','from','to'];
let all=[],rows=[],page=0,request=0,ready=false;
const pageSize=18;
function el(tag,text,cls){
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
function options(id,list){
  const select=$(id),old=select.value;
  const seen=new Set([...Object.keys(list),...all.map(e=>e[id]).filter(v=>typeof v==='string'&&v)]);
  select.replaceChildren(new Option(id==='source'?'모든 자료':'모든 과목',''));
  for(const val of seen)select.add(new Option(lookup(list,val),val));
  select.value=seen.has(old)?old:'';
}
function measures(){
  // Keep scales separate. Only genuine attempts are counted as evidence.
  const groups=new Map();
  for(const e of all){
    if(activityKind(e)||practice(e)||e.reference||!e.subject||!e.source)continue;
    const key=JSON.stringify([e.source,e.subject]);
    if(!groups.has(key))groups.set(key,{source:e.source,subject:e.subject,theta:null,n:0});
    const g=groups.get(key);
    if(counted(e))g.n++;
    if(g.theta===null&&Number.isFinite(e.thetaAfter))g.theta=e.thetaAfter;
  }
  const box=$('models');
  box.replaceChildren();
  for(const g of groups.values()){
    let m=g;
    if(g.source!=='school'){
      try{m=ability(who,g.source,g.subject)||{}}catch{m={}}
    }
    const item=el('div',undefined,'model');
    item.append(el('b',lookup(sources,g.source)+' · '+lookup(subjects,g.subject)));
    const enough=Number.isFinite(m.theta)&&(g.source==='school'||m.n>0);
    item.append(el('strong',enough?'θ '+fixed(m.theta):'추정 전'));
    const note=g.source==='school'?'배움터의 최근 기록값':(Number.isFinite(m.n)?'반영 '+count(m.n)+'건':'자료 확인 필요');
    item.append(el('small',note+(enough&&Number.isFinite(m.uncertainty)?' · 불확실성 '+fixed(m.uncertainty):'')));
    box.append(item);
  }
  if(!box.childElementCount)box.append(el('p','아직 추정에 사용할 자료가 없습니다.'));
}
// Calendar days in Korea. Keep the summary independent of filters on the detailed log.
function renderWeek(events){
 const box=$('week'),now=Date.now(),end=day({at:now}),start=day({at:now-6*86400000});
 const week=events.filter(e=>day(e)>=start&&day(e)<=end&&!e.reference&&!e.duplicateEvidence);
 const first=week.filter(counted);
 const exercises=week.filter(e=>e.event==='answer'&&practice(e)&&typeof e.correct==='boolean');
 const attempts=week.filter(e=>typeof e.correct==='boolean'&&['answer','retry'].includes(e.event));
 const dates=new Set(week.filter(e=>e.event!=='hint').map(day));
 const score=a=>a.filter(e=>e.correct).length+' / '+a.length;
 const heading=el('div',undefined,'section-top');
 heading.append(el('h2',names[who]+'의 최근 7일'),el('small',start.slice(5)+' ~ '+end.slice(5)));
 box.replaceChildren(heading);
 if(!week.length){
  box.append(el('p','최근 7일간 이 브라우저에 남은 기록이 없습니다. 다른 기기에서 풀었다면 그 기기에서 기록을 확인하거나 전체 JSON 파일을 가져오세요.'));
  return;
 }
 const grid=el('div',undefined,'weekgrid');
 for(const [label,value] of [['활동한 날',dates.size+'일'],['혼자 맞힌 첫 답',first.length?score(first):'기록 없음'],['별도 연습 정답',exercises.length?score(exercises):'기록 없음']]){
  const item=el('div');item.append(el('span',label),el('strong',value));grid.append(item);
 }
 box.append(grid,el('p','맞힌 수 / 처음 제출한 수입니다. 혼자 푼 첫 답은 난이도에 반영된 문항만 집계합니다. 이야기 2~6장은 별도 연습이며 작품과 선택은 채점하지 않습니다.','metric-note'));
 const groups=el('div',undefined,'weekgroups');
 for(const [subject,label] of Object.entries(subjects)){
  const a=first.filter(e=>e.subject===subject),b=exercises.filter(e=>e.subject===subject);
  if(!a.length&&!b.length)continue;
  const entry=el('div');entry.append(el('b',label),el('span',[a.length?'혼자 '+score(a):'',b.length?'연습 '+score(b):''].filter(Boolean).join('  ·  ')));groups.append(entry);
 }
 box.append(groups);
 const latest=new Map();
 for(const e of attempts){
  const id=JSON.stringify([e.source,e.subject,e.itemId]);
  const last=latest.get(id);
  if(!last||e.at>last.at||(e.at===last.at&&e.event==='retry'))latest.set(id,e);
 }
 const pending=[...latest.values()].filter(e=>!e.correct);
 if(pending.length){
  box.append(el('h3','다시 볼 문제 '+pending.length+'개'),el('p','최근 3개까지 표시합니다. 문제를 누르면 풀이 기록이 열립니다.','metric-note'));
  for(const e of pending.slice(0,3)){
   const button=el('button',lookup(subjects,e.subject)+' · '+(e.prompt||e.skill||e.itemId)+' ›','jump');
   button.onclick=()=>{
    reset();$('source').value=e.source;$('subject').value=e.subject;$('query').value=e.itemId;
    filter();$('list-title').scrollIntoView({block:'start'});
   };
   box.append(button);
  }
 }else if(attempts.length)box.append(el('p','최근 7일간 푼 문제 중 마지막 답이 틀린 문제는 없습니다.'));
}


function stats(){
  const empty=()=>({answer:0,correct:0,wrong:0,hints:0,retry:0,creation:0,choice:0});
  const sums=empty();
  const days=new Map();
  for(const e of rows){
    const d=day(e)||'날짜 없음';
    if(!days.has(d))days.set(d,empty());
    const activity=activityKind(e);
    for(const s of [sums,days.get(d)]){
      if(activity){s[activity]++;continue}
      if(e.event==='hint'){s.hints++;continue}
      s.answer++;
      if(e.correct===true)s.correct++;
      if(e.correct===false)s.wrong++;
      if(e.event==='retry')s.retry++;
    }
  }
  const tiles=[['답 제출',sums.answer],['정답',sums.correct],['오답',sums.wrong],['힌트',sums.hints]];
  if(sums.creation||sums.choice)tiles.push(['작품·출제',sums.creation],['이야기 선택',sums.choice]);
  $('stats').replaceChildren(...tiles.map(([name,n])=>{
    const tile=el('div',undefined,'stat');
    tile.append(el('strong',count(n)),el('span',name));
    return tile;
  }));
  $('daily').hidden=!days.size;
  $('days').replaceChildren();
  for(const [date,s] of days){
    const line=el('div',undefined,'day');
    line.append(el('b',date),el('span','제출 '+count(s.answer)+'건 (정답 '+count(s.correct)+' · 오답 '+count(s.wrong)+') · 힌트 '+count(s.hints)+' · 재풀이 '+count(s.retry)+(s.creation?' · 작품·출제 '+count(s.creation):'')+(s.choice?' · 이야기 선택 '+count(s.choice):'')));
    $('days').append(line);
  }
}
function expand(e){
  const panel=el('div',undefined,'detail'),dl=el('dl');
  function pair(label,val){dl.append(el('dt',label),el('dd',val==null||val===''?'—':val))}
  if(e.mode)pair('학습 방식',lookup(modes,e.mode));
  if(e.reason)pair('출제 이유',lookup(reasons,e.reason));
  const activity=activityKind(e);
  pair(activity?'활동':'문제',e.prompt);
  if(e.context)pair('지문·그림',e.context);
  if(e.options?.length)pair('보기 순서',e.options.join('  /  '));
  if(!activity&&e.attempt!=null)pair(e.source==='season'?'이번 놀이에서 제출':'누적 제출',e.attempt+'회');
  pair(activity?choice(e)?'나의 선택':'만든 내용':'내가 낸 답',e.response);
  if(!activity)pair('정답',e.solution);
  else if(e.solution)pair('활동 안내',e.solution);
  pair('개념',e.skill);
  pair(activity?'활동 번호':'문항 번호',e.itemId);
  pair('회차',e.session);
  pair('시작 시각',stamp(e.shownAt));
  pair('기록 시각',stamp(e.at));
  pair(activity?'활동 시간':'풀이 시간',duration(e));
  if(!activity&&!practice(e)){
    pair('문항 난이도 b',fixed(e.b));
    pair('추측률 c',pct(e.c));
    pair('예상 정답률',pct(e.expected));
    pair('추정값 θ',fixed(e.thetaBefore)+' → '+fixed(e.thetaAfter));
  }
  panel.append(dl);
  const reason=e.reference?'배움터 조회용 사본':e.duplicateEvidence?'이미 반영한 문항':practice(e)?'별도 연습':e.event==='hint'?'힌트 확인':e.event==='retry'?'다시 푼 답':helped(e)?'도움을 받은 답':'독립 풀이 아님';
  panel.append(el('p',activity?'정답이 없는 활동입니다. 답 제출 횟수와 난이도 추정에 넣지 않습니다.':counted(e)?'혼자 푼 첫 답입니다. 같은 자료와 과목 안에서 추정값을 살펴보세요.':reason+' · 난이도 추정에서 제외됩니다.','note'));
  const id=e.source==='early'&&String(e.itemId||'').match(/^([a-z]{2}-[a-z0-9-]+-[012]):([0-5])$/);
  if(id){
    const link=el('a',names[who]+'로 이 문제 연습하기 ›','practice');
    link.href='../early/?who='+who+'#try/'+id[1]+'/'+id[2];
    panel.append(link);
    if(active()!==who)panel.append(el('p','연습을 시작하면 놀이 중인 캐릭터도 '+names[who]+'로 바뀝니다.','note'));
  }
  return panel;
}
function record(e){
  const wrap=el('details',undefined,'record'),summary=el('summary'),body=el('div',undefined,'summary-text'),meta=el('div',undefined,'meta');
  const result=outcome(e),label=activityKind(e)?'ungraded':result==='정답'?'ok':result==='오답'?'wrong':'';
  const time=el('span',stamp(e.at)||'날짜 없음','time');
  meta.append(el('span',result,'badge '+label),el('span',lookup(sources,e.source)+' · '+lookup(subjects,e.subject)),time);
  if(e.reference)meta.append(el('span','다른 기기 · 조회용','badge'));
  if(!activityKind(e)&&e.event==='retry')meta.append(el('span','다시 풀기','badge'));
  if(e.event!=='hint'&&helped(e))meta.append(el('span','도움 받음','badge'));
  if(practice(e)&&e.source!=='practice')meta.append(el('span','별도 연습','badge'));
  body.append(meta,el('span',e.prompt||e.itemId||'문제 내용 없음','prompt'));
  summary.append(body);
  wrap.append(summary);
  wrap.addEventListener('toggle',()=>{if(wrap.open&&wrap.childElementCount===1)wrap.append(expand(e))});
  return wrap;
}
function showPage(focus=false){
  const max=Math.max(1,Math.ceil(rows.length/pageSize));
  page=Math.min(max-1,Math.max(page,0));
  const start=page*pageSize;
  $('history').replaceChildren(...rows.slice(start,start+pageSize).map(record));
  if(!rows.length){
    const msg=$('date-note').classList.contains('invalid')?'날짜 범위를 확인해 주세요.':
      all.length?'이 조건에 맞는 기록이 없습니다.':'아직 이 아이의 기록이 없습니다. 문제를 풀면 여기에 표시됩니다.';
    $('history').append(el('p',msg,'empty'));
  }
  $('total').textContent=count(rows.length)+'건 / 전체 '+count(all.length)+'건';
  $('page').textContent=(page+1)+' / '+max;
  $('prev').disabled=page===0;
  $('next').disabled=page>=max-1;
  document.querySelector('.pager').hidden=max===1;
  if(focus){$('list-title').tabIndex=-1;$('list-title').focus({preventScroll:true});$('list-title').scrollIntoView({block:'start'})}
}
function filter(){
  if(!ready)return;
  const [source,subject,result,q,from,to]=controls.map(id=>$(id).value);
  const query=q.trim().normalize().toLowerCase();
  const invalid=Boolean(from&&to&&from>to);
  $('date-note').classList.toggle('invalid',invalid);
  $('date-note').textContent=invalid?'종료일은 시작일보다 빠를 수 없습니다.':'한국 시간 기준 · 다시 푼 답은 제출에 포함하고 작품·출제와 이야기 선택은 따로 셉니다.';
  rows=invalid?[]:all.filter(e=>{
    if((source&&e.source!==source)||(subject&&e.subject!==subject))return false;
    if(result&&Object.hasOwn(match,result)&&!match[result](e))return false;
    if(from||to){const d=day(e);if(!d||(from&&d<from)||(to&&d>to))return false}
    return !query||[e.prompt,e.context,e.response,e.solution,e.skill,e.itemId,e.session].some(v=>String(v??'').normalize().toLowerCase().includes(query));
  });
  page=0;
  stats();showPage();
  $('csv').disabled=!rows.length;
  $('json').disabled=!all.length;
  $('export-note').textContent=names[who]+'의 전체 '+count(all.length)+'건 또는 조회 결과 '+count(rows.length)+'건을 저장합니다.';
}
function download(content,type,ext){
  const file=new Blob([content],{type});
  const url=URL.createObjectURL(file);
  const a=el('a');
  a.href=url;
  a.download='magic-village-'+who+'-'+stamp(Date.now()).slice(0,10)+'.'+ext;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function cell(v){
  let s=String(v??'');
  // Quoting alone does not neutralize spreadsheet formulas, including after hidden prefixes.
  if(typeof v==='string'&&/^(?:[\t\r\n]|[\s\p{Cc}\p{Cf}]*[=+\-@＝＋－＠])/u.test(s))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
}
function exportCsv(){
  const header=['아이','자료','과목','개념','문항 번호','회차','문제·활동','응답·작품·선택','정답·활동 안내','기록 종류','결과','도움','독립 풀이','별도 연습','시작 시각(KST)','기록 시각(KST)','풀이 시간(ms)','문항 난이도 b','추측률 c','이전 θ','이후 θ','예상 정답확률','기록 ID','학습 방식','출제 이유','지문·그림','보기 순서'];
  const values=rows.map(e=>[names[who],lookup(sources,e.source),lookup(subjects,e.subject),e.skill,e.itemId,e.session,e.prompt,e.response,e.solution,activityKind(e)?activityLabel(e):lookup(kinds,e.event),activityKind(e)?'채점 없음':outcome(e),helped(e),counted(e),practice(e),stamp(e.shownAt),stamp(e.at),e.ms,e.b,e.c,e.thetaBefore,e.thetaAfter,e.expected,e.id,e.mode?lookup(modes,e.mode):'',e.reason?lookup(reasons,e.reason):'',e.context,e.options?.join(' / ')]);
  download('\uFEFF'+[header,...values].map(a=>a.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8','csv');
}
function reset(){
  for(const id of controls)$(id).value='';
  filter();
}
async function load(profile){
  clearImport();
  const ticket=++request;
  who=profile;ready=false;all=[];rows=[];
  $('json').disabled=$('csv').disabled=true;
  $('status').hidden=false;
  $('status').textContent=names[who]+'의 기록을 불러오고 있습니다.';
  $('content').hidden=true; $('plan').hidden=true; $('plan').replaceChildren();
  for(const b of document.querySelectorAll('[data-who]'))b.setAttribute('aria-pressed',String(b.dataset.who===who));
  try{
    const events=await readAll(profile);
    if(ticket!==request)return;
    if(!Array.isArray(events))throw Error('Unavailable');
    all=events.filter(e=>e&&e.who===profile).sort((a,b)=>(Number(b.at)||0)-(Number(a.at)||0));
    options('source',sources);options('subject',subjects);
    renderWeek(all);measures();ready=true;filter();
    if(all.some(e=>e.source==='early'&&!practice(e))){
      import('./coach.js?v=66').then(({renderPlan})=>{
        if(ticket===request)renderPlan($('plan'),all,profile,names[profile]);
      }).catch(()=>{
        if(ticket===request){$('plan').textContent='다시 볼 가지를 불러오지 못했어요. 새로 고침을 눌러 주세요.';$('plan').hidden=false}
      });
    }else{
      const start=el('a','과목 고르기 ›','practice');
      start.href='../early/?who='+profile+'#home';
      $('plan').replaceChildren(el('h2',names[profile]+'의 첫 학습 목표'),
        el('p','배움 나무에서 관심 있는 과목을 골라 한 문제를 풀어 보세요. 첫 풀이 기록이 생기면 다음 목표를 보여 드립니다.'),start);
      $('plan').hidden=false;
    }
    $('status').hidden=true;$('content').hidden=false;
  }catch{
    if(ticket!==request)return;
    ready=false;
    $('status').textContent='이 브라우저에서 기록을 읽지 못했습니다. 저장 공간 사용이 허용되어 있는지 확인하고 새로 고침을 눌러 주세요.';
  }
}
for(const b of document.querySelectorAll('[data-who]'))b.onclick=()=>{
  if(b.dataset.who!==who){
    params.set('who',b.dataset.who);
    history.replaceState(null,'',location.pathname+'?'+params.toString()+location.hash);
    ready=false;reset();load(b.dataset.who);
  }
};
$('filters').addEventListener('input',filter);
$('reset').onclick=reset;
function refresh(){
 load(who);window.dispatchEvent(new Event('magic-sync-request'));
}
$('reload').onclick=refresh;
$('cloud-retry').onclick=refresh;
window.addEventListener('magic-trace-status',({detail})=>{
 const {state,at,received}=detail;
 $('delivery').dataset.state=state;
 $('cloud-link').hidden=state!=='local';
 $('cloud-retry').hidden=state==='local';
 $('cloud-retry').disabled=state==='syncing';
 const time=at?stamp(at).slice(5,16):'';
 const copy={
  local:['이 기기에 저장','가족 기기를 연결하면 다른 기기에서 푼 문제도 함께 볼 수 있습니다.'],
  syncing:['가족 기록 확인 중','저장된 기록을 먼저 보여 드립니다.'],
  synced:['가족 기록 동기화 완료',time+' (한국 시간) · 연결된 기기의 풀이 내역을 합쳤습니다.'],
  pending:['동기화 대기','기기에 남은 기록은 연결이 복구되면 다시 전송합니다.']
 }[state];
 if(!copy)return;
 $('cloud-title').textContent=copy[0];$('cloud-note').textContent=copy[1];
 if(received>0&&!pending)load(who);
});
$('prev').onclick=()=>{page--;showPage(true)};
$('next').onclick=()=>{page++;showPage(true)};
$('json').onclick=()=>{if(ready&&all.length)download(JSON.stringify(all,null,2),'application/json;charset=utf-8','json')};
$('csv').onclick=()=>{if(ready&&rows.length)exportCsv()};
let pending=null,fileRequest=0;
function clearImport(message=''){
  fileRequest++;pending=null;$('archive').value='';$('confirm').hidden=true;$('preview').textContent=message;
}
$('cancel-import').onclick=()=>clearImport();
$('archive').onchange=async()=>{
 const ticket=++fileRequest,profile=who;
 pending=null;$('confirm').hidden=true;$('preview').textContent='';
 const file=$('archive').files[0];if(!file||!ready)return;
 try{
  const raw=await file.text();
  if(ticket!==fileRequest||profile!==who)return;
  const info=preview(raw,profile,all);
  pending=info;
  const works=info.rows.filter(r=>r.artwork).length;
  $('preview').textContent=names[profile]+' · 총 '+count(info.total)+'건 중 새 기록 '+count(info.rows.length)+'건, 중복 '+count(info.skipped)+'건'+(info.references?' · 새 기록 중 배움터 조회용 '+count(info.references)+'건':'')+(works?' · 작품 정보 포함 '+count(works)+'건':'');
  $('add-records').textContent=names[profile]+'의 '+count(info.rows.length)+'건 추가';
  $('confirm').hidden=!info.rows.length;
 }catch(e){if(ticket===fileRequest)clearImport(e.message)}
};
$('add-records').onclick=async()=>{
 if(!ready||!pending||pending.who!==who)return;
 const info=pending;clearImport('기록을 추가하고 있습니다.');
 const buttons=document.querySelectorAll('#archive,#reload,[data-who]');
 for(const b of buttons)b.disabled=true;
 try{
  const added=await addArchiveRows(info.who,info.rows);
  const art=mergeArtwork(info.who,added);
  await load(info.who);window.dispatchEvent(new Event('magic-sync-request'));
  $('preview').textContent=names[who]+'의 새 기록 '+count(added.length)+'건을 추가했습니다.'+
    (!art.saved?' 기록은 보관했지만 작품을 전시할 저장 공간이 부족합니다.':
      art.changed?' 축제의 빈자리와 깃발 모음에 작품을 추가했습니다.':'');
 }catch(e){clearImport(e.message)}
 finally{for(const b of buttons)b.disabled=false}
};
window.addEventListener('pageshow',e=>{if(e.persisted)load(who)});
load(who);
