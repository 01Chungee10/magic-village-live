import {nodes,grades,subjectOf} from '../early/path.js?v=65';
import {beyond} from '../early/beyond.js';
import {observeStudy,checkins,isSupport,schoolDay} from '../platform/study.js?v=60';

function el(tag,text,cls){
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text!=null)node.textContent=text;
 return node;
}
// Keep retrieval criteria identical to the adaptive picker. A second exposure
// may count as retrieval even if it cannot count as fresh IRT evidence.
export function learningGoals(rows,who,now=Date.now()){
 const table=Object.create(null),misses=new Map(),solos=new Map(),corrected=new Map();
 let last=null;
 for(const row of rows.filter(r=>r.who===who&&r.source==='early'&&!r.practice&&!r.reference&&
     Number.isFinite(r.at)&&schoolDay(r.at)<=schoolDay(now)&&typeof r.correct==='boolean').sort((a,b)=>a.at-b.at)){
  const [key,slot,...rest]=String(row.itemId).split(':');
  if(rest.length||!Object.hasOwn(nodes,key)||! /^[0-5]$/.test(slot))continue;
  const token=row.session+'|'+row.itemId;
  if(row.event==='retry'&&row.correct&&row.session)corrected.set(token,row.at);
  if(row.event!=='answer')continue;
  last=key;
  observeStudy(table[row.itemId]??={},row);
  if(!row.correct||row.assisted)misses.set(row.itemId+'|'+row.at,row);
  else if(!isSupport(+slot)){
   if(!solos.has(key))solos.set(key,[]);
   solos.get(key).push(row);
  }
 }
 const plans=checkins(table,schoolDay(now)).map(x=>{
  const missed=misses.get(x.key+':'+x.slot+'|'+x.miss);
  const retried=corrected.get(missed.session+'|'+missed.itemId)>=missed.at;
  const proof=x.resolved?solos.get(x.key).find(r=>schoolDay(r.at)>=x.due&&r.itemId!==missed.itemId):null;
  return {...x,missed,retried,proof};
 });
 // For finished goals show the most recent achievement first.
 plans.sort((a,b)=>a.resolved&&b.resolved?b.proof.at-a.proof.at:0);
 return {plans,last};
}
const dateOf=t=>new Date(schoolDay(t)*86400000).toISOString().slice(0,10).replaceAll('-','.');
function familyTask(n){
 const family=el('div',null,'family');
 family.append(el('b','집에서 함께 해 보기'),el('span',beyond[n.p.id][n.g]));
 return family;
}
function evidence(row,label){
 const entry=el('div');
 entry.append(el('small',dateOf(row.at)+' · '+label),el('span',row.prompt||nodes[row.itemId.split(':')[0]].items[+row.itemId.split(':')[1]].q));
 return entry;
}
export function renderPlan(box,rows,who,name){
 const {plans,last}=learningGoals(rows,who);
 box.hidden=false;
 const title=el('div',null,'plan-heading');
 title.append(el('h2',name+'의 학습 목표'),el('span','배움 나무 · 전체 기간'));
 if(!plans.length){
  const start=el('a',last?'다음 문제 고르기 ›':'과목 고르기 ›','practice');
  start.href='../early/?who='+who+'#home';
  box.replaceChildren(title);
  if(last){
   const n=nodes[last];
   box.append(el('p','최근에 푼 ‘'+n.title+'’에서 어떻게 답을 찾았는지 아이가 말이나 그림으로 설명해 보도록 해 주세요.'),familyTask(n));
  }else box.append(el('p','관심 있는 과목에서 한 문제를 풀어 보세요. 답을 제출하면 다음 목표가 표시됩니다.'));
  box.append(start);return;
 }
 const totals=el('div',null,'plan-stats');
 const groups=[['오늘 다시 보기',plans.filter(x=>x.ready)],['내일 다시 보기',plans.filter(x=>!x.ready&&!x.resolved)],['다른 날 혼자 해결',plans.filter(x=>x.resolved)]];
 for(const [label,list] of groups){
  const tile=el('div');
  tile.append(el('span',label),el('b',list.length+'개'));totals.append(tile);
 }
 function card(x){
  const n=nodes[x.key],s=subjectOf(n.p);
  const c=el('article',null,'next-concept');
  const head=el('div',null,'concept-heading');
  const art=el('img');
  art.src='../early/icons/'+s.guide+'-'+(x.resolved?'glad':x.ready?'ready':'think')+'.png';
  art.alt='';art.loading='lazy';
  const label=el('div');
  label.append(el('small',s.name+' · '+grades[n.g]+' · '+(x.resolved?'혼자 해결':x.ready?'오늘':'내일')),el('h3',n.title));
  head.append(art,label);
  const {missed,retried,proof}=x;
  const intro=retried?'다시 풀어 맞혔어요.':missed.assisted?'힌트를 보며 연습했어요.':'처음에 답을 틀렸어요.';
  c.append(head,el('p',intro));
  const timeline=el('div',null,'goal-evidence');
  timeline.append(evidence(missed,missed.assisted?'힌트 사용':'첫 답 오답'));
  if(proof)timeline.append(evidence(proof,'다른 문제를 첫 시도에 혼자 해결'));
  const task=el('div',null,'goal-task'+(proof?' done':''));
  task.append(el('b',proof?'목표 달성 · 다음 도전':x.ready?'오늘의 목표':'내일의 목표'),
   el('span',proof?'같은 개념을 일상에서 찾아 설명해 보세요.':'같은 개념의 다른 문제 1개를 첫 시도에 힌트 없이 맞혀 보세요.'));
  c.append(timeline,task,familyTask(n));
  const action=el('a',x.ready?name+'의 복습 시작 ›':proof?'다음 문제 고르기 ›':'학습 내용 살펴보기 ›','practice');
  action.href='../early/?who='+who+(x.ready?'#play/'+x.key:proof?'#home':'#path/'+x.key);
  c.append(action);
  return c;
 }
 box.replaceChildren(title,totals,card(plans[0]));
 if(plans.length>1){
  const more=el('details');
  more.append(el('summary','다른 가지 '+(plans.length-1)+'개'));
  more.addEventListener('toggle',()=>{
   if(!more.open||more.children.length>1)return;
   const grid=el('div',null,'plan-grid');
   for(const x of plans.slice(1))grid.append(card(x));
   more.append(grid);
  });
  box.append(more);
 }
 box.append(el('p','첫 답을 틀리거나 힌트를 쓴 날의 다음 날부터 확인합니다. 같은 문제, 재도전, 디딤돌 문제와 별도 연습은 달성 기록에서 제외합니다.','note'));
}
