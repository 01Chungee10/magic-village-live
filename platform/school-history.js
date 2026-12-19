import {exportEvents} from './response-log.js';
import {read} from './learner.js';
import {responseText,answerText} from './activities.js';
import {preparePool} from './pool-content.js';
import {prepareLesson} from './lesson-book.js';
import {probability} from './route-irt.js?v=59';

function digest(v){
 let h=2166136261;
 for(const c of JSON.stringify(v)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
 return 'content-'+(h>>>0).toString(16).padStart(8,'0');
}
const cache=new Map();
async function load(gameId){
 if(!/^[a-z][a-z0-9-]{0,79}$/.test(gameId))return null;
 if(cache.has(gameId))return cache.get(gameId);
 try{
   const r=await fetch(new URL('../games/'+gameId+'/game.json?v=concept-baskets-v47-20261108',import.meta.url));
   if(!r.ok)return null;
   const g=preparePool(prepareLesson(await r.json()));
   const entry={subject:g.subject,title:g.title,questions:new Map(g.questions.map(q=>[q.id,q]))};
   cache.set(gameId,entry);
   return entry;
 }catch{return null}
}
function format(event,game){
 const q=game?.questions?.get(event.questionId);
 const versionOK=q&&(!event.itemVersion||event.itemVersion===digest(q));
 const prompt=q?[q.title,q.story,q.prompt].filter(Boolean).join(' · '):event.questionId;
 let response=event.response==null?'':JSON.stringify(event.response),solution='';
 if(versionOK){
   try{solution=answerText(q);if(event.response!=null)response=responseText(q,event.response)}catch{}
 }
 const item={b:event.difficulty,c:event.guessing};
 const probabilityAt=probability(event.thetaBefore,item);
 return {
  id:event.eventId,who:event.learnerKey,source:'school',subject:event.subject||game?.subject||'',skill:event.skill||q?.skill||game?.title||'',
  itemId:event.gameId+':'+event.questionId,itemVersion:event.itemVersion,session:event.sessionId,event:event.eventType,
  correct:event.isCorrect,assisted:event.assistanceUsed,hintUsed:event.hintUsed,independent:!!event.independentFirst,
  at:event.submittedAt,shownAt:event.presentedAt,ms:event.responseMs,
  model:event.modelVersion,b:item.b,c:item.c,thetaBefore:event.thetaBefore,thetaAfter:event.thetaAfter,
  expected:probabilityAt==null?null:+probabilityAt.toFixed(4),attempt:event.attemptIndex,
  prompt:versionOK?prompt:(game?.title||'배움터')+' · '+event.questionId,solution,response,
  context:event.summaryOnly?'과거에 남은 채점 요약':!versionOK?'원문 버전을 확인할 수 없어 답은 저장된 값으로 표시합니다.':'',
  rawResponse:event.response,summaryOnly:!!event.summaryOnly
 };
}
export async function readSchool(who,{submittedOnly=false,skipIds=null}={}){
 const rows=await exportEvents(),unique=new Map();
 for(const {event:e} of rows)if(e.learnerKey===who&&!skipIds?.has(e.eventId))unique.set(e.eventId,e);
 // Older devices or a restored backup may have only first/recent outcomes.
 // Keep them labelled; never synthesize missing responses or dates.
 const games=submittedOnly?{}:read('sparkle-learning-progress-v3')?.profiles?.[who]?.games||{};
 for(const [gameId,game] of Object.entries(games)){
  for(const [questionId,record] of Object.entries(game?.records||{})){
   for(const a of [record?.firstAttempt,...(Array.isArray(record?.attempts)?record.attempts:[])]){
    if(!a?.id||unique.has(a.id)||!Number.isSafeInteger(a.at)||typeof a.correct!=='boolean')continue;
    unique.set(a.id,{eventId:a.id,learnerKey:who,gameId,questionId,sessionId:a.roundId,eventType:'answer',
     isCorrect:a.correct,assistanceUsed:a.assisted===true,independentFirst:false,
     submittedAt:a.at,presentedAt:null,responseMs:a.durationMs??null,summaryOnly:true});
   }
  }
 }
 const queue=[...new Set([...unique.values()].map(e=>e.gameId))],loaded=new Map();
 async function batch(){while(queue.length){const id=queue.shift();loaded.set(id,await load(id))}}
 await Promise.all(Array.from({length:Math.min(4,queue.length)},batch));
 return [...unique.values()].map(e=>format(e,loaded.get(e.gameId)));
}
