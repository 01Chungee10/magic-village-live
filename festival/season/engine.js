import {chapter as market} from './chapter2.js?v=64';
import {chapter as rain} from './chapter3.js?v=64';
import {chapter as wind} from './chapter4.js?v=64';
import {chapter as lab} from './chapter5.js?v=64';
import {chapter as feast} from './chapter6.js?v=64';
import {arrange,schoolDay,schedule} from '../rules.js?v=61';

export const chapters=[market,rain,wind,lab,feast];
export const getChapter=n=>chapters.find(c=>c.number===n);
export const getTask=(n,i,g,v)=>getChapter(n).missions[i].make(g,v);
export const free=t=>['choose','design'].includes(t.mode);
export const solutions=t=>t.solutions||(t.answer?[t.answer]:[]);
export const limit=t=>t.mode==='design'?t.size:t.mode==='choose'?1:t.mode==='pick'?t.options.length:solutions(t)[0].length;
const within=(n,m)=>Number.isSafeInteger(n)&&n>=0&&n<m;
const validList=(a,n)=>Array.isArray(a)&&a.every(i=>within(i,n));
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>b[i]===x);
const sorted=a=>a.slice().sort((x,y)=>x-y);
export function valid(t,p){
 if(!Array.isArray(p)||p.length>limit(t))return false;
 if(t.mode==='assign')return p.length===t.options.length&&p.every(x=>x===-1||within(x,t.bins.length));
 return validList(p,t.options.length)&&(!['pick','order'].includes(t.mode)||new Set(p).size===p.length);
}
export function ready(t,p){
 return valid(t,p)&&(t.mode==='pick'?p.length>0:p.length===limit(t)&&!p.includes(-1));
}
export function accepts(t,p){
 if(!ready(t,p))return false;
 if(free(t))return true;
 const normalize=t.mode==='pick'||t.unordered?sorted:x=>x;
 return solutions(t).some(a=>same(normalize(a),normalize(p)));
}
export const blank=t=>t.mode==='assign'?t.options.map(()=>-1):[];
export function select(t,p,i){
 if(!within(i,t.options.length))return p;
 if(t.mode==='assign')return p.map((v,j)=>i===j?(v+1)%t.bins.length:v);
 if(t.mode==='choose'||(t.mode==='pick'&&solutions(t).every(a=>a.length===1)))return p[0]===i?[]:[i];
 if(['pick','order'].includes(t.mode)&&p.includes(i))return p.filter(x=>x!==i);
 return p.length<limit(t)?[...p,i]:p;
}
export function describe(t,p){
 const label=i=>t.options[i].label+(t.options[i].detail?' ('+t.options[i].detail+')':'');
 return p.map((n,i)=>t.mode==='assign'?label(i)+' → '+(t.bins[n]??'미정'):label(n)).join(' · ');
}
export function feedback(t,p){
 if(t.correction)return t.correction;
 if(t.values&&t.mode==='build'){
  const total=a=>a.reduce((s,i)=>s+t.values[i],0);
  const targets=[...new Set(solutions(t).map(total))];
  if(targets.length===1&&total(p)!==targets[0])return '지금은 '+total(p)+(t.unit||'')+'야. '+(total(p)>targets[0]?'더 작은':'더 큰')+' 묶음으로 바꿔 볼까?';
 }
 if(t.mode==='assign'){
  const i=p.findIndex((x,j)=>solutions(t).every(a=>a[j]!==x));
  if(i>=0)return '「'+t.options[i].label+'」 카드를 어디에 놓을지 다시 생각해 봐.';
 }
 if(t.mode==='pick'&&solutions(t).length===1){
  const a=solutions(t)[0];
  if(p.every(x=>a.includes(x)))return '고른 카드는 잘 맞아. 빠진 카드가 더 있는지 살펴봐.';
  if(a.every(x=>p.includes(x)))return '하나씩 짚어 보자. 조건에 맞지 않는 카드도 들어 있어.';
 }
 return t.hint;
}
export const scope=(who,g,n,i)=>'mv-season-v1:'+who+':'+g+':'+n+':'+i;
export const subjectOf=m=>({creative:'life'})[m.subject]||m.subject;
export const itemId=(n,i,g,v,t)=>['story',n,i,g,v,t.mode].join('-');
export function fresh(t,v,session){
 return {session,v,p:blank(t),order:t.shuffle===false?t.options.map((_,i)=>i):arrange(t.options.length),
  tries:0,hinted:false,solved:false,shownAt:Date.now(),notice:''};
}
export function restore(raw,n,i,g){
 const result={done:false,review:null,run:null,keeps:[]};
 if(!raw||raw.version!==1)return result;
 const task=v=>getTask(n,i,g,v);
 const r=raw.run;
 if(r&&within(r.v,2)&&typeof r.session==='string'&&/^[a-zA-Z0-9-]{1,100}$/.test(r.session)
   &&within(r.tries,1000000)&&within(r.shownAt,8640000000000001)&&typeof r.hinted==='boolean'&&typeof r.solved==='boolean'){
  const t=task(r.v),size=t.options.length;
  if(valid(t,r.p)&&validList(r.order,size)&&new Set(r.order).size===size&&r.order.length===size&&(!r.solved||accepts(t,r.p))){
   const {session,v,p,order,tries,hinted,solved,shownAt}=r;
   result.run={session,v,p,order,tries,hinted,solved,shownAt,notice:['hint','wrong','full'].includes(r.notice)?r.notice:''};
  }
 }
 if(Array.isArray(raw.keeps)){
  result.keeps=raw.keeps.slice(-8).filter(k=>k&&within(k.v,2)&&accepts(task(k.v),k.p)).map(({p,v})=>({p,v}));
 }
 result.done=result.keeps.length>0;
 const rec=raw.review;
 if(result.done&&rec&&within(rec.day,100000000)&&within(rec.due,100000000)&&rec.due>rec.day&&within(rec.level,4)&&within(rec.variant,2)){
  result.review={day:rec.day,due:rec.due,level:rec.level,variant:rec.variant,solo:rec.solo===true};
 }
 return result;
}
export function variantFor(s,day=schoolDay()){
 if(s.run&&!s.run.solved)return s.run.v;
 if(s.review&&s.review.due<=day)return 1-s.review.variant;
 return s.run?.v??s.review?.variant??0;
}
export function finish(s,t,day=schoolDay()){
 const r=s.run;
 if(r.solved||!accepts(t,r.p))return false;
 r.solved=true;r.notice='';s.done=true;
 s.keeps=s.keeps.filter(k=>k.v!==r.v||!same(k.p,r.p)).concat({p:[...r.p],v:r.v}).slice(-8);
 s.review=free(t)?{day,due:day+1,level:0,variant:r.v,solo:false}:schedule(s.review,{...r,variant:r.v},day);
 return true;
}
