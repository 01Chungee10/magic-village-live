import {QUESTIONS} from './questions.js';
import {choiceOrder} from '../platform/choice-order.js';
import {recordTrace,chooseByFit,historyIndex,sessionId} from '../platform/trace.js?v=59';

// Task-based starting estimates, not empirical item calibrations.
// The written story states the portion already used, not the amount left.
const difficulty={0:-1.8,100:-1.6,50:-1.05,90:0.04,80:0.24,75:0.31,25:0.51,20:0.65,60:0.75,40:0.86};
function describe(q){
  const factor=q.baseUnit==='cm'?100:1000;
  const size=q.total/factor;
  const multiple=size>=5 ? .82 : size>=4 ? .45 : size>=2 ? .1 : 0;
  const decimal=Number.isInteger(q.convertValue)?0:.28;
  const units=(q.baseUnit==='cm'?0:.07)+(q.course==='mix' ? .12 : 0);
  const b=Number((difficulty[q.percent]+multiple+decimal+units).toFixed(2));
  return {itemId:q.id,skill:q.course,level:q.level,b,c:1/q.choices.length};
}
const bank=QUESTIONS.map(describe);

export function newSessionId(){
  return 'garden-'+sessionId();
}

function fit(who,records,options,previous){
  // The legacy ledger contains per-item best scores, not first responses.
  // Use those scores to break near-ties, never as synthetic IRT observations.
  const candidates=options.map(item=>{
    const record=records[item.itemId];
    return {...item,penalty:(record?.best===10 ? .035 : 0)+Math.min(4,record?.seen||0)*.003};
  });
  // A larger amount to halve, then convert, before any jump to percentages.
  // The last unsuccessful attempt calls for an easier problem immediately.
  const target=who!=='tae' ? .72 : previous?.correct===false ? .82 : .66;
  return chooseByFit(who,'garden','math',candidates,target)??candidates[0];
}

export function recommendedCourse(who,profile){
  const options=bank.filter(item=>{
    if(item.level!==profile.level)return false;
    const current=profile.active;
    const resume=current&&!current.finished&&current.level===item.level&&current.course===item.skill
      ? current : profile.paused[item.skill+'-'+item.level];
    return !resume||item.itemId===resume.ids[resume.index];
  });
  return fit(who,profile.records,options).skill;
}

// The existing save format needs five unique IDs at all times. Only the item
// about to be shown is committed; the remaining slots are provisional.
export function planNext(who,profile,session){
  if(session.finished||session.index>=5||session.answers[session.index])return;
  const used=session.ids.slice(0,session.index);
  const options=bank.filter(item=>item.skill===session.course&&item.level===session.level&&!used.includes(item.itemId));
  const chosen=fit(who,profile.records,options,session.answers[session.index-1]);
  const rest=options.filter(item=>item.itemId!==chosen.itemId).map(item=>item.itemId);
  session.ids=[...used,chosen.itemId,...rest].slice(0,5);
}

// Offer the next lesson without changing the selected level. Best scores
// in legacy exports and corrected or repeated answers cannot open this link.
export function suggestPercentages(who,session){
  if(who!=='tae'||session?.level!==1||!session.finished||
     session.answers.length!==5||!session.answers[4].correct)return false;
  const items=historyIndex(who,'garden','math');
  const wins=session.answers.filter(a=>{
    const row=items[a.id];
    // Opening a worked solution after a correct answer is still useful.
    // A hint before submission already prevents a first independent entry.
    return a.correct&&row?.first?.correct&&row.answers===1;
  });
  return new Set(wins.map(a=>a.id)).size>=4;
}

export function traceGarden(who,session,q,shownAt,event,choice,help='',operation=''){
  const item=bank.find(x=>x.itemId===q.id);
  const hint=event==='hint';
  recordTrace({
    who,source:'garden',subject:'math',skill:item.skill,itemId:item.itemId,
    session:session.traceId,prompt:q.story+' '+q.prompt,
    response:hint?help:q.choices[choice],solution:q.choices[q.answer],
    options:choiceOrder(q,session.ids.join(':')).map(i=>q.choices[i]),
    context:[session.level===1?'새싹':'반짝',(session.index+1)+'/5',q.title,operation].filter(Boolean).join(' · '),
    event,correct:hint?null:choice===q.answer,assisted:event!=='answer',
    shownAt,b:item.b,c:item.c
  });
}
