import {challengePolicy,challengeCeiling,practiceTarget} from '../platform/challenge-policy.js';
import {checkins,excludeRecent,isSupport} from '../platform/study.js?v=60';
import {recordTrace,ability,sessionId,historyIndex} from '../platform/trace.js?v=60';
import {earlySubject,earlyItem,probability,rank,posterior} from '../platform/route-irt.js?v=60';
import {nodes,prepare,begin,keyOf,edges,correct,validRun} from './path.js?v=65';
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
 if(r?.blocks!=null&&(!Number.isSafeInteger(r.blocks)||r.blocks<0||r.blocks>1e6))return null;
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
// An index entry's first is immutable independent evidence. Study.miss
// includes supported solutions as well as mistakes. The latter can stop a
// new challenge without being misclassified as an incorrect IRT response.
function planFromIndex(who,model,table,base){
 const rows=[];
 let lastHelp=-Infinity;
 for(const [id,entry] of Object.entries(table)){
  const [key,s]=id.split(':'),slot=Number(s),n=nodes[key];
  if(!n?.items?.[slot])continue;
  if(Number.isFinite(entry?.study?.miss))lastHelp=Math.max(lastHelp,entry.study.miss);
  const first=entry?.first;
  if(typeof first?.correct==='boolean'&&Number.isFinite(first.at)&&probability(0,first)!==null)
   rows.push({...first,band:n.g,scaffold:isSupport(slot)});
 }
 rows.sort((a,b)=>b.at-a.at);
 const policy=challengePolicy(model,rows,lastHelp);
 // Use the same grade anchors as earlyItem, evaluated at a typical core
 // question rather than the easiest example in the next band.
 const ceiling=challengeCeiling(base,2,model,policy,rows,
  (theta,grade)=>probability(theta,{b:[-1.55,-.28,.92][grade],c:.20}));
 return {...model,...policy,base,ceiling,target:practiceTarget(who,policy.target,policy.support)};
}
export function journeyPlan(who,subject,grade){
 const id=earlySubject(typeof subject==='string'?subject:subject.id);
 if(!id||![0,1,2].includes(grade))throw Error('과목과 단계를 확인해 주세요.');
 return planFromIndex(who,ability(who,'early',id),historyIndex(who,'early',id),grade);
}

// One application per introductory grade-two topic, with no prerequisite
// lessons or delayed recall slots. For a mixed set ease into place value
// with a hundreds crossing and use a three-step route for directional Hanja.
const lessonOpenings={
 'ma-count-2':5,'ma-shape-2':5,'kr-sound-2':2,'lf-nature-2':5,
 'lf-town-2':2,'en-sound-2':5,'hj-world-2':2,'hj-way-2':5
};
const mixedOpenings={...lessonOpenings,'ma-count-2':2,'hj-world-2':null};
const transfer=slot=>slot===2||slot===5;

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
 }else if(m.n>=2||who==='tae'&&n.g===2){
  const p=probability(m.theta,earlyItem(key,n,1));
  const plan=planFromIndex(who,m,seen,n.g);
  const probe=lessonOpenings[key];
  if(who==='tae'&&!plan.support&&m.n<2&&probe&&!seen[key+':'+probe]){
   // Still require the core item for mastery. A miss or hint automatically
   // inserts a worked example before that check via submit().
   r.queue=[probe,1];
  }else if(m.n>=2){
   if(plan.support||p<.56)r.queue=[0,1,2];
   else if(p>.88||plan.strong&&p>=.72||who==='tae'&&n.g>0&&plan.streak>=2&&p>=.64)r.queue=[2,1];
   if(seen[key+':2']?.study)r.queue=r.queue.map(i=>i===2?alternate(key,[5,2],seen):i);
  }
 }
 return prepare(r,n.items[r.queue[0]]);
}

