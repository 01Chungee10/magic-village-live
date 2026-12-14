import {nodes,grades,subjectOf} from '../early/path.js?v=60';
import {beyond} from '../early/beyond.js';
import {observeStudy,checkins} from '../platform/study.js?v=60';

function el(tag,text,cls){
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text!=null)node.textContent=text;
 return node;
}
// Use the same policy as the picker but derive every card from submitted rows.
// This view does not depend on a localStorage cache or alter the selected child.
export function renderPlan(box,rows,who,name){
 const table=Object.create(null),byMiss=new Map(),corrected=new Set();
 for(const row of [...rows].sort((a,b)=>a.at-b.at)){
  if(row.who!==who||row.source!=='early'||row.practice)continue;
  const token=row.session+'|'+row.itemId;
  if(row.event==='retry'&&row.correct)corrected.add(token);
  if(row.event!=='answer')continue;
  observeStudy(table[row.itemId]??={},row);
  if(!row.correct||row.assisted)byMiss.set(row.itemId+'|'+row.at,row);
 }
 const plans=checkins(table).filter(g=>Object.hasOwn(nodes,g.key));
 box.hidden=!plans.length;
 if(!plans.length)return;
 const title=el('div',null,'plan-heading');
 title.append(el('h2',name+'의 다음 한 걸음'),el('span','배움 나무 · 전체 기간'));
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
  const miss=byMiss.get(x.key+':'+x.slot+'|'+x.miss);
  const retried=miss&&corrected.has(miss.session+'|'+miss.itemId);
  const intro=x.resolved?'다른 날, 같은 개념의 다른 문제를 첫 시도에 혼자 해결했어요.':
   retried?'다시 풀어 맞혔어요.':miss?.assisted?'힌트를 보며 연습했어요.':'첫 시도에 막혔어요.';
  const why=x.resolved?'':x.ready?' 오늘은 다른 문제로 확인해 보세요.':' 내일 다른 문제로 다시 만나요.';
  c.append(head,el('p',intro+why));
  if(!x.resolved){
   const family=el('div',null,'family');
   family.append(el('b','함께 해 보기'),el('span',beyond[n.p.id][n.g]));
   c.append(family);
  }
  const action=el('a',x.ready?name+'로 이 가지 풀기 ›':name+'의 학습 가지 보기 ›','practice');
  action.href=x.ready?'../early/?who='+who+'#play/'+x.key:'../early/?who='+who+'#path/'+x.key;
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
 box.append(el('p','첫 답이 틀렸거나 힌트를 쓴 학습 가지를 셉니다. 별도 연습, 재도전, 디딤돌 문제만으로는 확인이 끝나지 않아요.','note'));
}
