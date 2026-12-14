import {activityNames,firstVariant,summaries} from '../activity-names.js?v=63';
import {houses,levels,schoolDay} from '../rules.js?v=61';
import {loadBook} from '../save.js?v=61';
import {learner,selectLearner,LEARNERS,LEARNER_KEY} from '../../platform/learner.js';
import {recordTrace,readAll,sessionId,storyFields} from '../../platform/trace.js?v=62';
import {speakNarration,stopNarration} from '../../platform/narration.js';
import {chapters,getChapter,getTask,subjectOf,itemId,free,solutions,limit,ready,accepts,select,blank,describe,feedback,scope,restore,variantFor,fresh,finish} from './engine.js?v=62';

const app=document.querySelector('#story'),notice=document.querySelector('#notice');
const query=new URLSearchParams(location.search);
if(['tae','se'].includes(query.get('who')))selectLearner(query.get('who'));
const who=learner(),kid=LEARNERS[who].name;
const cache=new Map(),gradeKey='mv-season-grade:'+who;
const nameOf=i=>houses[i][1],keyOf=i=>houses[i][0],position=k=>houses.findIndex(h=>h[0]===k);
const url=(n,i)=>'#'+n+(i==null?'':'/'+keyOf(i));
const title='마법마을 이야기책',town='../../village/?who='+who;
let active=null,day=schoolDay(),voice=0,reading=false,family=null,view=0;
notice.onclick=()=>notice.hidden=true;
function warn(s){notice.textContent=s+'  ×';notice.hidden=false}
function load(key){
 try{return JSON.parse(cache.get(key)??localStorage.getItem(key))}
 catch{return null}
}
function store(key,value){
 const raw=JSON.stringify(value);
 try{localStorage.setItem(key,raw);cache.delete(key)}
 catch{cache.set(key,raw);warn('저장 공간이 부족해. 이 창을 닫으면 새로 한 일이 사라질 수 있어.')}
}
const storedGrade=load(gradeKey);
let grade=['0','1','2'].includes(query.get('grade'))?Number(query.get('grade')):
 [0,1,2].includes(storedGrade)?storedGrade:loadBook(who).grade;
