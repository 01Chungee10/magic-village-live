// Device-to-device file import. No network or account is required.
// Only accept the JSON schema emitted by this page. Non-school entries
// are rebuilt from a fixed set of fields, never object-spread into storage.
import {earlySubject} from '../platform/route-irt.js?v=60';

import {loadBook,saveBook} from '../festival/save.js?v=61';
import {activityKind,validFestivalTrace,artworkField,storyFields} from '../platform/trace.js?v=62';
import {getChapter,getTask,subjectOf,accepts,ready} from '../festival/season/engine.js?v=62';

const strings=['id','who','source','subject','skill','itemId','itemVersion','session','event','model',
 'prompt','context','response','solution','mode','reason','trigger'];
const numbers=['v','at','shownAt','ms','attempt','b','c','thetaBefore','thetaAfter','uncertainty','expected','tick'];
const flags=['correct','independent','practice','assisted','hintUsed','summaryOnly'];
const invalid='마법마을에서 내려받은 전체 JSON 파일인지 확인해 주세요.';
const safeId=v=>typeof v==='string'&&/^[a-z0-9:_-]{1,240}$/i.test(v)&&!['prototype','constructor','__proto__'].includes(v);
export function validate(r,who){
 if(!r||typeof r!=='object'||Array.isArray(r))throw Error(invalid);
 if(r.who!==who)throw Error('다른 아이의 기록이 들어 있어요. 아이와 파일을 다시 확인해 주세요.');
 const activity=activityKind(r);
 if(!safeId(r.id)||!safeId(r.itemId)||!['school','early','post','practice','garden','festival','season'].includes(r.source)||
    !['answer','retry','hint'].includes(r.event)||!['math','life','english','hanja','korean','science'].includes(r.subject)||
    !Number.isSafeInteger(r.at)||r.at<0||r.at>8640000000000000||
    (r.event==='hint'?r.correct!==null:!activity&&typeof r.correct!=='boolean'))throw Error(invalid);
 if(r.source==='festival'&&!validFestivalTrace(r))throw Error(invalid);
 if(r.source==='post'&&r.itemId==='post-family-make'&&r.event!=='hint'&&!activity)throw Error(invalid);
 const row={};
 for(const key of strings)if(Object.hasOwn(r,key)){
   if(typeof r[key]!=='string'||r[key].length>8192)throw Error(invalid);
   row[key]=r[key];
 }
 for(const key of numbers)if(Object.hasOwn(r,key)){
   if(r[key]!==null&&!Number.isFinite(r[key]))throw Error(invalid);
   row[key]=r[key];
 }
 for(const key of flags)if(Object.hasOwn(r,key)){
   if(typeof r[key]!=='boolean'&&!(key==='correct'&&r[key]===null))throw Error(invalid);
   row[key]=r[key];
 }
 if(r.tick!=null&&(!Number.isSafeInteger(r.tick)||r.tick<r.at||r.tick>8640000000000000))throw Error(invalid);
 if(r.options!==undefined){
  if(!Array.isArray(r.options)||r.options.length>50||r.options.some(v=>typeof v!=='string'||v.length>2048))throw Error(invalid);
  row.options=[...r.options];
 }
 if(r.source==='school'){
  // Reference copies must never enter the original game, rewards or sync queue.
  if(r.rawResponse!=null){
   const v=r.rawResponse;
   if(!(Number.isFinite(v)||typeof v==='string'&&v.length<=32||Array.isArray(v)&&v.length<=10&&v.every(Number.isFinite)))throw Error(invalid);
   row.rawResponse=v;
  }
  row.reference=true;
 }else{
  if(r.v!==1||typeof r.assisted!=='boolean'||typeof r.independent!=='boolean'||typeof r.practice!=='boolean'||
    !Number.isFinite(r.c)||r.c<0||r.c>.5||r.b!=null&&Math.abs(r.b)>15||
    r.independent&&(r.assisted||r.event!=='answer'||r.practice||r.source==='practice'||r.b==null))throw Error(invalid);
  if(r.source==='early'&&(!/^[a-z]{2}-[a-z-]+-[012]:[0-5]$/.test(r.itemId)||earlySubject(r.itemId)!==r.subject))throw Error(invalid);
  if(r.source==='garden'&&!/^(length|distance|weight|mix)-(0[1-9]|1[0-2])$/.test(r.itemId))throw Error(invalid);
  if(r.source==='post'&&!r.itemId.startsWith('post-'))throw Error(invalid);
 }
 if(r.source==='season'){
   const f=storyFields(r);
   if(!f||r.mode!=='season')throw Error(invalid);
   const {n,i,g,v,mode}=f,t=getTask(n,i,g,v);
   if(t.mode!==mode||subjectOf(getChapter(n).missions[i])!==r.subject)throw Error(invalid);
   if(r.event!=='hint'){
    if(!ready(t,r.selection)||accepts(t,r.selection)!==(r.correct!==false))throw Error(invalid);
    row.selection=r.selection.slice();
   }else if(r.selection!=null)throw Error(invalid);
 }else if(r.subject==='science'||r.selection!=null)throw Error(invalid);
 if(Object.hasOwn(r,'artwork')){
  if(!artworkField(r))throw Error(invalid);
  row.artwork=r.artwork.slice();
 }
 if(activity){row.activity=activity;row.attempt=null}
 return row;
}
export function preview(raw,who,existing){
 if(!['tae','se'].includes(who))throw Error(invalid);
 let input;
 try{input=JSON.parse(raw)}catch{throw Error(invalid)}
 if(!Array.isArray(input)||!input.length)throw Error(invalid);
 const seen=new Set(existing.filter(r=>r.who===who).map(r=>r.id));
 const rows=[];
 for(const r of input){
  const row=validate(r,who);
  if(seen.has(row.id))continue;
  seen.add(row.id);rows.push(row);
 }
 return {who,rows,total:input.length,skipped:input.length-rows.length,references:rows.filter(r=>r.reference).length};
}

// Call only after the user confirmed and the archive transaction completed.
// The newest imported design wins an empty slot. Previously chosen designs,
// grade, unfinished runs, review schedule and awards always stay local.
export function mergeArtwork(who,added){
 const works=added.filter(r=>Object.hasOwn(r,'artwork')).sort((a,b)=>b.at-a.at);
 if(!works.length)return {changed:false,saved:true};
 const book=loadBook(who),flags=[[],[],[]];
 let changed=false;
 for(const row of works){
  const slot=artworkField(row);
  if(row.who!==who||!slot)throw Error(invalid);
  const {grade,field}=slot,a=row.artwork,j=book.journeys[grade];
  if(field==='flags'){
   const fresh=flags[grade];
   if(j.gallery.length+fresh.length<8&&
      !j.gallery.some(x=>x.join()===a.join())&&!fresh.some(x=>x.join()===a.join())){
    fresh.unshift(a.slice());changed=true;
   }
  }
  if(Array.isArray(j[field])?j[field].length===0:j[field]===0){
   j[field]=Array.isArray(j[field])?a.slice():a[0];changed=true;
  }
 }
 if(changed)for(const [g,list] of flags.entries())book.journeys[g].gallery.push(...list);
 return {changed,saved:!changed||saveBook(who,book)};
}
