import {fisherInformation,varianceReduction} from './item-information.js';
import {challengePolicy,challengeCeiling,practiceTarget} from './challenge-policy.js';
import {questionPattern, patternPenalty} from './question-variety.js';

/** Provisional Bayesian 1PL-style IRT, adjusted for guessing on choice items.
 * Editorial difficulty anchors are not population-calibrated parameters.
 * Only a distinct item's earliest independent answer enters ability inference.
 * Stars and response time have no effect on ability estimation.
 */
export const MODEL_VERSION=1;
export const STAGE_DIFFICULTY=Object.freeze({1:-2.2,2:-1.25,3:-0.25,4:0.75});
export const GRADE_DIFFICULTY=Object.freeze({K:-2.3,G1:0.2,G2:1.6,G3:2.7,G4:3.7,G5:4.7,G6:5.7,M:6.3,M1:7,M2:8,M3:9,H8:-2.5,H7II:-2.0,H7:-1.5,H6II:-1,H6:-0.5,H5II:0,H5:0.5,H4II:1,H4:1.5,H3II:2,H3:2.5});
const SUBJECTS=new Set(['math','korean','english','hanja']);
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const validId=value=>typeof value==='string'&&/^[a-z][a-z0-9-]{0,79}$/.test(value);
let bankIndex=new Map();
export function configureBank(bank){
 if(!bank||bank.version!==MODEL_VERSION||!Array.isArray(bank.items)||!bank.items.length)throw new Error('적응형 문항 자료가 올바르지 않아요.');
 const next=new Map();
 for(const item of bank.items){
  if(!validId(item.gameId)||!validId(item.id)||!SUBJECTS.has(item.subject)||typeof item.skill!=='string'||!item.skill.trim()||item.skill.length>180||!Number.isFinite(item.b)||item.b< -4||item.b>11||!Number.isFinite(item.c)||item.c<0||item.c>0.34)throw new Error('문항 난이도 자료가 올바르지 않아요.');
  const key=item.gameId+':'+item.id;
  if(next.has(key))throw new Error('중복된 문항 난이도 자료가 있어요.');
  next.set(key,Object.freeze({...item}));
 }
 bankIndex=next;
 return bankIndex.size;
}
export function bankSize(){return bankIndex.size;}
export function itemAt(gameId,questionId){return bankIndex.get(gameId+':'+questionId);}
const logistic=x=>1/(1+Math.exp(-clamp(x,-30,30)));
export function predicted(theta,item){
 if(!item||!Number.isFinite(theta)||!Number.isFinite(item.b)||!Number.isFinite(item.c)||item.c<0||item.c>0.34)return null;
 return item.c+(1-item.c)*logistic(theta-item.b);
}
function firstAttempt(record){
 if(record?.firstAttempt&&typeof record.firstAttempt.correct==='boolean')return record.firstAttempt;
 const attempts=Array.isArray(record?.attempts)?record.attempts:[];
 // Legacy records that lost their first try to a five-attempt cap are excluded.
 if(!attempts.length||record?.seen>attempts.length)return null;
 return [...attempts].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id))[0];
}
export function evidenceFor(games,subject,maxItems=120){
 if(!SUBJECTS.has(subject))throw new Error('과목을 확인해 주세요.');
 const evidence=[];
 for(const [gameId,game] of Object.entries(games||{})){
  for(const [qid,record] of Object.entries(game?.records||{})){
   const item=itemAt(gameId,qid);
   if(!item||item.subject!==subject)continue;
   const answer=firstAttempt(record);
   if(!answer||typeof answer.correct!=='boolean'||!Number.isFinite(answer.at))continue;
   // Deduplicate family exposures BEFORE excluding assisted or unknown answers.
   // Otherwise an unassisted answer to a sibling Hanja item would falsely count
   // as a fresh first exposure after a guided/uncertain exposure.
   // A short review may have unseen fillers. Keep their first exposure
   // for deduplication, but do not count them as new ability probes.
   const independent=answer.assisted===false&&answer.strategy!=='review'&&answer.purpose!=='review';
   evidence.push({item,correct:answer.correct,at:answer.at,id:gameId+':'+qid,assisted:answer.assisted===true,confirmedIndependent:independent});
  }
 }
 // 훈음과 독음이 한 글자를 공유하면 최초 독립 응답만 능력 근거로 사용한다.
 const ordered=evidence.sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id)),seen=new Set();
 const distinct=ordered.filter(e=>{const key=e.item.subject==='hanja'?(e.item.family||e.id):e.id;if(seen.has(key))return false;seen.add(key);return true;});
 return distinct.filter(e=>e.confirmedIndependent).sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id)).slice(0,maxItems);
}
/** Maximum-a-posteriori ability with N(grade starting point, 1.35^2) prior. */
export function estimate(evidence=[],priorMean=0,priorSD=1.35){
 // Keep malformed / imported evidence outside both the score and its
 // information denominator; an invalid record must not produce NaN ability.
 const recent=(Array.isArray(evidence)?evidence.slice(0,120):[])
  .filter(e=>e&&typeof e.correct==='boolean'&&Number.isFinite(e.item?.b)&&
   Number.isFinite(e.item?.c)&&e.item.c>=0&&e.item.c<=0.34);
 const mean=clamp(Number.isFinite(priorMean)?priorMean:0,-3,9);
 const sd=Number.isFinite(priorSD)&&priorSD>0?clamp(priorSD,.25,5):1.35;
 let theta=mean,information=0;
 for(let j=0;j<32;j++){
  let score=-(theta-mean)/(sd*sd);
  information=1/(sd*sd);
  for(const {item,correct} of recent){
   if(!item||!Number.isFinite(item.b)||typeof correct!=='boolean')continue;
   const s=logistic(theta-item.b),c=item.c||0;
   const p=clamp(c+(1-c)*s,1e-8,1-1e-8);
   const dp=(1-c)*s*(1-s),variance=p*(1-p);
   score+=((correct?1:0)-p)*dp/variance;
   information+=dp*dp/variance;
  }
  const step=clamp(score/information,-0.6,0.6);
  theta=clamp(theta+step,-3.8,10);
  if(Math.abs(step)<1e-6)break;
 }
 information=1/(sd*sd);
 for(const {item} of recent)information+=fisherInformation(predicted(theta,item),item.c);
 const correctCount=recent.filter(e=>e.correct===true).length;
 return {theta:Number(theta.toFixed(3)),uncertainty:Number((1/Math.sqrt(information)).toFixed(3)),n:recent.length,correct:correctCount,accuracy:recent.length?correctCount/recent.length:0,provisional:true};
}
export function estimateSubject(games,subject,stage=2){
 return estimate(evidenceFor(games,subject),STAGE_DIFFICULTY[stage]??0);
}
/** Descriptive concept gaps, provisional and based on independent first answers. */
export function skillEvidence(games,subject,stage=2){
 const evidence=evidenceFor(games,subject);
 const theta=estimate(evidence,STAGE_DIFFICULTY[stage]??0).theta;
 const groups=new Map();
 for(const e of evidence){
  const skill=e.item.skill;
  const group=groups.get(skill)||{skill,n:0,correct:0,expected:0};
  group.n++;group.correct+=Number(e.correct);group.expected+=predicted(theta,e.item);
  groups.set(skill,group);
 }
 return [...groups.values()].map(g=>({
  skill:g.skill,n:g.n,accuracy:g.correct/g.n,
  // Positive means more mistakes than difficulty-adjusted predictions.
  gap:Number(((g.expected-g.correct)/g.n).toFixed(3)),
  provisional:true
 })).sort((a,b)=>b.gap-a.gap||b.n-a.n||a.skill.localeCompare(b.skill));
}
// A recently assisted answer can pause escalation even though it
// does not enter the ability estimate. Repeating a learned item cannot
// extend an independent streak. Keep the scoring and pacing inputs apart.
function latestDifficulty(games,subject){
 let latest=null;
 for(const [gameId,game] of Object.entries(games||{})){
  for(const [id,record] of Object.entries(game.records||{})){
   const item=itemAt(gameId,id);
   if(item?.subject!==subject)continue;
   const attempts=[...(record.attempts||[])];
   if(record.firstAttempt)attempts.push(record.firstAttempt);
   for(const a of attempts){
    if(!Number.isFinite(a?.at)||typeof a.correct!=='boolean'||a.correct&&a.assisted===false)continue;
    if(!latest||a.at>latest.at)latest={at:a.at,item};
   }
  }
 }
 return latest;
}
export function responseTrend(games,subject,stage=2){
 // Retain earlier band prerequisites even when the 120-item ability
 // window has moved beyond them. estimate() applies its own recency cap.
 const evidence=evidenceFor(games,subject,Infinity);
 const model=estimate(evidence,STAGE_DIFFICULTY[stage]??0);
 const last=latestDifficulty(games,subject);
 const rows=evidence.map(e=>({correct:e.correct,band:e.item.stage,at:e.at}));
 const policy=challengePolicy(model,rows,last?.at);
 const ceiling=challengeCeiling(stage,4,model,policy,rows,
  (theta,band)=>predicted(theta,{b:STAGE_DIFFICULTY[band],c:.18}));
 return {...model,consecutive:policy.streak,accuracy:policy.accuracy,
  challenge:policy.lift,support:policy.support ? .10 : 0,target:policy.target,ceiling,
  scaffold:policy.support?last?.item:null};
}
// This is a recommendation. The saved curriculum selection is unchanged.
export function challengeStage(games,subject,stage){
 if(!Number.isInteger(stage)||stage<1||stage>=4)return stage;
 return responseTrend(games,subject,stage).ceiling;
}
// A range such as 2–4 may contain questions at stages 2 and 4 only.
// Count actual, unseen questions before recommending a new challenge.
export function freshAtStage(entry,records,stage,ceiling=stage){
 return (entry.questionIds||[]).filter(id=>{
  const band=itemAt(entry.id,id)?.stage;
  return !records?.[id]?.seen&&Number.isInteger(band)&&band>=stage&&band<=ceiling;
 }).length;
}