if(location.search)history.replaceState(null,'',location.pathname+location.hash);
store(gradeKey,grade);
const first=(i)=>'../?who='+who+'&grade='+grade+'#'+(i==null?'home':keyOf(i));
function state(n,i){return restore(load(scope(who,grade,n,i)),n,i,grade)}
function save(){const {n,i,s}=active;store(scope(who,grade,n,i),{...s,version:1})}
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const pic=code=>`<img src="../art/${code}.png" alt="">`;
const icon=x=>x.startsWith('@')?pic(x.slice(1)):`<span class="icon${[...x].length>3?' wide':''}" aria-hidden="true">${esc(x)}</span>`;
const btn=(action,text,id='',cls='',extra='')=>`<button type="button" data-do="${action}" data-i="${id}" class="${cls}" ${extra}>${text}</button>`;
const link=(href,text,cls='nav')=>`<a class="${cls}" href="${href}">${text}</a>`;
const badge=(n,i)=>{
 const s=state(n,i);
 if(s.run&&!s.run.solved)return '이어서';
 if(s.review?.due<=day)return '복습';
 return s.done?'완료':'';
};
const doneCount=n=>houses.filter((_,i)=>state(n,i).done).length;
const action=(n,i)=>activityNames[n-1][i][n===1?firstVariant(loadBook(who).journeys[grade],i):variantFor(state(n,i),day)];
const host=(i,pose='ready')=>`<img class="helper" src="../../early/icons/${houses[i][3]}-${pose}.png" alt="">`;
const art=['','post','closet','harbor','library','garden','academy'];
const tools=()=>`<nav class="grade" aria-label="놀이 단계">${levels.map((s,i)=>btn('grade',s,i,'','aria-pressed="'+(i===grade)+'"')).join('')}</nav>`;
const head=(back,caption,right=tools())=>`<header>${back}<b>${caption}</b>${right}</header>`;
const footer=()=>`<footer>${link(town,'마을로','')}${link('../../review/?who='+who,'보호자 기록','')}</footer>`;
const dots=k=>`<span class="dots" aria-label="6곳 중 ${k}곳 완료">${houses.map((_,i)=>`<i class="${i<k?'lit':''}"></i>`).join('')}</span>`;
const cover=(n,h,p)=>`<div class="cover hue${n}"><div><small>${n? n+'장 · '+levels[grade]:kid+'의 모험'}</small><h1>${h}</h1><p>${p}</p></div>${pic(art[n]||'c-whale')}</div>`;
function book(){
 const firstState=loadBook(who).journeys[grade];
 const list=[{number:1,title:'일곱 번째 초대장'},...chapters];
 const options=[];
 for(const {number:n,missions} of chapters)missions.forEach((_,i)=>{
  const s=state(n,i);
  if(s.run&&!s.run.solved)options.unshift([n,i,'이어서']);
  else if(s.review?.due<=day)options.push([n,i,'복습하기']);
 });
 const target=options[0];
 app.innerHTML=head(link(town,'‹ 마을'),title)+
  cover(0,'이야기 놀이 고르기','이야기마다 놀이가 여섯 개씩 있어. 해 보고 싶은 걸 먼저 골라 봐.')+
  (target?link(url(target[0],target[1]),target[2]+' · '+action(target[0],target[1])+' ›','continue'):'')+
  `<div class="shelf">${list.map(({number:n,title})=>{
   const k=n===1?firstState.done.length:doneCount(n);
   return link(n===1?first():url(n),`${pic(art[n])}<span><small>${n}장 · ${k===6?'모두 완료':k+' / 6곳'}</small><strong>${title}</strong><span class="summary">${summaries[n-1]}</span>${dots(k)}</span>`,'tile hue'+n);
  }).join('')}</div>`+link('#album','내 작품과 선택 보기 ›','ribbon')+footer();
}
function chapterView(ch){
 const n=ch.number,count=doneCount(n);
 app.innerHTML=head(link('#book','‹ 이야기 목록'),n+'장',tools())+
 cover(n,ch.title,count===6?ch.outro:ch.intro)+
 `<div class="buildings">${ch.missions.map((m,i)=>{
   const b=badge(n,i);
   return link(url(n,i),`<span class="tag">${b||'0'+(i+1)}</span><span class="house-art">${pic(keyOf(i))}${host(i)}</span><small>${nameOf(i)}</small><strong>${action(n,i)}</strong>`,'building'+(b?' visited':''));
 }).join('')}</div><nav class="pair">${link('#album/'+n,'작품 보기 · '+count+'/6')}${n<6?link(url(n+1),(n+1)+'장 보기 ›','nav go'):link('#album','모두 전시하기 ›','nav go')}</nav>`+footer();
}
function houseView(i){
 app.innerHTML=head(link(town,'‹ 마을'),nameOf(i))+cover(0,nameOf(i),'여기서 할 수 있는 놀이 여섯 가지야.')+
 `<div class="shelf">${[1,2,3,4,5,6].map(n=>link(n===1?first(i):url(n,i),pic(art[n])+`<span><small>${n}장 · ${n===1?'일곱 번째 초대장':getChapter(n).title}</small><strong>${action(n,i)}</strong>${n>1?badge(n,i):''}</span>`,'tile hue'+n)).join('')}</div>`+
 link('#book','여섯 이야기 보기 ›','ribbon')+footer();
}
const card=o=>`${icon(o.icon)}<span class="words">${esc(o.label)}${o.detail?`<small>${esc(o.detail)}</small>`:''}</span>`;
const scene=list=>list?`<div class="samples">${list.map(o=>'<div>'+card(o)+'</div>').join('')}</div>`:'';
const rightText=(t,p)=>t.outcomes?.[p.at(-1)]||t.explain;
function keepsake(t,p){
 let row=p.map((x,i)=>t.mode==='assign'?t.options[i]:t.options[x]);
 if(t.mirror)row=row.concat(row.slice().reverse());
 return `<div class="keepsake${t.splitAt?' duo':''}" style="--half:${t.splitAt||1}">${row.map((o,i)=>`<span ${t.splitAt===i?'class="split"':''}>${icon(o.icon)}<small>${esc(t.mode==='assign'?o.label+' → '+t.bins[p[i]]:o.label)}</small></span>`).join('')}</div>`;
}
// Saved scores never unlock content. Imported selections can be displayed
// using trusted, local captions without overwriting a local run or award.
async function album(filter,token){
 const nav=head(link(filter?url(filter):'#book','‹ 돌아가기'),'나의 전시',tools());
 app.innerHTML=nav+'<p>작품을 꺼내고 있어…</p>';
 let rows=[];
 try{rows=await readAll(who)}catch{warn('이 기기에 남은 작품만 펼쳤어.')}
 if(view!==token||learner()!==who)return;
 const art=new Map();
 function add(n,i,v,p){
  const t=getTask(n,i,grade,v),key=n+'/'+i+'/'+v+'/'+p.join();
  if(!accepts(t,p)||art.has(key))return;
  art.set(key,`<article><small>${n}장 · ${nameOf(i)}${v?' · 다른 장면':''}</small><h3>${esc(t.product)}</h3>${keepsake(t,p)}<p>${esc(rightText(t,p))}</p>${link(url(n,i),'다시 만나기 ›','')}</article>`);
 }
 for(const {number:n} of chapters)if(!filter||filter===n)houses.forEach((_,i)=>{
   for(const k of state(n,i).keeps.slice().reverse())add(n,i,k.v,k.p);
 });
 for(const r of rows){
   const f=storyFields(r);
   if(f&&f.g===grade&&(!filter||f.n===filter)&&r.selection&&r.correct!==false)add(f.n,f.i,f.v,r.selection);
 }
 app.innerHTML=nav+cover(0,filter?getChapter(filter).title:'작품이 모인 물가',art.size?levels[grade]+'에서 간직한 작품과 선택이야.':'부탁을 하나 들어주면 여기에 네 작품이 남아.')+
  (!filter?link('../?who='+who+'&grade='+grade+'#finale','첫 축제의 등불과 깃발 보기 ›','ribbon'):'')+
  '<div class="exhibit">'+[...art.values()].join('')+'</div>'+link('#book','이야기 목록으로','nav');
}
function start(n,i){
 const s=state(n,i),v=variantFor(s,day),t=getTask(n,i,grade,v);
 if(!s.run||s.run.v!==v)s.run=fresh(t,v,sessionId());
 active={n,i,s,t,ch:getChapter(n)};
 save();render();
}

