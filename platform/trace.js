import {VERSION,estimate,probability,rank} from './route-irt.js?v=60';
import {observeStudy} from './study.js?v=60';
import {observeWin,starDelta} from './trace-stars.js';

// Device-local append-only trace. Only paired devices exchange results via trace-sync.
// Write each action to a journal before yielding control; archive transactions
// remove journal entries only after IndexedDB reports successful completion.
const PREFIX='mv-trace-row-v1:',INDEX='mv-trace-items-v1:',DATABASE='magic-village-trace-v1';
const ram=new Map(),fallback=new Map();
const key=(who,source,subject)=>INDEX+who+':'+source+':'+subject;
const round=x=>Math.round(x*10000)/10000;
let opening,warning='';
function storage(){try{return globalThis.localStorage}catch{return null}}
function note(message){
 warning=message;
 if(!globalThis.document?.body)return;
 let b=document.getElementById('trace-problem');
 if(!b){
  b=document.createElement('button');b.id='trace-problem';b.type='button';b.setAttribute('role','alert');
  b.style.cssText='position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483600;background:#fff1bd;color:#502e35;border:2px solid #834035;padding:10px 14px;min-width:min(92vw,360px);border-radius:10px;font:600 15px/1.4 system-ui;cursor:pointer';
  b.onclick=()=>b.remove();document.body.append(b);
 }
 b.textContent=message+'  ×';
}
export const traceWarning=()=>warning;
export function sessionId(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
function dataBase(){
 if(!globalThis.indexedDB)return Promise.resolve(null);
 if(!opening)opening=new Promise((resolve,reject)=>{
  const req=indexedDB.open(DATABASE,1);
  req.onupgradeneeded=()=>{const s=req.result.createObjectStore('actions',{keyPath:'id'});s.createIndex('person','who')};
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('기록 보관함을 다시 열어 주세요.'));
  req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();opening=null};resolve(req.result)};
 }).catch(e=>{opening=null;throw e});
 return opening;
}
async function archive(row){
 try{
  const db=await dataBase();if(!db)return;
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('actions','readwrite');tx.objectStore('actions').put(row);
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);
  });
  storage()?.removeItem(PREFIX+row.id);ram.delete(row.id);
 }catch{if(ram.has(row.id))note('기록을 저장하지 못했어요. 기기 저장 공간을 확인해 주세요.')}
}
function pending(){
 const s=storage(),out=[];
 if(s)try{
  for(let i=0;i<s.length;i++){
   const k=s.key(i);if(!k?.startsWith(PREFIX))continue;
   try{const r=JSON.parse(s.getItem(k));if(r?.id&&PREFIX+r.id===k)out.push(r)}catch{warning='일부 임시 기록을 불러오지 못했어요.'}
  }
 }catch{warning='이 브라우저에서는 기기 기록을 읽을 수 없어요.'}
 return out;
}
function index(who,source,subject){
 const k=key(who,source,subject);
 if(fallback.has(k))return fallback.get(k);
 try{
  const d=JSON.parse(storage()?.getItem(k)||'null');
  if(d&&typeof d==='object'&&!Array.isArray(d))return d;
 }catch{}
 return {};
}
function setIndex(k,d){
 try{const s=storage();if(!s)throw Error();s.setItem(k,JSON.stringify(d));fallback.delete(k);return true}
 catch{fallback.set(k,d);note('기록 저장 공간이 부족해요. 내역을 내려받아 두세요.');return false}
}
function model(items){
 return estimate(Object.values(items).filter(x=>x?.first).map(x=>x.first));
}
export function ability(who,source,subject){return model(index(who,source,subject))}
export function chooseByFit(who,source,subject,candidates,target=.72){
 const rows=index(who,source,subject);
 return rank(model(rows),candidates,rows,target);
}
export function historyIndex(who,source,subject){return index(who,source,subject)}
const text=x=>x==null?'':String(x);
const festivalId=/^festival-(post|library|academy|garden|closet|harbor|finale|choice)-([012])-([01])$/;
const festivalSubjects=['math','korean','life'];
const storyId=/^story-([2-6])-([0-5])-([0-2])-([01])-(pick|assign|order|build|choose|design)$/;
// Later chapters are practice. Their judgments never feed the calibrated-item index.
export function storyFields(r){
 const match=storyId.exec(r.itemId);
 if(r.source!=='season'||!match||!r.practice||r.independent!==false||r.b!==null||r.c!==0||
    !['hint','answer','retry'].includes(r.event))return null;
 const [,n,i,g,v,mode]=match;
 const creative=mode==='choose'||mode==='design';
 if((creative||r.event==='hint')?r.correct!==null:typeof r.correct!=='boolean')return null;
 return {n:Number(n),i:Number(i),g:Number(g),v:Number(v),mode,creative};
}
// Existing family rules used answer/retry with a null score. Derive the same
// disposition for old rows and new exports, never trust a user-supplied label.
export function activityKind(r){
 if(!['answer','retry'].includes(r.event)||r.correct!==null||r.practice!==true||r.independent!==false)return '';
 if(r.source==='post'&&r.subject==='math'&&r.itemId==='post-family-make')return 'creation';
 if(r.source==='season'){
  const fields=storyFields(r);
  return fields?.creative?(fields.mode==='choose'?'choice':'creation'):'';
 }
 if(r.source!=='festival')return '';
 const house=festivalId.exec(r.itemId)?.[1];
 return house==='closet'?'creation':house==='choice'||house==='finale'?'choice':'';
}
export function validFestivalTrace(r){
 const house=festivalId.exec(r.itemId)?.[1];
 if(!house||r.mode!=='festival'||!festivalSubjects.includes(r.subject)||!['answer','retry','hint'].includes(r.event))return false;
 if(['closet','finale','choice'].includes(house)){
  return r.practice===true&&r.independent===false&&r.correct===null&&r.b===null&&r.c===0;
 }
 return Number.isFinite(r.b)&&Math.abs(r.b)<=15&&Number.isFinite(r.c)&&r.c>=0&&r.c<=.5&&
   (r.event==='hint'?r.correct===null:typeof r.correct==='boolean');
}
// Only compact, bounded values can cross devices. Never turn an imported
// prompt, response string, file path or arbitrary property into a decoration.
export function artworkField(r){
 const match=festivalId.exec(r.itemId),a=r.artwork;
 if(r.source!=='festival'||!match||!validFestivalTrace(r)||r.event==='hint'||
   !Array.isArray(a)||!a.length||a.length>6||!Array.from(a).every(Number.isSafeInteger))return null;
 const [,house,level,variant]=match,grade=Number(level);
 if(house==='closet'||house==='choice'){
  return a.length===6&&a.every(n=>n>=0&&n<=3)?{grade,field:'flags'}:null;
 }
 if(house==='finale')return a.length===1&&[1,2].includes(a[0])?{grade,field:'ending'}:null;
 if(r.correct!==true)return null;
 if(house==='garden')return a.length===1&&a[0]>=1&&a[0]<=3?{grade,field:'bloom'}:null;
 if(house==='academy'&&variant==='0'){
  const bundles=[[1,2],[2,3,5],[2,4,6]][grade],count=[0,3,4][grade];
  if((!count||a.length===count)&&a.every(n=>bundles.includes(n))&&
      a.reduce((total,n)=>total+n,0)===[5,11,16][grade])return {grade,field:'lights'};
 }
 return null;
}
function updateIndex(items,r){
 if(r.reference||activityKind(r))return;
 const previous=Object.hasOwn(items,r.itemId)?items[r.itemId]:null;
 const entry=previous?{...previous}:{answers:0,hints:0};
 if(r.event==='hint')entry.hints++;
 else{entry.answers++;entry.lastCorrect=r.correct}
 if(r.independent&&!entry.first)entry.first={correct:r.correct,b:r.b,c:r.c,at:r.at};
 observeStudy(entry,r);
 observeWin(entry,r);
 entry.at=r.at;items[r.itemId]=entry;
}
export function recordTrace(input){
 const {who,source,subject,skill,itemId,event}=input;
 if(!['se','tae'].includes(who)||!['answer','retry','hint'].includes(event)||!itemId||['constructor','prototype','__proto__'].includes(itemId))throw Error('풀이 항목을 확인해 주세요.');
 const at=Date.now(),shownAt=Number.isFinite(input.shownAt)?Math.min(input.shownAt,at):null;
 const table=index(who,source,subject),prior=table[itemId],before=model(table);
 const b=Number.isFinite(input.b)?input.b:null,c=Number.isFinite(input.c)?input.c:0;
 const practice=!!input.practice||source==='practice'||input.mode==='practice',assisted=!!input.assisted||event!=='answer';
 const correct=event==='hint'?null:typeof input.correct==='boolean'?input.correct:null;
 const independent=event==='answer'&&!input.reference&&!practice&&!assisted&&!prior&&correct!==null&&probability(0,{b,c})!=null;
 const row={
  v:1,id:sessionId(),who,source,subject,skill:text(skill),itemId,session:text(input.session),
  event,correct,practice,independent,assisted,at,shownAt,ms:shownAt===null?null:Math.max(0,at-shownAt),
  ...(input.reference?{reference:true}:{}),
  prompt:text(input.prompt),response:text(input.response),solution:text(input.solution),
  attempt:(prior?.answers||0)+(event==='hint'?0:1),b,c,
  model:VERSION,thetaBefore:practice?null:before.theta,
  expected:practice||probability(before.theta,{b,c})==null?null:round(probability(before.theta,{b,c})),
  ...(input.context?{context:text(input.context)}:{}),...(input.options?{options:input.options.map(text)}:{})
 };
 if(source==='early'||source==='festival'){
   row.mode=source==='festival'?'festival':input.mode||(practice?'practice':'lesson');
   if(event==='hint')row.trigger=input.trigger==='auto'?'auto':'request';
   if(input.reason)row.reason=text(input.reason);
   if(event==='answer'&&!practice){
    row.tick=Object.values(table).reduce((t,v)=>Math.max(t,(v?.study?.last||0)+1),at);
   }
 }
 if(source==='season'){
  if(!storyFields(row))throw Error('이야기 기록을 확인해 주세요.');
  row.mode='season';
  // A retry belongs to a particular run, even after a page reload.
  if(Number.isSafeInteger(input.attempt)&&input.attempt>=0)row.attempt=input.attempt;
  if(event==='hint')row.trigger=input.trigger==='auto'?'auto':'request';
  if(input.selection)row.selection=input.selection.slice();
 }
 if(source==='festival'&&!validFestivalTrace(row))throw Error('축제의 활동 기록을 확인해 주세요.');
 if(input.artwork!=null){
  if(!artworkField({...row,artwork:input.artwork}))throw Error('작품 정보를 확인해 주세요.');
  row.artwork=input.artwork.slice();
 }
 const activity=activityKind(row);
 if(activity){row.activity=activity;row.attempt=null}
 updateIndex(table,row);
 const after=independent?model(table):before;
 row.thetaAfter=practice?null:after.theta;
 row.uncertainty=practice?null:after.uncertainty;
 let saved=true;
 try{
  const s=storage();if(!s)throw Error();
  s.setItem(PREFIX+row.id,JSON.stringify(row));
 }catch{
  saved=false;ram.set(row.id,row);note('저장이 제한되어 기록이 사라질 수 있어요.');
 }
 let earned=0;
 if(!activity&&!row.reference&&source!=='season'){
  if(setIndex(key(who,source,subject),table))earned=starDelta(row,prior,table[itemId]);
  if(source==='early'||source==='festival'||source==='post')markSize(who,source,subject,table);
 }
 void archive(row);
 globalThis.dispatchEvent?.(new Event('magic-trace-recorded'));
 return {...row,saved,earned};
}
export async function readLocal(who){
 const rows=new Map(),add=r=>{if(r?.who===who&&r.id)rows.set(r.id,r)};
 const buffer=pending();buffer.forEach(add);for(const row of ram.values())add(row);
 try{
  const db=await dataBase();
  if(db){
   const archived=await new Promise((resolve,reject)=>{
    const read=db.transaction('actions','readonly').objectStore('actions').index('person').getAll(who);
    read.onsuccess=()=>resolve(read.result);read.onerror=()=>reject(read.error);
   });
   archived.forEach(add);
  }
 }catch{note('기록 보관함을 열지 못해 일부 내역만 표시해요.')}
 for(const row of buffer)void archive(row);
 return [...rows.values()];
}
// Rebuild once from the journal so pre-wardrobe guided successes count too.
const catalogKey=who=>'mv-trace-index-v3:'+who;
const earlySubjects=['math','korean','life','english','hanja'];
// Preserve the original early keys for browsers with a cached v60 bundle.
function indexSizes(who){
 const sizes={};
 for(const subject of earlySubjects)sizes[subject]=Object.keys(index(who,'early',subject)).length;
 for(const subject of festivalSubjects)sizes['festival:'+subject]=Object.keys(index(who,'festival',subject)).length;
 for(const subject of ['math','korean'])sizes['post:'+subject]=Object.keys(index(who,'post',subject)).length;
 return sizes;
}
function markSize(who,source,subject,table){
 const scope=source==='early'?subject:source+':'+subject;
 try{
  const s=storage(),info=JSON.parse(s.getItem(catalogKey(who)));
  if(info&&typeof info==='object'&&info[scope]!==Object.keys(table).length){
   info[scope]=Object.keys(table).length;s.setItem(catalogKey(who),JSON.stringify(info));
  }
 }catch{}
}
// Local storage is a cache of the journal. Replaying must never mint another
// observation or replace a more recent write made by another tab.
function rebuild(who,rows){
 const batches=new Map();
 const sorted=[...rows].sort((a,b)=>(a.tick??a.at)-(b.tick??b.at)||a.at-b.at||a.id.localeCompare(b.id));
 for(const r of sorted){
  if(r.who!==who||!['early','garden','post','practice','festival'].includes(r.source)||!r.itemId||
     ['__proto__','constructor','prototype'].includes(r.itemId))continue;
  const k=key(who,r.source,r.subject);
  if(!batches.has(k))batches.set(k,{source:r.source,subject:r.subject,items:Object.create(null)});
  updateIndex(batches.get(k).items,r);
 }
 for(const [k,{source,subject,items}] of batches){
  const current=index(who,source,subject);
  let changed=false;
  for(const [id,v] of Object.entries(items)){
   const old=current[id];
   if(old&&(old.at>v.at||old.answers>v.answers||old.hints>v.hints||old.first&&!v.first))continue;
   if(JSON.stringify(old)!==JSON.stringify(v)){current[id]=v;changed=true}
  }
  if(changed)setIndex(k,current);
 }
 if(!warning)try{
  const sizes=indexSizes(who);
  storage()?.setItem(catalogKey(who),JSON.stringify(sizes));
 }catch{}
}
export async function restoreIndex(who){
 if(!['tae','se'].includes(who))throw Error('아이를 선택해 주세요.');
 try{
   const sizes=JSON.parse(storage()?.getItem(catalogKey(who))||'null');
   if(sizes&&Object.entries(indexSizes(who)).every(([scope,n])=>sizes[scope]===n))return;
 }catch{}
 rebuild(who,await readLocal(who));
}
// Called by the parent import and paired family synchronization. A single
// add-only transaction leaves existing rows untouched, even across tabs.
export async function addArchive(who,rows){return (await addArchiveRows(who,rows)).length}
export async function addArchiveRows(who,rows){
 if(!['tae','se'].includes(who)||!Array.isArray(rows)||rows.some(r=>r.who!==who))throw Error('아이를 확인해 주세요.');
 if(!rows.length)return [];
 const db=await dataBase();
 if(!db)throw Error('이 기기에서 기록 보관함을 열 수 없어요.');
 const queued=new Set(pending().map(r=>r.id));
 const added=[];
 try{storage()?.removeItem(catalogKey(who))}catch{}
 await new Promise((resolve,reject)=>{
  const tx=db.transaction('actions','readwrite'),store=tx.objectStore('actions');
  tx.oncomplete=resolve;
  tx.onabort=()=>reject(Error('가져오지 못했어요. 저장 공간과 파일을 확인해 주세요.'));
  try{
   const checked=new Set();
   for(const row of rows){
    if(queued.has(row.id)||checked.has(row.id))continue;
    checked.add(row.id);
    const read=store.getKey(row.id);
    read.onsuccess=()=>{if(read.result===undefined){store.add(row);added.push(row)}};
   }
  }catch{tx.abort()}
 });
 return added;
}
export async function readAll(who){
 if(!['tae','se'].includes(who))throw Error('아이를 선택해 주세요.');
 const local=await readLocal(who);
 rebuild(who,local);
 let school=[];
 try{
   const {readSchool}=await import('./school-history.js?v=59');
   school=await readSchool(who);
 }catch{note('기존 배움터 기록 일부를 읽지 못했어요.')}
 // A genuine archived answer from a paired device contains more detail
 // than the five-attempt school snapshot. Never count both copies.
 const detailed=new Set(local.filter(r=>r.cloudCopy&&r.source==='school').map(r=>r.id));
 school=school.filter(r=>!r.summaryOnly||!detailed.has(r.id));
 const originals=new Set(school.map(r=>r.id));
 const rows=local.filter(r=>r.source!=='school'||!originals.has(r.id)).map(r=>{
  const activity=activityKind(r);
  return activity?{...r,activity,attempt:null}:r;
 });
 // Two devices may have marked the same item independent. Retain both
 // original logs, but count only the first eligible exposure per scale.
 const seen=new Set();
 for(const row of rows.slice().sort((a,b)=>(a.tick??a.at)-(b.tick??b.at)||a.at-b.at||a.id.localeCompare(b.id))){
  if(!row.independent||row.source==='school')continue;
  const id=JSON.stringify([row.source,row.subject,row.itemId]);
  if(seen.has(id))Object.defineProperty(row,'duplicateEvidence',{value:true,configurable:true});
  seen.add(id);
 }
 return rows.concat(school).sort((a,b)=>b.at-a.at||b.id.localeCompare(a.id));
}
if(typeof window!=='undefined'){
 // Recover interrupted archives. Entries have stable IDs and are immutable.
 const queue=pending();
 for(const r of queue)void archive(r);
}
