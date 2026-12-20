// Requests for a role-play use only published answer indices. Their order is
// independent of the follow-up order selected by the tutor.
const tasks={
 flavor:['딸기 맛으로 주문해 줘.','초콜릿 맛으로 주문해 줘.'],
 holder:['컵에 담아 달라고 해 줘.','콘에 담아 달라고 해 줘.'],
 scoops:['한 스쿱만 부탁해.','두 스쿱을 부탁해.'],
 topping:['스프링클도 뿌려 달라고 해 줘.','스프링클은 빼 달라고 해 줘.'],
 spoon:['숟가락을 하나 받아 줘.','숟가락은 이미 있다고 말해 줘.'],
 island:['별섬으로 가는 배를 타고 싶어.','달섬으로 가는 배를 타고 싶어.'],
 time:['아홉 시에 출발하면 좋겠어.','열 시에 출발하면 좋겠어.'],
 tickets:['표를 두 장 사 줘.','표를 세 장 사 줘.'],
 seat:['배 안쪽에 앉고 싶어.','바깥 자리에 앉고 싶어.'],
 map:['섬 지도도 받아 줘.','지도는 이미 있다고 말해 줘.'],
 thing:['모자를 잃어버렸어.','가방을 잃어버렸어.'],
 color:['빨간색이었어.','파란색이었어.'],
 patch:['별이 붙어 있었어.','하트가 붙어 있었어.'],
 place:['공원에서 마지막으로 봤어.','바로 여기에서 마지막으로 봤어.'],
 when:['오늘 아침에 잃어버렸어.','어제 잃어버렸어.']
};
export const requests=Object.values(tasks).flat();
export const stampKey=who=>'magic-harbor-stamps-v1:'+who;
export const titles={cream:'내 아이스크림',boat:'섬으로 가는 배표',lost:'다시 찾은 물건'};
export function mission(story,seed){
 return Object.fromEntries(story.steps.map(({id},i)=>{
  const index=(seed>>i)&1;
  return [id,{index,text:tasks[id][index]}];
 }));
}