// Only the current item is fixed. Responses decide both the next skill and
// which version to use. A scheduled memory check (slot 3) stays in its lesson.
export function pickJourney(who,subject,grade,state,prior=null){
 const id=earlySubject(subject.id),m=ability(who,'early',id),seen=historyIndex(who,'early',id);
 const belief=posterior(Object.values(seen).filter(entry=>entry?.first).map(entry=>entry.first));
 const choose=(items,goal)=>rank(m,items,seen,goal,belief);
 if(prior)grade=prior.grade;
 // A continuous set retains the last outcome across a three-question
 // checkpoint, without accumulating an unbounded list of pasted answers.
 const boundary=prior?.past.length===2;
 const last=prior?{key:prior.key,slot:prior.queue[0],solo:prior.feedback.solo,ok:prior.feedback.ok}:null;
 const past=last&&!boundary?[...prior.past,last]:[];
 const previous=last?nodes[last.key]:null;
 const plan=planFromIndex(who,m,seen,grade);
 // A missed preview can borrow a support item from that topic even
 // if the regular ceiling just dropped. Never send a learner back to
 // the starting grade solely because of one difficult preview.
 const recovery=last&&!last.solo||prior?.reason==='support'&&last?.solo;
 const maxGrade=recovery?Math.max(plan.ceiling,previous.g):plan.ceiling;
 // A confident primary learner need not repeat basic examples merely
 // because the model still has a wide uncertainty interval. Any need
 // for help immediately restores access to the preceding grade.
 const onTrack=who==='tae'&&!plan.support&&(!last||last.solo)&&(m.n<2||plan.accuracy>=.65);
 const minGrade=onTrack||m.n<2&&(!last||last.solo)?grade:Math.max(0,grade-1);
 const gaps=past.length?[]:checkins(seen);
 const due=gaps.find(g=>g.ready&&nodes[g.key]&&!state.runs[g.key]&&
   (nodes[g.key].g<=grade||seen[g.key+':'+g.slot]?.first));
 const build=(item,reason)=>prepare({roaming:true,grade,reason,session:boundary?sessionId():prior?.session||sessionId(),key:item.key,
   blocks:(prior?.blocks||0)+Number(boundary),continuous:!!prior?.continuous,
   past,i:0,queue:[item.slot],results:[]},nodes[item.key].items[item.slot]);
 if(due&&(!last||last.solo)){
  const slot=alternate(due.key,[5,2,1].filter(j=>j!==due.slot),seen);
  return build(earlyItem(due.key,nodes[due.key],slot),'revisit');
 }
 // If the third item needed help, carry its scaffold over the session
 // boundary. The next-day independent retrieval remains due regardless.
 if(!last&&plan.support){
  const gap=gaps.find(g=>!g.resolved&&!g.ready&&nodes[g.key]&&!state.runs[g.key]);
  if(gap){
   const support=alternate(gap.key,[4,0].filter(slot=>slot!==gap.slot),seen);
   const item=earlyItem(gap.key,nodes[gap.key],support);
   const original=earlyItem(gap.key,nodes[gap.key],gap.slot);
   if(!seen[item.itemId]&&item.b<original.b)return build(item,'support');
  }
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
    const weakPrerequisite=dependencies.some(d=>(state.progress[d+'-'+g]?.level||0)<2&&!seen[d+'-'+g+':1']?.first?.correct);
    if(weakPrerequisite)penalty+=.055;
    if(g>grade){
     // A new band begins with an attainable question. Keep transfer
     // problems for after a first independent solution on that topic.
     const established=seen[k+':1']?.first?.correct||seen[k+':0']?.first?.correct;
     if(!established&&(j===2||j===5))penalty+=.18;
     if(weakPrerequisite)penalty+=.09;
     if(!last||last.solo)penalty-=.055*(g-grade);
    }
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
 const target=(last&&!last.solo||plan.support) ? .85 : Math.max(.60,plan.target-(past.length ? .06 : 0));
 if(!last&&!m.n&&!plan.support){
  if(who==='tae'&&grade===2){
   const openings=fresh.filter(q=>!seen[q.itemId]&&mixedOpenings[q.key]===q.slot);
   if(openings.length)return build(choose(openings,target),'fit');
  }
  const entry=fresh.filter(q=>nodes[q.key].g===grade&&q.slot===(grade===0?0:1)&&!edges[nodes[q.key].p.id]?.length);
  if(entry.length)return build(choose(entry,target),'fit');
 }
 if(last&&!last.solo){
  const bridge=fresh.filter(q=>q.key===last.key&&isSupport(q.slot)&&q.b<earlyItem(last.key,previous,last.slot).b);
  if(bridge.length)return build(choose(bridge,target),'support');
 }
 if(prior?.reason==='support'&&last.solo){
  const apply=fresh.filter(q=>q.key===last.key&&!isSupport(q.slot)&&probability(m.theta,q)>=.55);
  if(apply.length)return build(choose(apply,.70),'apply');
 }
 // Carry the next step across three-item boundaries. A grade preview
 // requires a suitable predicted success rate and an unseen item. The
 // original grade setting is left intact even when a preview succeeds.
 const advancing=maxGrade>grade&&(!last||last.solo)&&plan.strong;
 const probes=advancing?fresh.filter(q=>nodes[q.key].g===maxGrade&&
   !seen[q.itemId]&&probability(m.theta,q)>=.58&&q.penalty<.13):[];
 const within=fresh.filter(q=>nodes[q.key].g<=plan.ceiling&&
   (nodes[q.key].g<=grade||probability(m.theta,q)>=.58));
 // Reserve easy demonstrations for recovery when a fresh core question
 // already looks attainable. A missed probe is still handled above.
 const ready=onTrack&&grade>0&&plan.streak>0;
 const core=ready?within.filter(q=>nodes[q.key].g===grade&&
   !isSupport(q.slot)&&!seen[q.itemId]&&probability(m.theta,q)>=.48):[];
 // A successful run can reach a new application in the current grade
 // without advancing the grade itself. A due review, bridge or earned
 // next-grade preview still wins. Keep support out of confident repeats.
 const applications=plan.streak>=(grade===1?1:2)?
   core.filter(q=>transfer(q.slot)&&probability(m.theta,q)>=.55):[];
 const repeat=ready&&plan.strong?within.filter(q=>nodes[q.key].g===grade&&!isSupport(q.slot)):[];
 const pool=[probes,applications,core,repeat,within,fresh].find(list=>list.length);
 const picked=choose(pool,target);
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
