// Only selection uses these thresholds. Difficulty anchors are editorial,
// so this is neither a grade placement rule nor a population-based score.
// Each caller supplies newest-first, distinct, independently answered items
// on its own scale. A later need for help pauses escalation, never changes θ.
export function challengePolicy(model,rows,lastDifficulty=-Infinity){
 const recent=rows.slice(0,8);
 const accuracy=recent.length?recent.filter(r=>r.correct).length/recent.length:0;
 const blocked=Number.isFinite(lastDifficulty)&&lastDifficulty>=(recent[0]?.at??-Infinity);
 const stop=recent.findIndex(r=>!r.correct||r.at<=lastDifficulty);
 const streak=blocked?0:stop<0?recent.length:stop;
 const support=blocked||(recent.length>0&&(!streak||recent.length>=4&&accuracy<.5));
 const strong=!support&&streak>=4&&accuracy>=.75&&model.n>=5;
 const sustained=strong&&streak>=6&&accuracy>=.875&&model.n>=14&&model.uncertainty<.95;
 const lift=support ? 0 : sustained ? .13 : strong ? .09 : streak>=2 ? .045 : 0;
 const target=support ? .85 : Math.round(1000*(.78-lift))/1000;
 return {streak,accuracy,support,strong,sustained,lift,target};
}

// This changes only the question selector. It never adds observations
// to the model and cannot open a new stage or create a reward.
export function practiceTarget(who,target,support){
 if(who!=='tae'||support)return target;
 return Math.max(.58,Math.round(1000*(target-.06))/1000);
}

// Move one band at a time. No number of wins on the starting band can
// substitute for independent evidence on the intervening band. A modest
// uncertainty discount prevents an early streak from opening a large gap.
export function challengeCeiling(base,maximum,model,policy,rows,forecast){
 if(!policy.strong||model.n<6)return base;
 let ceiling=base;
 for(let band=base;band<maximum;band++){
  if(band>base&&!policy.sustained)break;
  const checks=rows.filter(r=>r.band===band&&!r.scaffold).slice(0,8);
  const required=band===base?3:6;
  if(checks.length<required||checks.filter(r=>r.correct).length/checks.length<.75)break;
  const p=forecast(model.theta-.25*model.uncertainty,band+1);
  if(!Number.isFinite(p)||p<.58)break;
  ceiling=band+1;
 }
 return ceiling;
}
