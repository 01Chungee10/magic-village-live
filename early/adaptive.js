import {recordTrace,ability,sessionId,historyIndex,chooseByFit} from '../platform/trace.js?v=59';
import {earlySubject,earlyItem,probability} from '../platform/route-irt.js?v=59';
import {nodes,prepare,begin,keyOf,edges,correct,validRun} from './path.js?v=59';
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
 if(![0,1,2].includes(r.grade)||r.past.some(a=>!a||!Object.hasOwn(nodes,a.key)||!a.key.startsWith(subject+'-')||![0,1,2].includes(a.slot)))return null;
 if(new Set(r.options).size!==count||r.selected.some(i=>!r.options.includes(i))||!/^\d{0,5}$/.test(r.digits))return null;
 if(!Array.isArray(r.marked)||typeof r.digits!=='string'||r.options.length!==count||r.options.some(v=>!Number.isInteger(v)||v<0||v>=count))return null;
 return r;
}
export function tailored(who,key,history){
 const n=nodes[key],r=begin(key,history),m=ability(who,'early',earlySubject(key));
 if(!r.review&&m.n>=2&&history?.level!==1){
  const p=probability(m.theta,earlyItem(key,n,1));
  if(p<.56)r.queue=[0,1,2];
  else if(p>.88)r.queue=[2,1];
  prepare(r,n.items[r.queue[0]]);
 }
 return r;
}
// Pick one question at a time. A user's explicit stage anchors the route;
// skip reserved recall items and avoid repeating the same question in a run.
export function pickJourney(who,subject,grade,state,prior=null){
 const id=earlySubject(subject.id),m=ability(who,'early',id),seen=historyIndex(who,'early',id);
 if(prior)grade=prior.grade;
 const past=prior?[...prior.past,{key:prior.key,slot:prior.queue[0],solo:prior.feedback.solo,ok:prior.feedback.ok}]:[];
 const last=past.at(-1),previous=last?nodes[last.key]:null;
 const maxGrade=m.n>=3&&m.theta>.5?Math.min(2,grade+1):grade;
 let candidates=[];
 for(const p of subject.paths){
  for(let g=m.n<2&&(!last||last.solo)?grade:Math.max(0,grade-1);g<=maxGrade;g++){
   const k=keyOf(p,g),n=nodes[k];
   // Reserve unfinished lessons unless every route is already open.
   for(let j=0;j<3;j++){
    if(past.some(a=>a.key===k&&a.slot===j))continue;
    const item=earlyItem(k,n,j);
    const dependencies=edges[p.id]||[];
    let penalty=Math.abs(g-grade)*.048+(state.runs[k]?2:0);
    if(state.runs[k]?.queue[state.runs[k].i]===j)penalty+=2;
    if(dependencies.some(d=>(state.progress[d+'-'+g]?.level||0)<2))penalty+=.055;
    if(seen[item.itemId])penalty+=.11;
    if(last){
     if(!last.solo){
      if((edges[previous.p.id]||[]).includes(p.id)||p.id===previous.p.id)penalty-=.20;
      if(j===0)penalty-=.07;
      const lastItem=earlyItem(last.key,previous,last.slot);
      if(item.b>lastItem.b)penalty+=.35;
     }else{
      if(dependencies.includes(previous.p.id))penalty-=.065;
      if(p.id===previous.p.id)penalty+=.14;
     }
    }
    candidates.push({...item,penalty});
   }
  }
 }
 if(!candidates.length)return null;
 const target=last&&!last.solo?.83:past.length===0?.78:.70;
 const pick=chooseByFit(who,'early',id,candidates,target);
 return prepare({roaming:true,grade,session:prior?.session||sessionId(),key:pick.key,past,i:0,queue:[pick.slot],results:[]},nodes[pick.key].items[pick.slot]);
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
export function logEarly(who,key,r,q,event,solution,response){
 const n=nodes[key],slot=r.queue[r.i],meta=earlyItem(key,n,slot),values=q.order||q.choices;
 const hint=event==='hint';
 const now=Date.now();
 const options=values?r.options.map(i=>nameOf(values[i])):[];
 const entry=recordTrace({who,source:'early',subject:earlySubject(key),...meta,session:r.session,
  prompt:q.q,context:[q.text,imageText(q.art),hint?'힌트 · '+q.hint:''].filter(Boolean).join(' / '),
  options,solution,response:hint?'':response,event,correct:hint?null:correct(q,r.selected,r.digits),
  assisted:hint||r.hint||!!r.tries,shownAt:r.shownAt||now,practice:!!r.practice});
 if(!hint)r.shownAt=now;
 return entry;
}
