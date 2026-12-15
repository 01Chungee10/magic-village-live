import {read} from '../platform/learner.js';
import {nodes,subjects,recordKey,restore,nextKey,day,after,subjectOf,edges,keyOf,grades} from '../early/path.js?v=65';
import {plans,resume} from '../early/adaptive.js?v=65';

export {subjects};
// Link to the existing adaptive engine. Only graded work there can add stars.
// Never advance a child's grade, change IRT scores or finish a saved run here.
export function lessonPlan(who,id){
 const state=restore(read(recordKey(who)),who);
 const s=subjects.find(s=>s.id===(id||state.subject))||subjects[0];
 const subject=s.id;
 const plan=(title,message,path='fit/'+subject)=>({subject,title,message,href:'../early/?who='+who+'#'+path});
 const key=nextKey(state,s,state.grade),pr=state.progress[key];
 if(resume(who,subject))return plan('이어서 풀기','풀던 세 문제를 이어서 해 볼까? 어려우면 힌트를 눌러 봐.');
 if(state.runs[key])return plan('이어서 풀기',nodes[key].title+'에서 멈춘 곳부터 시작해 보자.','play/'+key);
 const due=plans(who,subject).find(g=>g.ready&&nodes[g.key].g<=state.grade&&!state.runs[g.key]);
 if(due)return plan('다른 문제 풀기','지난번에 연습한 ‘'+nodes[due.key].title+'’, 오늘은 다른 문제로 풀어 보자.');
 if(pr?.level>=2&&pr.due<=day())return plan('기억해 보기','‘'+nodes[key].title+'’에서 배운 방법을 떠올려 볼까?','play/'+key);
 const last=nodes[state.completed],level=state.progress[state.completed]?.level;
 if(last&&subjectOf(last.p)===s&&last.g===state.grade){
  if(level===1)return plan('한 걸음씩 풀기','‘'+last.title+'’부터 다시 해 보자. 쉬운 문제로 방법을 익히고 혼자 풀어 봐.','play/'+state.completed);
  // An optional step up follows independent success on a delayed check.
  // Require the new topic's own foundations, not just a high star count.
  const ready=k=>(state.progress[k]?.level||0)<2&&
   (edges[nodes[k].p.id]||[]).every(id=>state.progress[id+'-'+nodes[k].g]?.level>=2);
  if(level===3&&last.g<2){
   const next=keyOf(last.p,last.g+1);
   if(ready(next))return plan(grades[last.g+1]+' 문제에 도전하기','다시 풀어도 잘 기억했어! 한 단계 위의 ‘'+nodes[next].title+'’도 해 볼까?','play/'+next);
  }
  if(level>=2){
   const next=after(last.p,last.g).find(k=>nodes[k].g===state.grade&&ready(k));
   if(next)return plan('다음 주제 풀기','혼자 풀어냈구나! 이번에는 ‘'+nodes[next].title+'’에 도전해 보자.','play/'+next);
  }
 }
 return plan('맞춤 세 문제 풀기','어려우면 힌트를 눌러 봐. 방법을 익힌 뒤에는 새 문제를 혼자 풀어 보자.');
}
