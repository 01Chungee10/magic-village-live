// Shared by the browser, voice builder and Edge Function. All dialogue comes from
// this finite vocabulary. A path encodes which follow-up and which answer, never text.
const answer=(icon,ko,short,full,keywords,reply)=>({icon,ko,short,full,keywords,reply});
const turn=(id,line,ko,hint,target,...answers)=>({id,line,ko,hint,target,answers});
export const scenes={
 cream:{
  title:'아이스크림 주문하기',host:'포리',image:'puffin',color:'rose',goal:'좋아하는 맛을 고르고 원하는 대로 주문해 봐.',
  finish:'Here you go! Enjoy your ice cream!',done:'주문한 아이스크림이 나왔어!',
  steps:[
   turn('flavor','Hi! Would you like strawberry or chocolate?','안녕! 딸기 맛이 좋아, 초콜릿 맛이 좋아?','원하는 맛 뒤에 please를 붙여 봐.','order a flavor politely',
    answer('🍓','딸기 맛','Strawberry, please.',"I'd like strawberry ice cream, please.",'strawberry|strawberries','Strawberry it is!'),
    answer('🍫','초콜릿 맛','Chocolate, please.',"I'd like chocolate ice cream, please.",'chocolate|choco','Chocolate it is!')),
   turn('holder','Would you like a cup or a cone?','컵에 줄까, 콘에 줄까?','어디에 담을지 말할 때는 in을 써 봐.','use in + container',
    answer('🥣','컵에 담기','A cup, please.','Could I have it in a cup?','cup|bowl','In a cup.'),
    answer('🍦','콘에 담기','A cone, please.','Could I have it in a cone?','cone','In a cone.')),
   turn('scoops','One scoop or two?','한 스쿱 줄까, 두 스쿱 줄까?','두 스쿱은 scoops처럼 끝에 s를 붙여.','distinguish singular and plural',
    answer('1️⃣','한 스쿱','One scoop.',"I'd like one scoop, please.",'one|1|a scoop','One scoop.'),
    answer('2️⃣','두 스쿱','Two scoops.',"I'd like two scoops, please.",'two|2|double','Two scoops.')),
   turn('topping','Would you like sprinkles on top?','위에 스프링클을 뿌려 줄까?','부탁할 때는 Yes, please. 거절할 때는 No, thank you.','accept or decline an extra politely',
    answer('🌈','뿌려 주세요','Yes, please.','Yes, please add some sprinkles.','yes|yeah|sure|add','Here come the sprinkles!'),
    answer('✋','괜찮아요','No, thanks.','No, thank you. Just ice cream.','no|nope|without|just ice cream','No sprinkles.')),
   turn('spoon','Do you need a spoon?','숟가락이 필요해?','필요하다고 할 때는 I need, 이미 갖고 있다면 I have를 써 봐.','explain a need',
    answer('🥄','숟가락이 필요해요','Yes, please.','Yes, I need a spoon, please.','yes|yeah|need','Here is a spoon.'),
    answer('👌','이미 있어요','No, thanks.','No, thanks. I have one.','no|nope|have one|got one','All right.'))
  ]
 },
 boat:{
  title:'섬으로 가는 배표 사기',host:'누리',image:'seal',color:'sea',goal:'가고 싶은 섬과 출발 시간을 정하고 배표를 사 봐.',
  finish:'Here are your tickets. Have a great trip!',done:'배표를 받았어. 즐거운 여행 되길 바라!',
  steps:[
   turn('island','Welcome! Star Island or Moon Island?','어서 와! 별섬으로 갈까, 달섬으로 갈까?','어디로 가는지 말할 때는 to를 써 봐.','give a destination with to',
    answer('⭐','별섬','Star Island, please.',"I'd like to go to Star Island.",'star|stars','Star Island!'),
    answer('🌙','달섬','Moon Island, please.',"I'd like to go to Moon Island.",'moon','Moon Island!')),
   turn('time','Do you want to leave at nine or ten?','아홉 시에 출발할까, 열 시에 출발할까?','시각 앞에는 at을 붙여 봐.','tell the departure time',
    answer('🕘','오전 9시','At nine.',"I'd like to leave at nine.",'nine|9|09','Nine o’clock.'),
    answer('🕙','오전 10시','At ten.',"I'd like to leave at ten.",'ten|10','Ten o’clock.')),
   turn('tickets','How many tickets? Two or three?','표가 몇 장 필요해? 두 장, 아니면 세 장?','여러 장을 살 때는 tickets라고 해.','request a number of tickets',
    answer('🎟️','두 장','Two, please.','Can I get two tickets, please?','two|2','Two tickets.'),
    answer('🎫','세 장','Three, please.','Can I get three tickets, please?','three|3','Three tickets.')),
   turn('seat','Would you like to sit inside or outside?','안에 앉을래, 밖에 앉을래?','앉고 싶은 곳을 sit 뒤에 붙여 봐.','express where to sit',
    answer('🪟','실내 좌석','Inside, please.',"We'd like to sit inside.",'inside|indoors','Inside it is.'),
    answer('🌊','야외 좌석','Outside, please.',"We'd like to sit outside.",'outside|outdoors|deck','Outside it is.')),
   turn('map','Would you like a map of the island?','섬 지도를 줄까?','부탁할 때 Can I have로 시작해 봐.','request or decline a map',
    answer('🗺️','지도 받기','Yes, please.','Yes, can I have a map?','yes|yeah|sure|a map','Here is a map.'),
    answer('🎒','이미 있어요','No, thanks.','No, thanks. We have one.','no|nope|have one|got one','All set.'))
  ]
 },
 lost:{
  title:'잃어버린 물건 찾기',host:'다미',image:'duck',color:'leaf',goal:'무엇을 잃어버렸는지 말하고 특징을 설명해 봐.',
  finish:'Look! I found it behind the counter!',done:'계산대 뒤에 있었네! 잃어버린 물건을 찾았어.',
  steps:[
   turn('thing','What did you lose? A hat or a bag?','무엇을 잃어버렸어? 모자야, 가방이야?','잃어버렸다고 할 때는 I lost로 시작해 봐.','say what was lost in the past',
    answer('🧢','모자','My hat.','I lost my hat.','cap|hat','A missing hat!'),
    answer('🎒','가방','My bag.','I lost my bag.','bag|backpack','A missing bag!')),
   turn('color','Was it red or blue?','빨간색이었어, 파란색이었어?','지난 일을 떠올리며 It was 뒤에 색깔을 말해 봐.','describe the color in the past',
    answer('🔴','빨간색','Red.','It was bright red.','red','Red.'),
    answer('🔵','파란색','Blue.','It was dark blue.','blue','Blue.')),
   turn('patch','Did it have a star or a heart on it?','별이 붙어 있었어, 하트가 붙어 있었어?','붙어 있던 무늬를 It had 뒤에 말해 봐.','describe a distinguishing feature',
    answer('⭐','별무늬','A star.','It had a star on it.','star|stars','A star on it.'),
    answer('❤️','하트 무늬','A heart.','It had a heart on it.','heart|hearts','A heart on it.')),
   turn('place','Where did you last see it? At the park or here?','어디에서 마지막으로 봤어? 공원이야, 여기야?','마지막으로 본 곳을 I saw it 뒤에 붙여 봐.','recall the last location',
    answer('🌳','공원에서','At the park.','I saw it at the park.','park','At the park.'),
    answer('🏠','바로 여기','Right here.','I saw it right here.','here|shop|store','Right here.')),
   turn('when','When did you lose it? Today or yesterday?','언제 잃어버렸어? 오늘이야, 어제야?','문장 끝에 언제였는지 덧붙여 봐.','tell when it happened',
    answer('☀️','오늘','Today.','I lost it this morning.','today|morning','This morning? Let me check.'),
    answer('📆','어제','Yesterday.','I lost it yesterday.','yesterday','Yesterday? Let me check.'))
  ]
 }
};
export const rounds=level=>level==='short'?3:4;
export function plan(scene,level,path){
 if(!Object.hasOwn(scenes,scene)||!['short','full'].includes(level)||!Array.isArray(path)||path.length>rounds(level))return null;
 const story=scenes[scene],history=[],pairs=[];
 let choices=[story.steps[0]],available=story.steps.slice(1);
 for(const code of path){
  if(!Number.isInteger(code)||code<0||code>3)return null;
  const q=choices[code>>1];
  if(!q)return null;
  const a=q.answers[code%2];
  pairs.push({q,a});
  history.push('Guide: '+q.line,'Visitor: '+a[level]);
  available=available.filter(step=>step!==q);
  choices=available.slice(0,2);
 }
 const last=pairs.at(-1)?.a.reply||'';
 if(path.length===rounds(level))choices=[];
 const options=choices.map(q=>({id:q.id,line:(last+' '+q.line).trim(),target:q.target}));
 return {history,options,choices,pairs,last};
}
export function vocabulary(){
 const lines=new Set();
 for(const scene of Object.values(scenes)){
  lines.add(scene.finish);
  for(const q of scene.steps){
   lines.add(q.line);
   for(const a of q.answers)for(const text of [a.short,a.full,a.reply])lines.add(text);
  }
 }
 return [...lines];
}
