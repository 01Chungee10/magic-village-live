import {VERSION,estimate,probability,rank} from './route-irt.js?v=59';

// Device-local append-only trace. This database has no sync or analytics client.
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
 try{const s=storage();if(!s)throw Error();s.setItem(k,JSON.stringify(d));fallback.delete(k)}
 catch{fallback.set(k,d);note('기록 저장 공간이 부족해요. 내역을 내려받아 두세요.')}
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
function updateIndex(items,r){
 const previous=Object.hasOwn(items,r.itemId)?items[r.itemId]:null;
 const entry=previous?{...previous}:{answers:0,hints:0};
 if(r.event==='hint')entry.hints++;
 else{entry.answers++;entry.lastCorrect=r.correct}
 if(r.independent&&!entry.first)entry.first={correct:r.correct,b:r.b,c:r.c,at:r.at};
 entry.at=r.at;items[r.itemId]=entry;
}
export function recordTrace(input){
 const {who,source,subject,skill,itemId,event}=input;
 if(!['se','tae'].includes(who)||!['answer','retry','hint'].includes(event)||!itemId||['constructor','prototype','__proto__'].includes(itemId))throw Error('풀이 항목을 확인해 주세요.');
 const at=Date.now(),shownAt=Number.isFinite(input.shownAt)?Math.min(input.shownAt,at):null;
 const table=index(who,source,subject),prior=table[itemId],before=model(table);
 const b=Number.isFinite(input.b)?input.b:null,c=Number.isFinite(input.c)?input.c:0;
 const practice=!!input.practice||source==='practice',assisted=!!input.assisted||event!=='answer';
 const correct=event==='hint'?null:typeof input.correct==='boolean'?input.correct:null;
 const independent=event==='answer'&&!practice&&!assisted&&!prior&&correct!==null&&probability(0,{b,c})!=null;
 const row={
  v:1,id:sessionId(),who,source,subject,skill:text(skill),itemId,session:text(input.session),
  event,correct,practice,independent,assisted,at,shownAt,ms:shownAt===null?null:Math.max(0,at-shownAt),
  prompt:text(input.prompt),response:text(input.response),solution:text(input.solution),
  attempt:(prior?.answers||0)+(event==='hint'?0:1),b,c,
  model:VERSION,thetaBefore:practice?null:before.theta,
  expected:practice||probability(before.theta,{b,c})==null?null:round(probability(before.theta,{b,c})),
  ...(input.context?{context:text(input.context)}:{}),...(input.options?{options:input.options.map(text)}:{})
 };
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
 setIndex(key(who,source,subject),table);
 void archive(row);
 return {...row,saved};
}
async function readLocal(who){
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
export async function readAll(who){
 if(!['tae','se'].includes(who))throw Error('아이를 선택해 주세요.');
 const local=await readLocal(who);
 let school=[];
 try{
   const {readSchool}=await import('./school-history.js?v=59');
   school=await readSchool(who);
 }catch{note('기존 배움터 기록 일부를 읽지 못했어요.')}
 return local.concat(school).sort((a,b)=>b.at-a.at||b.id.localeCompare(a.id));
}
if(typeof window!=='undefined'){
 // Recover interrupted archives. Entries have stable IDs and are immutable.
 const queue=pending();
 for(const r of queue)void archive(r);
}
