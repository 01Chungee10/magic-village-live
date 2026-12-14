import {checkins,excludeRecent,isSupport} from '../platform/study.js?v=60';
import {recordTrace,ability,sessionId,historyIndex} from '../platform/trace.js?v=60';
import {earlySubject,earlyItem,probability,rank} from '../platform/route-irt.js?v=60';
import {nodes,prepare,begin,keyOf,edges,correct,validRun} from './path.js?v=60';
import {artNames,nameOf} from './art.js';
import {read,write} from '../platform/learner.js';

export const journeyKey=(who,subject)=>'magic-village-fit-v1:'+who+':'+subject;
const inMemory=new Map();
export function keepJourney(who,subject,r){
 const storage=journeyKey(who,subject);
 if(write(storage,r)){inMemory.delete(storage);return true}
 inMemory.set(storage,r);return false;
}
export function resume(who,subject){
 const storage=journeyKey(who,subject);
 const r=inMemory.has(storage)?inMemory.get(storage):read(storage);
 if(!r||!validRun(r)||!Object.hasOwn(nodes,r.key)||!r.key.startsWith(subject+'-')||!Array.isArray(r.past)||r.past.length>2||!r.roaming||r.queue.length!==1)return null;
 const q=nodes[r.key].items[r.queue[0]],count=(q.choices||q.order||[]).length;
 if(r.queue[0]===3||![0,1,2].includes(r.grade)||r.past.some(a=>!a||!Object.hasOwn(nodes,a.key)||!a.key.startsWith(subject+'-')||![0,1,2,4,5].includes(a.slot)))return null;
 if(new Set(r.options).size!==count||r.selected.some(i=>!r.options.includes(i))||!/^\d{0,5}$/.test(r.digits))return null;
 if(!Array.isArray(r.marked)||typeof r.digits!=='string'||r.options.length!==count||r.options.some(v=>!Number.isInteger(v)||v<0||v>=count))return null;
 return r;
}
export function plans(who,id){
 const table=historyIndex(who,'early',earlySubject(id));
 return checkins(table).filter(a=>Object.hasOwn(nodes,a.key)&&a.key.startsWith(id+'-'));
}
function alternate(key,slots,seen){
 return slots.slice().sort((a,b)=>(seen[key+':'+a]?.study?.last||0)-(seen[key+':'+b]?.study?.last||0))[0];
}
export function tailored(who,key,history){
 const n=nodes[key],r=begin(key,history),subject=earlySubject(key);
 const m=ability(who,'early',subject),seen=historyIndex(who,'early',subject);
 const gap=checkins(seen).find(g=>!g.resolved&&g.key===key);
 if(r.review){
  if(seen[key+':5']?.study)r.queue=[3,alternate(key,[5,1,2],seen)];
 }else if(gap||history?.level===1){
  const support=alternate(key,[4,0],seen);
  const check=alternate(key,[5,2].filter(i=>i!==gap?.slot),seen);
  // An overdue check starts without a scaffold so the child can retrieve.
  r.queue=gap?.ready?[check,1]:[support,1,check];
  r.reason=gap?.ready?'revisit':'support';
 }else if(m.n>=2){
  const p=probability(m.theta,earlyItem(key,n,1));
  if(p<.56)r.queue=[0,1,2];
  else if(p>.88)r.queue=[2,1];
  if(seen[key+':2']?.study)r.queue=r.queue.map(i=>i===2?alternate(key,[5,2],seen):i);
 }
 return prepare(r,n.items[r.queue[0]]);
}