// Editorial tie-breakers within a learner's existing pool. Prefer combining
// quantities, checking evidence or completing a sentence over direct recall.
// Neither the provisional anchors nor the evidence used for scoring are changed.
const transferSkills=new Set([
 'g와 kg 관계','절반과 50%의 단위 연결','4분의 1과 25%의 단위 연결',
 '관찰 근거 확인','관찰 내용과 해석 구별','반응과 행동의 이유 추론',
 '쉬운 문장 완성','두 문장 정보 연결','여러 속성 구분',
 '합계 후 거스름돈','예산 안에서 최대 수','kg에서 g으로 바꿔 빼기',
 '단위를 맞춰 길이 비교','두 안내문의 정보 결합','여러 조건을 모두 만족하는 정보 찾기',
 '한자 독음 구별'
]);
const seededTie=(value,rounds=0)=>{
 let hash=2166136261;
 for(const ch of value)hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
 return (hash+Math.imul(rounds%97,2654435761)>>>0)/4294967296;
};
/**
 * Select diverse, age-appropriate questions near the student's current challenge.
 * "review" chooses due/previously attempted questions before new material.
 * Previous answers and paper-specific 25-item exams are handled by the caller.
 */
export function selectQuestions({game,candidates,profile,size,stage,who,strategy='adaptive',exclude=[],positionOffset=0,roundSize=size}){
 if(!game||typeof game.id!=='string'||!SUBJECTS.has(game.subject)||!Array.isArray(candidates)||!candidates.length||
    !Number.isInteger(size)||size<1||!Number.isInteger(positionOffset)||positionOffset<0||
    !Number.isInteger(roundSize)||roundSize<size||positionOffset+size>roundSize||
    !Array.isArray(exclude)||exclude.some(id=>typeof id!=='string'))return [];
 if(candidates.some(q=>!itemAt(game.id,q.id)))return [];
 const excluded=new Set(exclude),records=profile?.games?.[game.id]?.records||{};
 const observedFamilies=new Set(Object.entries(records).filter(([,r])=>r?.seen).map(([id])=>itemAt(game.id,id)?.family).filter(Boolean));
 // The candidate ceiling may change during an adventure. Use the
 // learner's original stage as the prior rather than re-scoring every
 // previous answer with a prior based on the very preview it unlocked.
 const origin=profile?.stageSelections?.[game.subject]?.stage??stage;
 const trend=responseTrend(profile?.games||{},game.subject,origin);
 const model=trend;
 const extend=who==='tae'&&strategy==='adaptive'&&!trend.support&&(
   game.id==='hanja-h8'||origin>=3&&(game.adventure||game.stage>=origin));
 const lastSkill=extend&&exclude.length?itemAt(game.id,exclude.at(-1))?.skill:null;
 const skillNeeds=new Map(skillEvidence(profile?.games||{},game.subject,stage).filter(g=>g.n>=3).map(g=>[g.skill,g.gap]));
 const recent=evidenceFor(profile?.games||{},game.subject,15);
 const recentSkills=new Map(),recentModes=new Map(),recentPatterns=new Map();
 const questionById=new Map((game.questions||[]).map(q=>[q.id,q]));
 for(const e of recent){
  recentSkills.set(e.item.skill,(recentSkills.get(e.item.skill)||0)+1);
  recentModes.set(e.item.mode||'choice',(recentModes.get(e.item.mode||'choice')||0)+1);
  if(e.id.startsWith(game.id+':')){
   const past=questionById.get(e.id.slice(game.id.length+1));
   const pattern=questionPattern(past);
   if(pattern)recentPatterns.set(pattern,(recentPatterns.get(pattern)||0)+1);
  }
 }
 const chosen=[],usedSkills=new Map(),usedModes=new Map(),usedFamilies=new Set(),usedPatterns=new Map();
 // Re-ranking the remaining tail cannot introduce a second form of the
 // same character already answered in the fixed prefix.
 for(const id of excluded){
  const family=itemAt(game.id,id)?.family;
  if(family)usedFamilies.add(family);
 }
 const cycle=roundSize===3?[.84,.76,.69]:[.84,.77,.72,.67,.75];
 const rounds=profile?.games?.[game.id]?.finishedRounds||0;
 for(let i=0;i<size;i++){
  const remaining=candidates.filter(q=>!excluded.has(q.id)&&!chosen.includes(q.id)&&
   (!itemAt(game.id,q.id).family||!usedFamilies.has(itemAt(game.id,q.id).family)));
  if(!remaining.length)break;
  const fresh=remaining.filter(q=>!records[q.id]?.seen&&
   (!itemAt(game.id,q.id).family||!observedFamilies.has(itemAt(game.id,q.id).family)));
  const due=remaining.filter(q=>records[q.id]?.seen);
  // Exhaust unseen, independent items before cycling back. A partially
  // fresh pool must not lose to familiar distractors on a score tie.
  const needHelp=i===0&&trend.support;
  const canRecover=fresh.some(q=>itemAt(game.id,q.id).b<=(trend.scaffold?.b??Infinity));
  let pool=strategy==='review'&&due.length?due:
   fresh.length&&(!needHelp||canRecover)?fresh:remaining;
  if(extend&&game.adventure){
   // A lower-level sequence may have the same chance of success as a
   // harder multiple-choice item. Prefer an attainable, untried application
   // at the selected stage. Keep simpler options available for a recovery.
   const atStage=fresh.filter(q=>{
    const item=itemAt(game.id,q.id);
    return item.stage>=origin&&predicted(model.theta,item)>=(item.c===0 ? .48 : .54);
   });
   if(atStage.length)pool=atStage;
  }
  const index=(positionOffset+i)%cycle.length;
  const target=trend.support?trend.target:
   practiceTarget(who,clamp(cycle[index]-trend.challenge,.58,.88),strategy==='review');
  // Re-rank only the unattempted tail. On difficulty, prefer a related
  // easier example before increasing the demand again.
  const help=i===0?trend.scaffold:null;
  const ranked=pool.map(q=>{
   const item=itemAt(game.id,q.id),p=predicted(model.theta,item);
   const seen=records[q.id]?.seen||0;
   const bridge=help ? (item.b>help.b ? .38 : 0)-(item.skill===help.skill ? .18 : 0) : 0;
   const mode=item.mode||'choice',difficulty=2.5*Math.abs(p-target)+bridge;
   const skillPenalty=(usedSkills.get(item.skill)||0)*0.28;
   const modePenalty=(usedModes.get(mode)||0)*0.20;
   const historyPenalty=(recentSkills.get(item.skill)||0)*0.028+(recentModes.get(mode)||0)*0.016;
   const repeated=seen?0.23+Math.min(5,seen)*0.13:0;
   const familyPenalty=item.family&&observedFamilies.has(item.family)?0.20:0;
   const needBonus=Math.min(0.25,Math.max(0,skillNeeds.get(item.skill)||0)*0.55);
   // Diversify the visible story/prompt templates as well as the topic and tap mode.
   const variation=patternPenalty(q,usedPatterns,recentPatterns);
   // Rotate near-ties across completed rounds; never randomize source IDs on reload.
   const tie=seededTie(q.id,rounds)*0.06;
   // Small preference among accessible items. Do not drill the same skill
   // after every correct answer when the remaining tail is re-ranked.
   const apply=extend&&!seen&&p>=.54&&transferSkills.has(item.skill) ? .14 : 0;
   const repeatSkill=i===0&&lastSkill&&item.skill===lastSkill ? .065 : 0;
   // Optimize expected gain only inside the available, age-appropriate
   // practice pool. The very first item establishes the baseline. A prompt
   // for help or a scheduled recall keeps the instructional priority.
   const gain=model.n>0&&!trend.support&&strategy==='adaptive'&&!seen&&
    !(item.family&&observedFamilies.has(item.family))&&p>=.48 ?
    varianceReduction(p,item.c,model.uncertainty) : 0;
   return {q,score:difficulty+skillPenalty+modePenalty+historyPenalty+repeated+familyPenalty+variation-needBonus+tie-apply+repeatSkill-gain};
  }).sort((a,b)=>a.score-b.score||a.q.id.localeCompare(b.q.id));
  const pick=ranked[0].q,item=itemAt(game.id,pick.id);
  chosen.push(pick.id);
  if(item.family)usedFamilies.add(item.family);
  usedSkills.set(item.skill,(usedSkills.get(item.skill)||0)+1);
  usedModes.set(item.mode||'choice',(usedModes.get(item.mode||'choice')||0)+1);
  const pattern=questionPattern(pick);
  if(pattern)usedPatterns.set(pattern,(usedPatterns.get(pattern)||0)+1);
 }
 return chosen.length===size?chosen:[];
}
export function growthProbability(model,nextStage){
 if(!model||!Object.hasOwn(STAGE_DIFFICULTY,nextStage))return null;
 return predicted(model.theta,{b:STAGE_DIFFICULTY[nextStage],c:0.18});
}
/** Optional parent-visible suggestion; never changes a child's grade selection. */
export function workbookRecommendation(profile,grade){
 const grades=['K','G1','G2','G3','G4','G5','G6','M','M1','M2','M3'];
 const pos=grades.indexOf(grade);
 if(pos<0||pos===grades.length-1)return null;
 const answers=evidenceFor(profile?.games||{},'math',120).filter(e=>e.item.gradeBand===grade);
 if(answers.length<12)return null;
 const last=answers.slice(0,20),accuracy=last.filter(a=>a.correct).length/last.length;
 const stage=grade==='K'?1:grade==='G1'?3:4;
 const model=estimateSubject(profile?.games||{},'math',stage);
 const success=predicted(model.theta,{b:GRADE_DIFFICULTY[grades[pos+1]],c:0.1});
 return accuracy>=0.8&&success>=0.55?{next:grades[pos+1],accuracy,distinct:answers.length,probability:success}:null;
}
