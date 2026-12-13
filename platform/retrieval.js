export const DAY_MS=24*60*60*1000;
export const SUCCESS_INTERVAL_DAYS=Object.freeze([2,4,7,14,30]);

export function independentAttempts(record){
 return (record?.attempts||[])
  .filter(a=>a?.assisted!==true&&typeof a.correct==='boolean'&&Number.isFinite(a.at))
  .slice().sort((a,b)=>a.at-b.at||String(a.id).localeCompare(String(b.id)));
}

/** Confirmed first/recall responses; older records without assistance provenance are unknown. */
export function confirmedIndependentAttempts(record){
 return independentAttempts(record).filter(a=>a.assisted===false);
}

export function reviewStatus(record,now=Date.now(),{factor=1}={}){
 // Only scored responses affect recall. Feedback retries live in the event journal.
 // A recent hint supersedes an older success and restarts the spacing ladder.
 if(!record)return {due:false,last:null,streak:0,intervalDays:0,priority:0};
 const attempts=(record.attempts||[]).filter(a=>
  typeof a?.assisted==='boolean'&&typeof a.correct==='boolean'&&Number.isFinite(a.at)
 ).sort((a,b)=>a.at-b.at||String(a.id).localeCompare(String(b.id)));
 const last=attempts.at(-1);
 if(!last)return {due:Boolean(record.seen),last:null,streak:0,intervalDays:0,priority:record.seen?1:0,reason:'unknown'};
 if(last.assisted||!last.correct)return {
  due:true,last,streak:0,intervalDays:0,priority:last.correct?2:3,reason:last.correct?'hint':'retry'
 };
 let streak=0;
 for(let i=attempts.length-1;i>=0&&attempts[i].correct&&!attempts[i].assisted;i--)streak++;
 const baseIntervalDays=SUCCESS_INTERVAL_DAYS[Math.min(SUCCESS_INTERVAL_DAYS.length-1,Math.max(0,streak-1))];
 const safeFactor=Number.isFinite(factor)?Math.max(.65,Math.min(1.6,factor)):1;
 const intervalDays=Math.max(1,Math.round(baseIntervalDays*safeFactor*2)/2);
 return {due:last.at<=now-intervalDays*DAY_MS,last,streak,intervalDays,baseIntervalDays,priority:1,reason:'spaced'};
}

export function isReviewDue(record,now=Date.now(),options){return reviewStatus(record,now,options).due;}