// Only the current item is fixed. Responses decide both the next skill and
// which version to use. A scheduled memory check (slot 3) stays in its lesson.
export function pickJourney(who,subject,grade,state,prior=null){
 const id=earlySubject(subject.id),m=ability(who,'early',id),seen=historyIndex(who,'early',id);
 if(prior)grade=prior.grade;
 const past=prior?[...prior.past,{key:prior.key,slot:prior.queue[0],solo:prior.feedback.solo,ok:prior.feedback.ok}]:[];
 const last=past.at(-1),previous=last?nodes[last.key]:null;
 const maxGrade=m.n>=3&&m.theta>.5?Math.min(2,grade+1):grade;
 const minGrade=m.n<2&&(!last||last.solo)?grade:Math.max(0,grade-1);
 const due=!last&&checkins(seen).find(g=>g.ready&&nodes[g.key]?.g<=grade&&!state.runs[g.key]);
 const build=(item,reason)=>prepare({roaming:true,grade,reason,session:prior?.session||sessionId(),key:item.key,
   past,i:0,queue:[item.slot],results:[]},nodes[item.key].items[item.slot]);
 if(due){
  const slot=alternate(due.key,[5,2,1].filter(j=>j!==due.slot),seen);
  return build(earlyItem(due.key,nodes[due.key],slot),'revisit');
 }
 const candidates=[];
 for(const p of subject.paths){
  for(let g=minGrade;g<=maxGrade;g++){
   const k=keyOf(p,g),n=nodes[k];
   for(const j of [0,1,2,4,5]){
    if(past.some(a=>a.key===k&&a.slot===j))continue;
    const item=earlyItem(k,n,j),dependencies=edges[p.id]||[];
    let penalty=Math.abs(g-grade)*.048+(state.runs[k]?2:0);
    if(state.runs[k]?.queue[state.runs[k].i]===j)penalty+=2;
    if(dependencies.some(d=>(state.progress[d+'-'+g]?.level||0)<2))penalty+=.055;
    if(j===4&&(!last||last.solo))penalty+=.16;
    if(j===5&&!seen[k+':1']?.study&&!seen[k+':2']?.study)penalty+=.12;
    if(seen[item.itemId]){
     const visits=seen[item.itemId].study?.attempts||0;
     penalty+=.09+.07*Math.log2(1+visits);
    }
    if(last){
     if(!last.solo){
      if((edges[previous.p.id]||[]).includes(p.id)||p.id===previous.p.id)penalty-=.20;
      if(isSupport(j))penalty-=.07;
      if(item.b>earlyItem(last.key,previous,last.slot).b)penalty+=.35;
     }else{
      if(dependencies.includes(previous.p.id))penalty-=.065;
      if(p.id===previous.p.id)penalty+=.14;
     }
    }
    candidates.push({...item,penalty});
   }
  }
 }
 const available=candidates.filter(q=>!state.runs[q.key]);
 const fresh=excludeRecent(available.length?available:candidates,seen);
 if(!fresh.length)return null;
 const target=last&&!last.solo?.83:past.length===0?.78:.70;
 if(last&&!last.solo){
  const bridge=fresh.filter(q=>q.key===last.key&&isSupport(q.slot)&&q.b<earlyItem(last.key,previous,last.slot).b);
  if(bridge.length)return build(rank(m,bridge,seen,target),'support');
 }
 if(prior?.reason==='support'&&last.solo){
  const apply=fresh.filter(q=>q.key===last.key&&!isSupport(q.slot)&&probability(m.theta,q)>=.55);
  if(apply.length)return build(rank(m,apply,seen,.70),'apply');
 }
 const picked=rank(m,fresh,seen,target);
 return build(picked,last&&!last.solo?'support':'fit');
}
function imageText(art){
 if(!art)return '';
 const [k,...v]=art;
 if(k==='clock')return '시계 '+v[0]+'시 '+v[1]+'분';
 if(k==='ruler')return '눈금 '+v.join(' ~ ')+' cm';
 if(k==='chart')return '그림그래프 · '+v.join(' ');
 if(k==='pattern')return v.map(x=>artNames[x]).join(' · ');
 return artNames[k]+' 묶음 '+v.join(' / ');
}
export function logEarly(who,key,r,q,event,solution,response,trigger){
 const n=nodes[key],slot=r.queue[r.i],meta=earlyItem(key,n,slot),values=q.order||q.choices;
 const hint=event==='hint';
 const now=Date.now();
 const options=values?r.options.map(i=>nameOf(values[i])):[];
 const entry=recordTrace({who,source:'early',subject:earlySubject(key),...meta,session:r.session,
  mode:r.practice?'practice':r.roaming?'fit':r.review?'review':'lesson',trigger,
  reason:r.i===0?r.reason:null,prompt:q.q,context:[q.text,imageText(q.art),hint?'힌트 · '+q.hint:''].filter(Boolean).join(' / '),
  options,solution,response:hint?'':response,event,correct:hint?null:correct(q,r.selected,r.digits),
  assisted:hint||r.hint||!!r.tries,shownAt:r.shownAt||now,practice:!!r.practice});
 if(!hint)r.shownAt=now;
 return entry;
}
