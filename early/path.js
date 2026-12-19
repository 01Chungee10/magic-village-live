// One authored path per idea. The labels describe routes, not fixed grade placement.
import {LEARNERS} from '../platform/learner.js';
import numbers from './numbers.js?v=65';
import geometry from './geometry.js?v=65';
import korean from './korean.js?v=65';
import english from './english.js?v=65';
import life from './life.js?v=65';
import hanja from './hanja.js?v=65';
import numberExtra from './number-extra.js?v=65';
import geometryExtra from './geometry-extra.js?v=65';
import koreanExtra from './korean-extra.js?v=65';
import lifeExtra from './life-extra.js?v=65';
import wordsExtra from './words-extra.js?v=65';
import {isSupport,schoolDay} from '../platform/study.js?v=60';

export const grades=['유치','초1','초2'];
export const roles=['디딤돌','핵심 찾기','새로운 상황','다시 떠올리기','한 걸음씩','새로운 도전'];
export const subjects=[
 {id:'ma',name:'수학',guide:'teacher',picture:'abacus',paths:[...numbers,...geometry],focus:'수와 모양을 만지고 규칙을 찾아요.'},
 {id:'kr',name:'국어',guide:'squirrel',picture:'book',paths:korean,focus:'말소리에서 시작해 이야기의 단서를 찾아요.'},
 {id:'lf',name:'통합생활',guide:'bunny',picture:'sprout',paths:life,focus:'우리 주변을 관찰하고 함께 살아가는 방법을 찾아요.'},
 {id:'en',name:'영어 놀이',guide:'cat',picture:'globe',paths:english,focus:'소리를 듣고 뜻과 행동을 연결하는 선택 놀이예요.'},
 {id:'hj',name:'한자 놀이',guide:'owl',picture:'scroll',paths:hanja,focus:'글자 모양을 살피고 낱말의 뜻을 짐작하는 선택 놀이예요.'}
];
// Preserve all four old item IDs. Do not mutate imported content when
// cached and versioned modules coexist in the same browser.
const extra={...numberExtra,...geometryExtra,...koreanExtra,...lifeExtra,...wordsExtra};
for(const s of subjects)s.paths=s.paths.map(p=>({...p,nodes:p.nodes.map((n,g)=>({
 ...n,items:[...n.items,...extra[p.id+'-'+g]]
}))}));
export const paths=subjects.flatMap(s=>s.paths);
export const sizeOf=s=>s.paths.reduce((sum,p)=>sum+p.nodes.reduce((n,node)=>n+node.items.length,0),0);
export const bankSize=subjects.reduce((total,s)=>total+sizeOf(s),0);
export const ids=Object.fromEntries(paths.map(p=>[p.id,p]));
export const subjectOf=p=>subjects.find(s=>s.id===p.id.split('-')[0]);
export const groups = {
 'ma-count':'수와 연산','ma-compare':'수와 연산','ma-split':'수와 연산','ma-add':'수와 연산',
 'ma-times':'수와 연산','ma-box':'수와 연산','ma-pattern':'변화와 관계','ma-shape':'도형과 측정',
 'ma-space':'도형과 측정','ma-measure':'도형과 측정','ma-time':'도형과 측정','ma-data':'자료와 가능성'
};
export const edges={
 'ma-compare':['ma-count'],'ma-split':['ma-count'],'ma-add':['ma-split'],'ma-box':['ma-add','ma-pattern'],
 'ma-times':['ma-add','ma-count'],'ma-space':['ma-shape'],'ma-measure':['ma-compare'],
 'ma-time':['ma-count'],'ma-pattern':['ma-shape'],'ma-data':['ma-count','ma-compare'],
 'kr-words':['kr-sound'],'kr-story':['kr-words'],'kr-clues':['kr-story','kr-words'],'kr-talk':['kr-story'],
 'en-words':['en-sound'],'en-action':['en-words'],'en-story':['en-words','en-action'],
 'hj-life':['hj-world','hj-way']
};
edges['lf-lab']=['lf-nature'];edges['lf-care']=['lf-town'];edges['lf-move']=['lf-nature'];
export const keyOf=(p,g)=>p.id+'-'+g;
export const nodes=Object.fromEntries(paths.flatMap(p=>p.nodes.map((n,g)=>[keyOf(p,g),{p,g,...n}])));
export const before=(p,g)=>[...(g?[keyOf(p,g-1)]:[]),...(edges[p.id]||[]).map(id=>keyOf(ids[id],g))];
export const after=(p,g)=>[...paths.filter(b=>edges[b.id]?.includes(p.id)).map(b=>keyOf(b,g)),...(g<2?[keyOf(p,g+1)]:[])];
export const day=schoolDay;
export const recordKey=who=>'magic-village-early-v1:'+who;
export function fresh(who){
 const grade=['K','G1','G2'].indexOf(LEARNERS[who].defaultGrade);
 return {v:1,subject:'ma',grade,gradeDefaults:2,progress:{},runs:{},last:''};
}
export function validRun(r){
 return !!r && Array.isArray(r.queue)&&r.queue.length>=1&&r.queue.length<=4&&new Set(r.queue).size===r.queue.length&&
  r.queue.every(x=>Number.isInteger(x)&&x>=0&&x<roles.length)&&Number.isInteger(r.i)&&r.i>=0&&r.i<r.queue.length&&
  Array.isArray(r.results)&&r.results.length===r.i+Number(!!r.feedback)&&Array.isArray(r.selected)&&Array.isArray(r.options);
}
export function restore(raw,who){
 if(!raw||raw.v!==1)return fresh(who);
 const s=fresh(who);
 if(subjects.some(t=>t.id===raw.subject))s.subject=raw.subject;
 // The old home page auto-saved its starting grade even on a visit
 // without a single lesson. Move only that empty default forward once.
 // Preserve a lower selection on subsequent visits, plus every existing
 // course, active question, review schedule and achievement.
 const oldDefault=who==='tae'&&raw.grade===1&&raw.gradeDefaults==null&&
   !raw.last&&!raw.completed&&!Object.keys(raw.progress||{}).length&&!Object.keys(raw.runs||{}).length;
 if(!oldDefault&&[0,1,2].includes(raw.grade))s.grade=raw.grade;
 for(const key of Object.keys(nodes)){
   const p=raw.progress?.[key];
   if(p&&[0,1,2,3].includes(p.level)&&Number.isInteger(p.rounds)&&p.rounds>=0&&Number.isInteger(p.due))
     s.progress[key]={...p,trouble:Array.isArray(p.trouble)?p.trouble.filter(i=>Number.isInteger(i)&&i>=0&&i<roles.length):[],seen:Array.isArray(p.seen)?p.seen:[],reviews:Number.isInteger(p.reviews)?p.reviews:0};
   const r=raw.runs?.[key];
   if(!validRun(r))continue;
   const q=nodes[key].items[r.queue[r.i]], count=(q.choices||q.order||[]).length;
   const options=new Set(r.options);
   if(r.options.length!==count||options.size!==count||r.options.some(i=>!Number.isInteger(i)||i<0||i>=count))continue;
   if(r.selected.some(i=>!options.has(i))||!Array.isArray(r.marked)||typeof r.digits!=='string'||!/^[0-9]{0,5}$/.test(r.digits))continue;
   if(!r.results.every((m,i)=>m?.stage===r.queue[i]&&typeof m.solo==='boolean'&&typeof m.ok==='boolean'))continue;
   s.runs[key]=r;
 }
 if(Object.hasOwn(s.runs,raw.last))s.last=raw.last;
 if(Object.hasOwn(s.progress,raw.completed))s.completed=raw.completed;
 return s;
}
export function mix(n,random=Math.random){
 const o=Array.from({length:n},(_,i)=>i);
 for(let j=n-1;j>0;j--){const i=Math.floor(random()*(j+1));[o[i],o[j]]=[o[j],o[i]]}
 return o;
}
export const mode=item=>item.order?'order':Number.isInteger(item.answer)?'number':item.pick?'multi':'one';
export function correct(item,selected,digits){
 if(mode(item)==='number')return /^[0-9]{1,5}$/.test(digits)&&Number(digits)===item.answer;
 if(item.order)return selected.length===item.order.length&&selected.every((v,i)=>v===i);
 const need=item.pick||1;
 return selected.length===need&&new Set(selected).size===need&&selected.every(i=>Number.isInteger(i)&&i>=0&&i<need);
}
export function prepare(r,item){
 Object.assign(r,{selected:[],digits:'',hint:false,tries:0,feedback:null,marked:[],options:mix((item.order||item.choices||[]).length)});
 // An order exercise should not start with every card already in place.
 if(item.order&&r.options.every((v,i)=>v===i))r.options.reverse();
 return r;
}
export function begin(k,history={},today=day()){
 const n=nodes[k],review=history.level>=2&&history.due<=today;
 // Save the fourth example for delayed recall. A child can always open it in the practice bank.
 const queue=review?[3,[5,1,2][(history.reviews||0)%3]]:
  history.level===1?[4,1,5]:n.g===0?[0,1,2]:[1,2];
 return prepare({i:0,queue,review,results:[]},n.items[queue[0]]);
}
export function submit(r,item){
 if(r.feedback)return;
 const ok=correct(item,r.selected,r.digits);
 if(!ok&&r.tries===0){
   r.tries=1;r.hint=true;
   return 'retry';
 }
 const stage=r.queue[r.i],solo=ok&&!r.hint&&!r.tries;
 r.feedback={ok,solo};
 r.results.push({stage,solo,ok});
 // Insert a concrete scaffold right after an assisted core, only once.
 if(!solo&&!isSupport(stage)&&!r.queue.some(isSupport)&&!r.practice&&!r.roaming)r.queue.splice(r.i+1,0,r.review?4:0);
 return ok?'ok':'explain';
}
export function advance(r,n){
 if(!r.feedback)return false;
 if(r.i===r.queue.length-1)return true;
 r.i++;prepare(r,n.items[r.queue[r.i]]);return false;
}
export function finish(r,prior={},today=day()){
 const marks=r.results, independent=marks.filter(a=>a.solo).length;
 const solo=i=>marks.some(a=>a.stage===i&&a.solo);
 const clear=r.review?marks.filter(a=>!isSupport(a.stage)).every(a=>a.solo):solo(1)&&(solo(2)||solo(5));
 let level=prior.level||0,reviews=prior.reviews||0,due=prior.due||0;
 if(r.review&&clear){level=3;reviews++;due=today+(reviews===1?3:7)}
 else if(!clear){level=1;reviews=0;due=today+1}
 else if(level<2){level=2;due=today+1}
 return {level,due,reviews,rounds:(prior.rounds||0)+1,independent,total:marks.length,
  seen:[...new Set([...(prior.seen||[]),...marks.map(m=>m.stage)])],
  trouble:marks.filter(m=>!m.solo).map(m=>m.stage),day:today};
}
export function nextKey(s,subject,g,now=day()){
 const keys=subject.paths.map(p=>keyOf(p,g)),progress=s.progress;
 const ongoing=keys.find(k=>s.runs[k]);
 const due=keys.filter(k=>progress[k]?.due<=now).sort((a,b)=>progress[a].due-progress[b].due)[0];
 const ready=keys.filter(k=>!progress[k]).find(k=>(edges[nodes[k].p.id]||[]).every(id=>progress[keyOf(ids[id],g)]?.level>=2));
 return (keys.includes(s.last)&&s.runs[s.last]?s.last:ongoing)||due||ready||keys.find(k=>progress[k]?.level===1)||keys.find(k=>!progress[k])||
  keys.slice().sort((a,b)=>progress[a].level-progress[b].level||progress[a].due-progress[b].due)[0];
}
export function links(k,s){
 const n=nodes[k],low=s.progress[k]?.level===1;
 const candidates=low?before(n.p,n.g):after(n.p,n.g);
 const order=candidates.filter(a=>(s.progress[a]?.level||0)<2);
 const fallback=nextKey(s,subjectOf(n.p),n.g);
 return [...new Set([...order,...candidates,fallback])].filter(a=>a!==k).slice(0,3);
}
