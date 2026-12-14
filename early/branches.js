import {grades,edges,keyOf} from './path.js?v=60';
// Place related ideas side by side; omit implied transitive arrows from the drawing.
const layout={
 ma:{count:[1,0,'세기'],compare:[0,1,'비교'],split:[2,1,'가르기'],time:[1,1,'시계'],shape:[3.5,0,'모양'],pattern:[3,1,'규칙'],space:[4,1,'공간'],measure:[0,2,'길이'],data:[1,2,'분류'],add:[2,2,'계산'],box:[3,3,'빈칸'],times:[1.5,3,'곱셈']},
 kr:{sound:[1,0,'소리·글자'],words:[1,1,'낱말·문장'],story:[1,2,'이야기'],clues:[0,3,'읽기·추론'],talk:[2,3,'대화']},
 en:{sound:[1,0,'소리'],words:[1,1,'낱말'],action:[1,2,'행동'],story:[1,3,'이야기']},
 hj:{world:[0,0,'자연 글자'],way:[2,0,'수와 방향'],life:[1,1,'생활 한자']},
 lf:{nature:[.5,0,'생명'],lab:[0,1,'탐구'],town:[2,0,'마을'],care:[2,1,'돌봄'],move:[1,1,'표현']}
};
function ancestry(id){return (edges[id]||[]).flatMap(k=>[k,...ancestry(k)])}
export function treeDiagram(subject,grade,status,level){
 const set=layout[subject.id],cols=subject.id==='ma'?5:subject.id==='en'?1:3;
 const rows=1+Math.max(...Object.values(set).map(a=>a[1]));
 const position=id=>{
  const [x,y]=set[id.split('-')[1]];
  return [(cols===1?0:x)*100+50,36+72*y];
 };
 let lines='',buttons='';
 for(const p of subject.paths){
   const [x,y]=position(p.id),k=keyOf(p,grade);
   const from=edges[p.id]||[];
   for(const prev of from){
     if(from.some(id=>ancestry(id).includes(prev)))continue;
     const [a,b]=position(prev);
     lines+=`<path d="M${a} ${b+19} V${b+36} H${x} V${y-23}"/>`;
   }
   buttons+=`<a aria-label="${grades[grade]} ${p.title}, ${status(k)}" href="#path/${k}" style="left:${x/cols}%;top:${y}px" data-level="${level(k)}">${set[p.id.split('-')[1]][2]}</a>`;
 }
 return `<section class="canopy"><div class="prefs"><b>${subject.name} 연결</b><div role="group" aria-label="단계별 연결">${grades.map((g,i)=>`<button data-grade="${i}" aria-pressed="${grade===i}">${g}</button>`).join('')}</div></div>
 <p>위에서 아래로 따라가 보세요. 가지를 누르면 앞뒤 개념과 문제를 볼 수 있어요.</p>
 <div class="diagram-tree" style="--cols:${cols};height:${rows*72}px">
 <svg aria-hidden="true" viewBox="0 0 ${100*cols} ${72*rows}" preserveAspectRatio="none" fill="none" stroke="#d6b887" stroke-width="3">${lines}</svg>${buttons}</div></section>`;
}