function instructions(t,p){
 if(t.mode==='assign')return '카드를 누를 때마다 바뀌어. '+t.bins.join(' · ');
 if(t.mode==='pick')return solutions(t).every(a=>a.length===1)?'한 장을 골라 줘.':'맞는 카드를 모두 골라 줘. 다시 누르면 빠져.';
 if(t.mode==='choose')return '마음에 드는 걸 하나 골라 봐.';
 if(t.splitAt&&p.length===t.splitAt)return '둘째 작품 차례야. 짝에게 건네거나 계속 꾸며 봐.';
 if(t.mode==='order')return '순서대로 눌러 줘. 다시 누르면 빠져.';
 return t.mode==='design'?'마음대로 채워 봐. 같은 무늬를 써도 좋아.':'같은 카드를 여러 번 써도 돼.';
}
function tray(t,p){
 if(!['order','build','design'].includes(t.mode))return '';
 const slots=Array.from({length:limit(t)},(_,i)=>{
  const o=t.options[p[i]];
  return `<span class="slot${t.splitAt===i?' split':''}"><small>${esc(t.slots?.[i]||(i+1)+'칸')}</small>${o?icon(o.icon)+'<b>'+esc(o.label)+'</b>':'<b>＋</b>'}</span>`;
 });
 return `<div class="tray">${slots.join('')}</div>${t.values&&t.unordered?'<p class="sum">지금까지 '+p.reduce((s,i)=>s+t.values[i],0)+esc(t.unit)+'</p>':''}`;
}
function choices(t,r){
 return `<div class="options">${r.order.map(i=>{
  const assigned=t.mode==='assign',x=assigned?r.p[i]:r.p.indexOf(i),lit=x>=0;
  const mark=assigned?(lit?t.bins[x]:'어디에?'):lit?(t.mode==='order'?x+1:
    ['build','design'].includes(t.mode)?'×'+r.p.filter(k=>k===i).length:'✓'):'';
  return btn('pick',card(t.options[i])+(mark?`<em>${esc(mark)}</em>`:''),i,assigned?'bin':'','aria-pressed="'+lit+'"');
 }).join('')}</div>`;
}
const words=o=>[o.label,o.detail].filter(Boolean).join('. ');
function log(event,correct,trigger=''){
 const {s,n,i,ch,t}=active,r=s.run,m=ch.missions[i],hint=event==='hint';
 const movement=free(t)?'자유 선택':solutions(t).map(a=>describe(t,a)).join(' 또는 ');
 recordTrace({who,source:'season',subject:subjectOf(m),skill:m.title,itemId:itemId(n,i,grade,r.v,t),
  session:r.session,shownAt:r.shownAt,event,trigger,attempt:r.tries+(hint?0:1),practice:true,b:null,c:0,assisted:r.hinted||r.tries>0,
  correct:hint||free(t)?null:correct,reason:r.v?'apply':'',prompt:t.prompt,
  context:[ch.title,nameOf(i),levels[grade],t.clue,...(t.scene||[]).map(words),hint?(trigger==='auto'?feedback(t,r.p):t.hint):''].filter(Boolean).join(' / '),
  response:hint?'':describe(t,r.p),selection:hint?null:r.p,solution:movement,options:r.order.map(k=>words(t.options[k]))});
}
function familyView(t,r){
 const goal=t.familyPicks[r.p[0]],matches=goal.length===family.p.length&&goal.every(x=>family.p.includes(x));
 return `<div class="paper"><h2>짝에게 건네줘</h2><p>우체부가 낸 규칙은 “${esc(t.options[r.p[0]].label)}”야.</p>
 <div class="options">${t.scene.map((o,i)=>btn('pairPick',card(o),i,'','aria-pressed="'+family.p.includes(i)+'"')).join('')}</div>
 <p class="tip" role="status">${!family.ask?'규칙에 맞는 걸 모두 골라 봐.':matches?'우체부와 같은 편지를 골랐어!':'도장과 물건을 한 번 더 살펴볼까?'}</p>
 <div class="controls">${btn('pairEnd','혼자 보기')}${btn('pairCheck','함께 확인',0,'go')}</div></div>`;
}
function render(){
 const {n,i,t,s,ch}=active,r=s.run,p=r.p;
 const top=head(link(url(n),'‹ '+n+'장'),nameOf(i)+' · '+levels[grade],family?'':btn('say','듣기'));
 const prompt=`<div class="ask">${host(i,r.solved?'glad':r.notice?'think':'ready')}<div><small>${esc(ch.missions[i].title)}${r.v?' · 복습':''}</small><h2>${esc(t.prompt)}</h2></div></div>`;
 let body;
 if(family)body=familyView(t,r);
 else if(r.solved){
  const j=houses.map((_,k)=>(i+k+1)%6).find(k=>!state(n,k).done||state(n,k).review?.due<=day);
  const next=j==null?link('#album/'+n,'작품 보기 ›','nav go'):link(url(n,j),action(n,j)+' ›','nav go');
  body=`<div class="paper result" data-solved>${prompt}<div class="gift"><small>${esc(t.product)}</small>${keepsake(t,p)}</div>
  <p class="answer" role="status">${esc(rightText(t,p))}</p>${t.outcomes?'<p>'+esc(t.explain)+'</p>':''}
  ${t.familyPicks?btn('pair','짝에게 규칙 내기'):''}
  ${j==null?'<p class="last">'+esc(ch.outro)+'</p>':''}</div>
  <div class="controls">${btn('again',free(t)?'다시 만들기':'한 번 더')}${next}</div>
  ${j==null&&n<6?link(url(n+1),(n+1)+'장 · '+summaries[n]+' ›','ribbon'):''}`;
 }else{
  const err=r.notice==='wrong',help=r.notice==='hint';
  const tip=err?feedback(t,p):help?t.hint:r.notice==='full'?'자리가 꽉 찼어. 한 칸 빼고 바꿔 봐.':instructions(t,p);
  const undo=['build','design','order'].includes(t.mode);
  body=`<div class="paper">${prompt}<p class="clue">${esc(t.clue)}</p>${scene(t.scene)}
  ${t.listen?btn('english','영어로 듣기',0,'english'):''}
  <p class="tip ${err||help?'help':''}" role="status">${esc(tip)}</p>
  ${tray(t,p)}${choices(t,r)}
  </div>
  <div class="controls">${btn('clear','비우기')}${undo?btn('undo','한 칸 빼기',0,'',p.length?'':'disabled'):''}
  ${btn('hint','도움')}${btn('check',free(t)?'완성':'확인',0,'go',ready(t,p)?'':'disabled')}</div>`;
 }
 app.innerHTML=`<section class="play" data-task="${n}-${i}" data-v="${r.v}">${top}${body}</section>`;
}
function stop(){
 voice++;reading=false;stopNarration();
 for(const [id,caption] of [['say','듣기'],['english','영어로 듣기']]){
  const b=app.querySelector('[data-do="'+id+'"]');if(b)b.textContent=caption;
 }
}
function narrate(b,en){
 if(reading){stop();return}
 const {s,t}=active,r=s.run,id=++voice;
 const parts=en?[{lang:'en',text:t.listen}]:r.solved?[t.prompt,t.product,rightText(t,r.p)]:
  [t.prompt,t.clue,...(t.scene||[]).map(words),app.querySelector('.tip').textContent,...r.order.map(i=>words(t.options[i]))];
 b.textContent='멈춤';reading=true;
 speakNarration(parts,{slow:en,onStatus:s=>{if(id===voice&&s.includes('없어요'))warn('소리를 들을 수 없어. 그림과 글을 봐 줘.')}})
  .catch(()=>{if(id===voice)warn('소리 대신 카드의 그림과 글을 봐 줘.')}).finally(()=>{if(id===voice)stop()});
}
function route(){
 stop();active=null;family=null;day=schoolDay();const token=++view;
 if(learner()!==who){location.replace('../../village/');return}
 const hash=location.hash.slice(1),m=/^([2-6])(?:\/([a-z]+))?$/.exec(hash);
 const i=position(m?.[2]),n=Number(m?.[1]);
 if(m&&i!==-1)start(n,i);
 else if(m)chapterView(getChapter(n));
 else if(/^house-[a-z]+$/.test(hash)&&position(hash.slice(6))!==-1)houseView(position(hash.slice(6)));
 else if(/^album(?:\/[2-6])?$/.test(hash))void album(Number(hash.split('/')[1])||0,token);
 else book();
 document.title=(active?active.ch.missions[i].title:m?getChapter(n).title:title)+' · 마법마을';
 window.scrollTo(0,0);
 const h=app.querySelector('h1,h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
}
app.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');
 if(!b||!b.isConnected||b.disabled)return;
 if(learner()!==who)return route();
 const a=b.dataset.do,k=Number(b.dataset.i);
 if(a==='grade'){grade=k;store(gradeKey,grade);route();return}
 if(!active)return;
 if(a==='say'||a==='english')return narrate(b,a==='english');
 stop();
 const {s,t}=active,r=s.run;
 if(family){
  if(a==='pairPick'){family.p=family.p.includes(k)?family.p.filter(i=>i!==k):family.p.concat(k);family.ask=false}
  if(a==='pairCheck')family.ask=true;
  if(a==='pairEnd')family=null;
  return render();
 }
 if(r.solved){
  if(a==='pair'&&t.familyPicks){family={p:[],ask:false};render();return}
  if(a!=='again')return;
  s.run=fresh(t,r.v,sessionId());save();render();window.scrollTo(0,0);return;
 }
 r.notice='';
 if(a==='pick'){
  const next=select(t,r.p,k);if(next===r.p)r.notice='full';r.p=next;
 }else if(a==='clear')r.p=blank(t);
 else if(a==='undo')r.p.pop();
 else if(a==='hint'){r.hinted=true;r.notice='hint';log('hint',null,'request')}
 else if(a==='check'&&ready(t,r.p)){
  const ok=accepts(t,r.p);
  log(r.tries?'retry':'answer',ok);
  if(ok)finish(s,t);
  else{
   r.tries++;r.hinted=true;r.notice='wrong';r.shownAt=Date.now();
   log('hint',null,'auto');
  }
 }
 save();render();
 if(r.solved){window.scrollTo(0,0);app.querySelector('[data-solved] .answer')?.scrollIntoView({block:'nearest'})}
 else if(r.notice)app.querySelector('.tip')?.scrollIntoView({block:'nearest'});
 else app.querySelector('[data-do="'+a+'"][data-i="'+b.dataset.i+'"]')?.focus({preventScroll:true});
});
addEventListener('hashchange',route);
addEventListener('pagehide',stop);
addEventListener('pageshow',e=>{if(e.persisted)route()});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(family){family=null;render()}else location.hash=active?url(active.n):'#book'}});
addEventListener('storage',e=>{
 if(e.key===null||e.key===LEARNER_KEY||e.key?.startsWith('mv-season-v1:'+who+':'))route();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(day!==schoolDay()||learner()!==who)route()});
route();
