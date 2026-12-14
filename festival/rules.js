// The two variations use different evidence and arrangements. The second
// is kept for a later day. IDs are shared by replays, never by different tasks.
export const houses=[
 ['post','달빛 우체국','번진 우표','bunny','math','표식과 조건','소풍 가방'],
 ['library','도서관','일곱 번째 답장','owl','korean','두 단서로 찾기','책갈피의 주인'],
 ['academy','마법학교','물가의 등불','teacher','math','수의 구성','딸기 꾸러미'],
 ['garden','꽃의 정원','빛을 모으는 꽃','squirrel','life','같은 조건과 다른 조건','그늘 화단의 비밀'],
 ['closet','옷장','나만의 환영 깃발','cat','life','무늬 만들기','물결 깃발'],
 ['harbor','별빛 항구','사진 속 단골손님','fox','math','중복 없이 분류','산호섬에서 온 사진']
];
export const levels=['유치','초1','초2'];
export const stamp=['s-star','c-moon','c-clover','c-flower'];
export const label=['별','달','잎','꽃'];
export const names=['토끼','거북','고래','부엉이'];
export const critters=[['c-rabbit','언덕','달'],['item-turtle','바다','달'],['c-whale','바다','별'],['c-owl','언덕','별']];
export const seals=[[0,2],[1,2],[1,3],[0,3]];
export const legend=a=>a.map(i=>label[i]).join(' · ');
export const total=v=>v.seq.reduce((a,b)=>a+b,0);
export const repeat=(a,g)=>g===0?[...a,...a,...a]:g===1?[...a,...a]:[...a,...a.slice().reverse()];
export const schoolDay=(ms=Date.now())=>Math.floor((ms+32400000)/86400000);
export function arrange(n,rng=Math.random){
 const o=Array.from({length:n},(_,i)=>i);
 for(let i=n-1;i>0;i--){const z=Math.floor(rng()*(i+1));[o[z],o[i]]=[o[i],o[z]]}
 return o;
}
export function card(id,g,variant=0){
 const a=variant===1;
 const [code,name,first,guide,subject,skill,later]=houses[id];
 const b=[-1.48,-.33,.62][g]+[.18,.1,.21,.23,0,.03][id]+(a?.08:0);
 // Initial editorial locations. The new collection has its own subject scales.
 const q={code,name,guide,skill,title:a?later:first,subject,variant,g,id,itemId:'festival-'+code+'-'+g+'-'+variant,b:id===4?null:+b.toFixed(2),c:0,options:[],context:'',order:0};
 if(id===0){
  const [x,y]=a?[1,2]:[0,3];
  q.seals=a?[[0,1],[2,3],[1,2],[0,3]]:seals;
  q.order=4;q.options=q.seals.map(legend);
  q.key=q.seals.flatMap((pair,i)=>{
   const has=pair.includes(x),also=pair.includes(y);
   return (g===0?has:g===1?has&&also:has!==also)?[i]:[];
  });
  q.prompt=(a?['달이 붙은 가방을 모두 찾아 줘.','달과 잎이 모두 붙은 가방은?','달과 잎 중 딱 한 종류만 붙은 가방을 모두 찾아 줘.']:
   ['별이 찍힌 봉투를 모두 찾아 줘.','별과 꽃이 둘 다 찍힌 한 통을 골라 줘.','별과 꽃 중 딱 한 종류만 찍힌 봉투를 모두 찾아 줘.'])[g];
  q.tip=a?'표식을 보고 가방을 눌러 봐.':'봉투를 다시 누르면 뺄 수 있어.';
  q.hint=['왼쪽과 오른쪽을 모두 살펴봐.',label[x]+' 옆의 다른 표식도 살펴봐.',label[x]+'과 '+label[y]+'이 함께 있으면 빼야 해.'][g];
  q.yes=a?'소풍 가방이 주인을 찾았어! 한 가지씩 따져 봤구나.':'글씨가 나타났어! “물결 너머에서 답장을 보냅니다.”';
  q.solution=q.key.map(i=>q.options[i]).join(' / ');q.c=1/15;
 }else if(id===1){
  q.order=g?4:3;q.key=a?0:2;
  q.context=(a?['토끼 그림','사는 곳은 언덕 · 배지는 달','“나는 바다에 살지 않아. 별 배지도 달지 않았어.”']:['고래 그림','사는 곳은 바다 · 배지는 별','“나는 언덕에 살지 않아. 달 배지도 달지 않았어.”'])[g];
  q.prompt=(a?['책갈피에 그려진 친구는 누구야?','책갈피의 주인은 누구일까?','장부에서 두 단서에 맞는 주인을 찾아 줘.']:
    ['그림을 보고 편지를 보낸 친구를 찾아 줘.','장부에서 편지를 보낸 친구를 찾아 줘.','편지의 두 단서를 모두 만족하는 친구는?'])[g];
  q.tip=g===2?'단서를 누르면 밑줄이 생겨. 친구를 골라 봐.':'장부에서 친구 한 명을 눌러 봐.';
  q.hint=['그림 속 친구의 귀와 꼬리를 봐.','사는 곳이 같아도 배지는 달라.','아니라고 한 조건을 하나씩 지워 봐.'][g];
  q.yes=a?'토끼의 책갈피야! 다음에 읽을 쪽을 표시해 두자.':'고래의 편지야! “나는 언덕에 못 가. 물에서 축제를 볼 수 있을까?”';
  q.options=names.slice(0,q.order).map((n,i)=>g?n+' · '+critters[i].slice(1).join(' · '):n);
  q.solution=q.options[q.key];q.c=1/q.order;
 }else if(id===2){
  q.sums=[[1,2],[2,3,5],[2,4,6]][g];q.target=(a?[4,10,14]:[5,11,16])[g];q.count=[0,3,4][g];
  q.unit=a?'딸기':'별';q.asset=a?'strawberry':'s-star';
  q.prompt=(a?['딸기 4개를 챙겨 줘.','세 묶음으로 딸기 10개를 챙겨 줘.','네 묶음으로 딸기 14개를 챙겨 줘.']:['별 5개로 불을 밝혀 줘.','세 묶음으로 별 11개를 만들어 줘.','네 묶음으로 별 16개를 만들어 줘.'])[g];
  q.options=q.sums.map(n=>n+'개');q.tip='마지막에 고른 묶음은 뺄 수 있어.';
  q.hint=['몇 개가 더 필요한지 하나씩 세어 봐.','5개를 먼저 넣으면 나머지 두 묶음은 합해서 몇 개일까?',a?'여덟 개와 여섯 개로 나눠서 생각해 봐.':'두 묶음씩 짝을 지어 8개를 두 번 만들어 봐.'][g];
  q.yes=a?'항구에 보낼 간식을 꼭 맞게 챙겼어!':'등불이 물가까지 이어졌어. 축제에서 네 등불을 찾아봐!';
  q.solution='합 '+q.target+'개'+(q.count?' · '+q.count+'묶음':'')+' · 순서 자유';
 }else if(id===3){
  q.left=a?[3,1]:[2,0];
  q.compare=g===0?'same':((g===2)!==a?'light':'water');
  q.prompt=q.compare==='same'?'오른쪽 꽃에 왼쪽만큼 물을 줘.':q.compare==='light'?'빛의 차이를 보려면 오른쪽 화분을 어떻게 바꿀까?':'물의 양만 다르게 해 봐. 빛은 같아야 해.';
  q.tip='오른쪽 단추를 눌러 조건을 바꿔 봐.';
  q.hint=q.compare==='same'?'왼쪽은 물 몇 방울일까?':q.compare==='light'?'물의 양이 다르면 빛 때문에 달라졌는지 알기 어려워.':'같은 빛을 받으면서 물만 다르게 하려면?';
  q.context='비교할 화분 · '+describePot(...q.left,g);
  q.solution=q.compare==='same'?'물 '+q.left[0]+'방울':q.compare==='light'?'같은 물의 양, 다른 빛':'같은 빛, 다른 물의 양';
  q.options=['물 1·2·3방울',...(g?['그늘 또는 햇빛']:[])];
  q.yes=q.compare==='same'?'물의 양이 같으니 두 요정꽃의 크기도 같아!':q.compare==='light'?'우리 요정꽃은 빛에 따라 색이 바뀌었어!':'우리 요정꽃은 물방울이 많을수록 크게 피었어!';
 }else if(id===4){
  q.prompt=['그림 두 칸을 골라 깃발을 만들어 봐.','세 칸을 꾸미면 무늬가 한 번 더 이어져.','세 칸을 꾸미면 거울처럼 반대쪽에 비쳐.'][g];
  q.tip='같은 무늬를 여러 번 골라도 돼.';q.hint='네가 고른 그림으로 빈칸을 채워 봐.';q.yes='네가 만든 깃발을 물가에 걸었어. 우체국 봉인에도 쓸게!';
  q.solution='자유 창작';q.options=label;
 }else{
  q.photos=(a?[[[3,2],[2,3]],[[0,2],[1,0]],[[3,2,0],[1,3,0]]]:[[[0,1],[1,0]],[[0,1],[1,2]],[[0,1,2],[1,2,3]]])[g];
  q.at=i=>q.photos[Math.floor(i/3)]?.[i%3];
  q.prompt='같은 물고기는 한 번만! 한 마리씩 사진을 골라 줘.';
  q.context='같은 표식은 같은 물고기야.';
  q.times=a?['부두','산호섬']:['아침','저녁'];
  q.tip='사진을 다시 누르면 뺄 수 있어.';q.hint='방향이 달라도 표식이 같으면 한 마리야.';
  q.options=q.photos.flatMap((list,i)=>list.map(x=>q.times[i]+' '+label[x]));
  q.unique=[...new Set(q.photos.flat())];
  q.solution=legend(q.unique)+' 표식별 한 장씩';
  q.yes=`사진 ${q.options.length}장에 서로 다른 물고기 ${q.unique.length}마리! 손님 명단을 완성했어.`;
  q.c=[4/15,2/15,4/63][g];
 }
 return q;
}
export const describePot=(w,l,g)=>'물 '+w+'방울'+(g?(l?' · 햇빛':' · 그늘'):'');
export function validInput(q,v){
 if(q.id<2)return [...v.pick].every(n=>Number.isInteger(n)&&n>=0&&n<q.order);
 if(q.id===2)return v.seq.length<=(q.count||5)&&v.seq.every(n=>q.sums.includes(n));
 if(q.id===3)return [1,2,3].includes(v.water)&&[0,1].includes(v.light);
 if(q.id===4)return v.seq.length<=(q.g?3:2)&&v.seq.every(n=>Number.isInteger(n)&&n>=0&&n<=3);
 return [...v.pick].every(n=>Number.isInteger(n)&&q.at(n)!==undefined);
}
export function wrong(q,v){
 if(!validInput(q,v))return '놓은 것을 확인하고 다시 골라 줘.';
 if(q.id===0){
  if([...v.pick].some(i=>!q.key.includes(i)))return '고른 것 중 조건에 맞지 않는 게 있어.';
  if(q.key.some(i=>!v.pick.has(i)))return '조건에 맞는 게 더 있어. 다른 칸도 살펴봐.';
 }else if(q.id===1){
  if(v.pick.size!==1)return '장부에서 한 친구를 골라 봐.';
  const n=[...v.pick][0];
  if(n!==q.key)return !q.g?'그림 속 친구를 다시 살펴봐.':critters[n][1]!==critters[q.key][1]?'사는 곳을 다시 비교해 봐.':'사는 곳은 맞아. 배지를 더 살펴봐.';
 }else if(q.id===2){
  const n=total(v);
  if(q.count&&v.seq.length===q.count&&n!==q.target)return '묶음 수는 맞아. 한 묶음을 빼고 다른 크기로 바꿔 봐.';
  if(n>q.target)return '너무 많아. 마지막 묶음을 바꿔 봐.';
  if(n<q.target)return '목표까지 '+(q.target-n)+'개 더 필요해.';
  if(q.count&&v.seq.length!==q.count)return '합은 맞아! 이번에는 묶음 수까지 맞춰 봐.';
 }else if(q.id===3){
  const sameWater=v.water===q.left[0],sameLight=v.light===q.left[1];
  if(q.compare==='same'&&!sameWater)return '왼쪽과 물방울 수를 비교해 봐.';
  if(q.compare==='water'&&(sameWater||!sameLight))return sameLight?'물방울 수가 같아. 한쪽만 바꿔 볼까?':'빛이 서로 달라. 그늘과 햇빛을 확인해 봐.';
  if(q.compare==='light'&&(!sameWater||sameLight))return sameWater?'두 화분이 같은 빛을 받고 있어.':'물의 양까지 바뀌면 빛을 비교하기 어려워.';
 }else if(q.id===4){
  if(v.seq.length!==(q.g?3:2))return '빈칸에도 원하는 그림을 찍어 봐.';
 }else if(q.id===5){
  const chosen=[...v.pick].map(q.at),rep=chosen.find((n,i)=>chosen.indexOf(n)!==i);
  if(rep!==undefined)return label[rep]+' 표식 친구를 두 번 골랐어. 한 장만 남겨 봐.';
  if(chosen.includes(undefined)||new Set(chosen).size!==q.unique.length)return '아직 명단에 없는 표식이 있어. 두 줄을 모두 살펴봐.';
 }
 return '';
}
export function response(q,v){
 if(q.id===0||q.id===1)return [...v.pick].map(i=>q.options[i]).join(' / ');
 if(q.id===2)return v.seq.join(' + ')+' = '+total(v);
 if(q.id===3)return describePot(v.water,v.light,q.g);
 if(q.id===4)return legend(repeat(v.seq,q.g));
 return [...v.pick].map(i=>q.times[Math.floor(i/3)]+' '+label[q.at(i)]).join(' / ');
}
export const overdue=record=>record&&record.due<=schoolDay();
export function schedule(record,v,day=schoolDay()){
 const solo=!v.tries&&!v.hinted,repeat=record&&day>=record.due&&v.variant!==record.variant;
 if(record&&day<record.due&&solo)return record;
 const level=solo?(repeat?Math.min(record.level+1,3):Math.max(record?.level||0,1)):0;
 return {day,due:day+[1,1,3,7][level],level,variant:v.variant,solo};
}
