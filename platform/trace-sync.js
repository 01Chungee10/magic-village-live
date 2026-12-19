// Only paired browsers exchange learning results. No credentials in links,
// logs or event data. Interrupted uploads are replayed by immutable event ID.
import {CLOUD_CONFIG} from './cloud-config.js';
import {readLocal,addArchiveRows,restoreIndex} from './trace.js';
import {readSchool} from './school-history.js';
import {validate as validateTrace} from '../review/import.js';
const CODE='sparkle-family-pairing-code-v1',STATE='sparkle-cloud-state-v2';
const PROFILE=['tae','se'],MAX_BATCH=60;
const local=k=>{try{return globalThis.localStorage.getItem(k)}catch{return null}};
function paired(){
 if(!CLOUD_CONFIG.enabled||!globalThis.isSecureContext)return null;
 try{
  const family=JSON.parse(local(STATE))?.familyId,code=local(CODE);
  if(typeof family==='string'&&/^[a-z0-9_-]{1,128}$/i.test(family)&&code&&/^[A-Za-z0-9_-]{20,128}$/.test(code))return {family,code};
 }catch{}
 return null;
}
const prefix='magic-trace-delivery-v1:';
function same(session){
 const current=paired();
 if(!current||current.family!==session.family||current.code!==session.code)throw Error('연결 상태가 바뀌었습니다.');
}
function announce(state){
 globalThis.dispatchEvent?.(new CustomEvent('magic-trace-status',{detail:state}));
 return state;
}
async function rpc(op,data,session){
 same(session);
 const response=await fetch(CLOUD_CONFIG.url+'/rest/v1/rpc/magic_family_trace_'+op,{
  method:'POST',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
  headers:{apikey:CLOUD_CONFIG.publishableKey,'Content-Type':'application/json'},
  body:JSON.stringify({...data,p_code:session.code}),
  ...(globalThis.AbortSignal?.timeout?{signal:AbortSignal.timeout(16000)}:{})
 });
 if(!response.ok)throw Error('동기화 대기');
 const result=await response.json();
 same(session);return result;
}
// Keep acknowledgements in a separate local DB. A cursor may advance only
// after a downloaded page is archived. Replays after a crash are harmless.
async function journal(family){
 const db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('magic-trace-receipts-v1',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('delivery');
  r.onsuccess=()=>resolve(r.result);
  r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('보관함 대기'));
 });
 const key=family+':';
 async function ids(){
  return new Promise((resolve,reject)=>{
   const r=db.transaction('delivery').objectStore('delivery').getAllKeys(IDBKeyRange.bound(key,key+'\uffff'));
   r.onsuccess=()=>resolve(new Set(r.result.map(k=>k.slice(key.length))));
   r.onerror=()=>reject(r.error);
  });
 }
 function mark(rows){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('delivery','readwrite'),s=tx.objectStore('delivery');
   for(const row of rows)s.put(true,key+row.id);
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
  });
 }
 return {ids,mark,close:()=>db.close()};
}
function clean(raw){
 if(!raw||!PROFILE.includes(raw.who))throw Error('아이별 기록을 확인해 주세요.');
 const row=validateTrace(raw,raw.who);
 // The same answer is already retained by the school's response journal.
 // Keep a readable account for other paired devices without its raw input.
 delete row.reference;delete row.rawResponse;
 return row;
}
async function sync(session){
 const store=await journal(session.family);
 try{
  const key=prefix+session.family;
  const known=await store.ids();
  let cursor=Number(local(key))||0,received=0,sent=0;
  if(!Number.isSafeInteger(cursor)||cursor<0||!known.size)cursor=0;
  for(;;){
   const page=await rpc('pull',{p_after:cursor,p_limit:MAX_BATCH},session);
   if(!Array.isArray(page?.rows)||page.rows.length>MAX_BATCH||!Number.isSafeInteger(page.cursor)||page.cursor<cursor||
    ((page.more||page.rows.length)&&page.cursor===cursor)||typeof page.more!=='boolean')throw Error('불완전한 풀이 기록');
   const rows=page.rows.map(clean);
   for(const who of PROFILE){
    const add=rows.filter(r=>r.who===who&&!known.has(r.id)).map(r=>({...r,cloudCopy:true}));
    if(!add.length)continue;
    same(session);
    const saved=await addArchiveRows(who,add);
    received+=saved.length;
    if(saved.length)await restoreIndex(who);
   }
   if(rows.length)await store.mark(rows);
   for(const r of rows)known.add(r.id);
   same(session);
   cursor=page.cursor;
   localStorage.setItem(key,String(cursor));
   if(!page.more)break;
  }
  // School reports are derived only from actual submissions, never summaries
  // from an imported game snapshot or another family's reference copy.
  const pending=[];
  for(const who of PROFILE){
   const device=(await readLocal(who)).filter(r=>!r.cloudCopy&&!r.reference&&r.source!=='school'&&!known.has(r.id));
   const school=await readSchool(who,{submittedOnly:true,skipIds:known});
   for(const raw of [...device,...school]){
    if(!raw.summaryOnly&&!known.has(raw.id))pending.push(clean(raw));
   }
  }
  for(let i=0;i<pending.length;){
   const batch=[];
   let size=0;
   while(i<pending.length&&batch.length<MAX_BATCH){
    const n=new TextEncoder().encode(JSON.stringify(pending[i])).length;
    if(batch.length&&size+n>380000)break;
    size+=n;batch.push(pending[i++]);
   }
   const ack=await rpc('append',{p_rows:batch},session);
   const ids=new Set(ack?.eventIds);
   if(!Array.isArray(ack?.eventIds)||ids.size!==batch.length||ack.eventIds.length!==batch.length||!batch.every(r=>ids.has(r.id)))
    throw Error('전송 확인 대기');
   await store.mark(batch);
   sent+=batch.length;
  }
  same(session);
  const at=Date.now();
  localStorage.setItem(key+':at',String(at));
  return {state:'synced',received,sent,at};
 }finally{store.close()}
}
let flight=null,repeat=false,timer=null;
export function traceStatus(){
 const session=paired();
 if(!session)return {state:'local'};
 return {state:flight?'syncing':'paired',at:Number(local(prefix+session.family+':at'))||0};
}
export function syncTraces(){
 clearTimeout(timer);
 const session=paired();
 if(!session)return Promise.resolve(announce({state:'local'}));
 if(flight){repeat=true;return flight}
 announce({state:'syncing'});
 flight=sync(session).catch(()=>({state:'pending'})).then(announce).finally(()=>{
  flight=null;
  if(repeat){repeat=false;scheduleTraceSync(400)}
 });
 return flight;
}
export function scheduleTraceSync(delay=900){
 if(!paired())return;
 clearTimeout(timer);timer=setTimeout(syncTraces,delay);
}
