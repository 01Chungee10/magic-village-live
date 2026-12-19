import {varianceReduction} from './item-information.js';
import {practiceTarget} from './challenge-policy.js';
import * as Progress from './progress.js';
import * as IRT from './irt.js';
import * as Retrieval from './retrieval.js?v=54';
import * as MemoryModel from './memory-model.js?v=parent-v14-20261015';

const SUBJECTS=['math','korean','english','hanja'];
export const REVIEW_AFTER_MS=2*Retrieval.DAY_MS; // minimum interval; later successes expand to 4/7/14/30 days.
const EXCLUDED=id=>/^bebsu-(?:g[1-6]|m[1-3])-original$/.test(id)||/^magic-(?:g[1-6]|m[1-3])-challenge$/.test(id);
const isPlayable=e=>e?.kind==='quiz'&&e.status==='published'&&!EXCLUDED(e.id);
export function reviewDue(record,now=Date.now()){return Retrieval.isReviewDue(record,now);}
function compatible(entry,subject,stage){
 if(!isPlayable(entry)||entry.subject!==subject)return false;
 // The Hanja grade path is independently chosen. Start the daily mixed
 // curriculum with the 8급 foundation; never auto-certify a higher grade.
 if(subject==='hanja')return entry.id==='hanja-h8';
 if(entry.growth===true)return entry.stage===stage;
 if(entry.adventure===true)return (entry.minStage??1)<=stage&&(entry.maxStage??4)>=stage;
 return false;
}
function dueStats(entry,who,now,factor=1){
 const records=Progress.gameProgress(entry.id,who).records;
 let count=0,priority=0;
 for(const record of Object.values(records)){
  const status=Retrieval.reviewStatus(record,now,{factor});
  if(status.due){count++;priority=Math.max(priority,status.priority);}
 }
 return {count,priority};
}
function skillMatch(entry,skill){
 if(!skill)return 0;
 let n=0;
 for(const id of entry.questionIds||[])if(IRT.itemAt(entry.id,id)?.skill===skill)n++;
 return n;
}
function subjectState(catalog,who,subject,now,profile){
 const stage=Progress.stageSelection(subject,who),memory=MemoryModel.estimate(profile.games,subject);
 const skills=IRT.skillEvidence(profile.games,subject,stage);
 const focus=skills.find(s=>s.n>=2&&s.gap>0.04)||skills.find(s=>s.n>=2)||null;
 const games=catalog.filter(e=>compatible(e,subject,stage));
 // Recommend increasingly difficult new items when the learner has
 // already succeeded at the intervening stages. Never edit a selection.
 const trend=IRT.responseTrend(profile.games,subject,stage);
 const ceiling=trend.support?stage:trend.ceiling;
 if(subject!=='hanja'&&ceiling>stage){
  for(const entry of catalog){
   if(isPlayable(entry)&&entry.growth===true&&entry.subject===subject&&
      entry.stage>stage&&entry.stage<=ceiling)games.push(entry);
  }
 }
 // Keep outstanding reviews from the previous starting stage available.
 // These entries are eligible for review only, never fresh challenges.
 const reviewGames=[...games];
 if(who==='tae')for(const entry of catalog){
  if(!profile.games[entry.id]||reviewGames.includes(entry)||entry.subject!==subject||!isPlayable(entry))continue;
  if(entry.growth&&entry.stage<stage||entry.adventure&&entry.maxStage<stage)reviewGames.push(entry);
 }
 const due=reviewGames.map(entry=>({entry,...dueStats(entry,who,now,memory.factor)})).filter(x=>x.count>0)
   .sort((a,b)=>b.priority-a.priority||b.count-a.count||Progress.gameProgress(a.entry.id,who).lastPlayed-Progress.gameProgress(b.entry.id,who).lastPlayed||a.entry.id.localeCompare(b.entry.id));
 return {subject,stage,focus,games,due,memory,ceiling,trend,
   continuing:trend.n>=Progress.LEARNERS[who].roundSize&&!trend.support,
   preferCurrent:who==='tae'&&stage>=3&&!trend.support};
}
// Prefer a complete, fresh set that the learner is ready to try. A broad
// grade range alone cannot establish that a game has enough such items.
// NextQuestion recalculates the individual order after each response.
function nextSet(entry,state,records,who){
 const {trend,stage,ceiling}=state;
 const size=Progress.LEARNERS[who].roundSize;
 const target=practiceTarget(who,trend.target,trend.support);
 const candidates=[];
 let atCeiling=0;
 for(const id of entry.questionIds||[]){
  if(records[id]?.seen)continue;
  const item=IRT.itemAt(entry.id,id);
  if(!item||!(item.stage>=stage&&item.stage<=ceiling))continue;
  const p=IRT.predicted(trend.theta,item);
  if(p==null||p<.48)continue;
  if(item.stage===ceiling)atCeiling++;
  candidates.push(Math.abs(p-target)-varianceReduction(p,item.c,trend.uncertainty));
 }
 candidates.sort((a,b)=>a-b);
 const count=Math.min(candidates.length,size);
 return {coverage:count,atCeiling:Math.min(atCeiling,size),cost:count?candidates.slice(0,count).reduce((s,x)=>s+x,0)/count:0};
}
const mission=(order,kind,entry,strategy,reason,skill='')=>({
 order,kind,gameId:entry.id,subject:entry.subject,title:entry.title,emoji:entry.emoji||'✨',
 strategy,reason,skill,provisional:true
});
export function plan(catalog,{who=Progress.learner(),now=Date.now(),preferredSubject=''}={}){
 if(!['tae','se'].includes(who)||!Array.isArray(catalog))throw new Error('학습 계획의 학습자와 게임 목록을 확인해 주세요.');
 if(preferredSubject&&!SUBJECTS.includes(preferredSubject))preferredSubject='';
 const profile=Progress.exportRecords().platform.profiles[who],summary=Progress.summary(catalog,who);
 const loads=Object.fromEntries(SUBJECTS.map(subject=>[subject,summary.games.filter(g=>g.subject===subject).reduce((sum,g)=>sum+g.rounds,0)]));
 const states=SUBJECTS.map(subject=>subjectState(catalog,who,subject,now,profile));
 const used=new Set(),missions=[];

 // 1) Prefer recent errors and assisted answers before scheduled recall.
 const review=states.flatMap(s=>s.due.map(d=>({state:s,...d})))
   .sort((a,b)=>b.priority-a.priority||b.count-a.count||Number(b.state.subject===preferredSubject)-Number(a.state.subject===preferredSubject)||a.entry.id.localeCompare(b.entry.id))[0];
 if(review){
  const reason=review.priority===3?'지난번에 틀린 문제를 다시 풀어 보세요.':review.priority===2?'지난번에 힌트를 본 문제입니다. 이번에는 혼자 풀어 보세요.':review.count===1?'전에 푼 문제를 다시 풀어 보세요.':
    '다시 풀어 볼 문제가 '+review.count+'개 있습니다.';
  missions.push(mission(1,'review',review.entry,'review',reason,review.state.focus?.skill||''));
  used.add(review.entry.id);
 }

 // 2) Productive challenge: focus on the largest descriptive skill gap, without changing stage.
 const challengeStates=[...states].sort((a,b)=>{
  const ag=Math.max(0,a.focus?.gap||0),bg=Math.max(0,b.focus?.gap||0);
  const ap=Number(a.subject===preferredSubject),bp=Number(b.subject===preferredSubject);
  return (bg+bp*.12)-(ag+ap*.12)||(loads[a.subject]||0)-(loads[b.subject]||0)||a.subject.localeCompare(b.subject);
 });
 let challenge=null,challengeState=null;
 for(const state of challengeStates){
  const ranked=state.games.filter(e=>!used.has(e.id)).map(entry=>{
   const record=Progress.gameProgress(entry.id,who),variety=new Set(entry.modes||[]).size;
   const unseen=(entry.questionIds||[]).filter(id=>!record.records[id]?.seen).length;
   const fit=state.continuing?nextSet(entry,state,record.records,who):{coverage:0,atCeiling:0,cost:0};
   return {entry,fit,match:skillMatch(entry,state.focus?.skill),
    current:state.preferCurrent&&IRT.freshAtStage(entry,record.records,state.stage,state.ceiling)>=3?1:0,
    higher:entry.growth&&unseen?Math.max(0,entry.stage-state.stage):0,
    variety,unseen,rounds:record.finishedRounds,last:record.lastPlayed};
  }).sort((a,b)=>b.fit.coverage-a.fit.coverage||b.fit.atCeiling-a.fit.atCeiling||
   b.higher-a.higher||b.current-a.current||
   b.match-a.match||a.fit.cost-b.fit.cost||a.rounds-b.rounds||
   b.variety-a.variety||b.unseen-a.unseen||a.last-b.last||a.entry.id.localeCompare(b.entry.id));
  if(ranked.length){challenge=ranked[0].entry;challengeState=state;break;}
 }
 if(challenge){
  const focus=challengeState.focus;
  const reason=challenge.growth===true&&challenge.stage>challengeState.stage?
    '이번에는 '+challenge.stage+'단계 문제를 풀어 보세요.':
   focus&&focus.n>=2&&focus.gap>0.04&&skillMatch(challenge,focus.skill)?
    '‘'+(focus.skill==='math.part-whole'?'전체와 부분':focus.skill)+'’ 문제를 더 풀어 보세요.':
    '조건을 확인하고 답을 구하세요.';
  missions.push(mission(missions.length+1,'challenge',challenge,'adaptive',reason,focus?.skill||''));
  used.add(challenge.id);
 }

 // 3) Transfer: prefer an adventure sharing the focus skill but in another context.
 const targetState=challengeState||states.find(s=>s.subject===preferredSubject)||states[0];
 const transferPool=catalog.filter(e=>isPlayable(e)&&e.adventure===true&&!used.has(e.id)).map(entry=>{
  const state=states.find(s=>s.subject===entry.subject),stage=state?.stage??1;
  if((entry.minStage??1)>stage||(entry.maxStage??4)<stage)return null;
  const focus=entry.subject===targetState.subject?targetState.focus:null;
  const sourceModes=new Set(challenge?.modes||[]),modeDifference=(entry.modes||[]).filter(mode=>!sourceModes.has(mode)).length;
  const current=state?.preferCurrent&&IRT.freshAtStage(entry,Progress.gameProgress(entry.id,who).records,stage,state.ceiling)>=3?1:0;
  return {entry,match:skillMatch(entry,focus?.skill),same:Number(entry.subject===targetState.subject),current,
    modeDifference,rounds:Progress.gameProgress(entry.id,who).finishedRounds,
    last:Progress.gameProgress(entry.id,who).lastPlayed,focus};
 }).filter(Boolean).sort((a,b)=>b.match-a.match||b.current-a.current||b.modeDifference-a.modeDifference||b.same-a.same||
   a.rounds-b.rounds||a.last-b.last||a.entry.id.localeCompare(b.entry.id));
 if(transferPool.length){
  const pick=transferPool[0],reason=pick.match>0&&pick.focus?.skill?
    '‘'+(pick.focus.skill==='math.part-whole'?'전체와 부분':pick.focus.skill)+'’에서 배운 방법으로 다음 문제를 풀어 보세요.':
    '앞에서 배운 방법으로 다음 문제를 풀어 보세요.';
  missions.push(mission(missions.length+1,'transfer',pick.entry,'adaptive',reason,pick.focus?.skill||''));
  used.add(pick.entry.id);
 }

 // New learners may not yet have a spaced review; still keep three short, distinct steps.
 if(!review&&missions.length<3){
  const state=states.slice().sort((a,b)=>Number(b.subject===preferredSubject)-Number(a.subject===preferredSubject)||
    (loads[a.subject]||0)-(loads[b.subject]||0)||a.subject.localeCompare(b.subject))[0];
  const fresh=state.games.filter(e=>!used.has(e.id)).sort((a,b)=>
    Progress.gameProgress(a.id,who).finishedRounds-Progress.gameProgress(b.id,who).finishedRounds||a.id.localeCompare(b.id))[0];
  if(fresh){
   // Keep a completed learner's next challenge first. An extra foundation
   // activity must not send a successful child back to a lower band.
   const step=mission(1,'foundation',fresh,'adaptive','기본 문제를 풀어 보세요.',state.focus?.skill||'');
   if(targetState.continuing)missions.push(step);
   else missions.unshift(step);
   for(let i=0;i<missions.length;i++)missions[i].order=i+1;
  }
 }
 return {
  who,preferredSubject:SUBJECTS.includes(preferredSubject)?preferredSubject:'',
  missions:missions.slice(0,3),
  principle:'복습, 단계별 문제, 응용 문제',
  note:'게임 진행용 추천이며 학업 능력·IQ·발달 진단이 아닙니다. 난이도는 기존 IRT 근거만 사용합니다.'
 };
}
