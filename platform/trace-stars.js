// Keep a bounded set of the best outcomes, not a counter of submissions.
// The wallet can restore these keys without a copy of the child's answers.
// No school or unit-garden keys here: those already have a scoring ledger.
const soloValue=new Map(),scopes=new Map();
function allow(scope,item,value=6){
 if(!scopes.has(scope))scopes.set(scope,[]);
 scopes.get(scope).push(item);
 soloValue.set(scope+':'+item,value);
}
// The compact allowlist keeps the full question bank out of the wallet.
for(const [subject,prefix,topics] of [
 ['math','ma','count compare split add box times shape space measure time pattern data'],
 ['korean','kr','sound words story clues talk'],
 ['life','lf','nature lab town care move'],
 ['english','en','sound words action story'],
 ['hanja','hj','world way life']
]){
 for(const topic of topics.split(' '))for(const grade of [0,1,2])for(const slot of [0,1,2,3,4,5]){
  allow('early:'+subject,prefix+'-'+topic+'-'+grade+':'+slot,[2,3,5].includes(slot)?10:6);
 }
}
for(const [house,subject] of Object.entries({post:'math',library:'korean',academy:'math',garden:'life',harbor:'math'})){
 for(const grade of [0,1,2])for(const variant of [0,1])allow('festival:'+subject,'festival-'+house+'-'+grade+'-'+variant);
}
for(const variant of [0,1,2]){
 for(const level of ['easy','hard']){
  for(const task of ['stamps','packing'])allow('post:math','post-'+task+'-'+variant+'-'+level);
  allow(level==='hard'&&variant>0?'post:math':'post:korean','post-route-'+variant+'-'+level);
 }
 allow('post:korean','post-dialogue-'+variant);
}
for(const id of ['rose-4','rose-6','moon-4','moon-6','bottle-4','both-6','counter-6','either-6'])allow('post:math','post-sort-'+id);

const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const best=(a,b)=>a==='solo'||b==='solo'?'solo':a==='supported'||b==='supported'?'supported':undefined;
const value=(key,win)=>win==='solo'?soloValue.get(key):win==='supported'?4:0;
const time=v=>Number.isSafeInteger(v)&&v>=0;
function evidence(entry){
 // Old indexes retain first independent observations and unaided study
 // wins. lastCorrect can come from a practice bank, so it is never proof.
 if(time(entry?.study?.win)||entry?.first?.correct===true&&time(entry.first.at))return 'solo';
 return best(entry?.win);
}
export function observeWin(entry,row){
 if(row.practice!==false||row.reference||row.correct!==true||!['answer','retry'].includes(row.event))return;
 if(!soloValue.has(row.source+':'+row.subject+':'+row.itemId))return;
 entry.win=best(evidence(entry),row.event==='answer'&&row.assisted===false?'solo':'supported');
}
// Only display an increase after the index write succeeds. A restored win
// may already have paid out on a different device.
export function starDelta(row,previous,current){
 if(row.correct!==true||row.practice||row.reference)return 0;
 const key=row.source+':'+row.subject+':'+row.itemId;
 if(!soloValue.has(key))return 0;
 let backup;
 try{
  backup=JSON.parse(globalThis.localStorage.getItem('sparkle-rewards-v1'))?.profiles?.[row.who]?.wins?.[key];
 }catch{return 0}
 return Math.max(0,value(key,evidence(current))-value(key,best(evidence(previous),backup)));
}
export function traceWins(who){
 if(!['tae','se'].includes(who))throw Error('아이를 선택해 주세요.');
 const wins={};
 for(const [scope,ids] of scopes){
  let index;
  try{index=JSON.parse(globalThis.localStorage.getItem('mv-trace-items-v1:'+who+':'+scope))}catch{continue}
  if(!plain(index))continue;
  for(const id of ids){
   const win=evidence(index[id]);
   if(win)wins[scope+':'+id]=win;
  }
 }
 return wins;
}
export function validateWins(wins){
 const invalid=()=>{throw Error('학습 별 기록을 확인해 주세요.')};
 if(!plain(wins)||Object.keys(wins).length>soloValue.size)invalid();
 const checked={};
 for(const [key,win] of Object.entries(wins)){
  if(!soloValue.has(key)||(win!=='solo'&&win!=='supported'))invalid();
  checked[key]=win;
 }
 return checked;
}
export function mergeWins(a,b){
 const wins=validateWins(a);
 for(const [key,win] of Object.entries(validateWins(b)))wins[key]=best(wins[key],win);
 return wins;
}
export function traceStars(who,wins={}){
 const merged=mergeWins(traceWins(who),wins);
 return Object.entries(merged).reduce((total,[key,win])=>total+value(key,win),0);
}
