// Felt props for the three role-plays. A response can select a drawing, but
// neither the child's words nor strings from the network enter the SVG markup.
const ink='#633b30',milk='#fff9df',honey='#ffd168',teal='#205764';
const group=(transform,content)=>'<g transform="'+transform+'">'+content+'</g>';
const move=(x,y,body,angle=0,scale=1)=>group('translate('+x+' '+y+') rotate('+angle+') scale('+scale+')',body);
const edge=(fill,stroke,width)=>'fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"';
const path=(d,fill='none',stroke=ink,width=3.5)=>'<path d="'+d+'" '+edge(fill,stroke,width)+'/>';
const stitch=(d,color=milk,width=1.9)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="3.3 4.2"/>';
const dot=(x,y,r,fill,stroke='none',width=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" '+edge(fill,stroke,width)+'/>';
const box=(x,y,w,h,r,fill,stroke=ink,width=3.5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" '+edge(fill,stroke,width)+'/>';
const star='M0 -20 Q2 -20 7 -9 L18 -7 Q22 -6 19 -2 L11 6 L13 17 Q13 21 9 19 L0 14 L-10 19 Q-14 20 -13 16 L-11 5 L-19 -3 Q-22 -7 -18 -7 L-7 -9 Q-2 -20 0 -20Z';
const heart='M0 18 C-44 -8 -12 -27 0 -13 C12 -27 44 -8 0 18Z';
const moon='M10 -20 C-23 -27 -30 20 0 22 Q16 24 23 7 C5 15 -7 -7 10 -20Z';
function patch(shape,x,y,scale=1,angle=0){
 const color=shape===heart?'#f97068':honey;
 return move(x,y,path(shape,'#351e2738','none')+
  move(0,-3,path(shape,color,ink,3)+group('scale(.75)',stitch(shape,milk,2.4))),angle,scale);
}
function glint(x,y,size=1){
 return move(x,y,path('M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10Z',honey,'#ab652c',1.4),0,size);
}
let serial=0;
function paint(){
 // Each illustration can be repeated in a gallery, even within one document.
 const prefix='prop'+(++serial)+'-';
 let defs='',next=0;
 function shade(top,bottom){
  const id=prefix+next++;
  defs+='<linearGradient id="'+id+'" x2=".17" y2="1"><stop stop-color="'+top+'"/><stop offset="1" stop-color="'+bottom+'"/></linearGradient>';
  return 'url(#'+id+')';
 }
 function clip(d,items){
  const id=prefix+next++;
  defs+='<clipPath id="'+id+'"><path d="'+d+'"/></clipPath>';
  return '<g clip-path="url(#'+id+')">'+items+'</g>';
 }
 return {shade,clip,definitions:()=>'<defs>'+defs+'</defs>'};
}

function sundae(a,{shade,clip}){
 const cup=a.holder==='컵에 담기',one=a.scoops==='한 스쿱',chocolate=a.flavor==='초콜릿 맛';
 const cone='M57 101 L94 181 Q100 194 106 181 L143 101Z';
 const paper='M45 108 L57 163 Q59 177 100 178 Q141 177 143 163 L155 108Z';
 let sleeve=path(cone,shade('#ffdc86','#d7873d'));
 let grid='';
 for(let x=-14;x<=146;x+=20)grid+='M'+x+' 103l82 82m-82 0l82 -82';
 sleeve+=clip(cone,path(grid,'none','#b96b2e',2.7)+move(0,2,path(grid,'none','#ffe697',1.7)))+path(cone);
 if(cup){
  sleeve=path(paper,shade('#fff7cf','#f5cb9a'));
  let stripes='';
  for(let x=47;x<=144;x+=24)stripes+=path('M'+x+' 111h13l'+(98-x)*.22+' 67h-10Z',shade('#ff8871','#da4c49'),'none');
  sleeve+=clip(paper,stripes)+path(paper)+stitch('M59 160Q101 182 141 160',milk,2.8)+
   box(39,102,122,18,9,shade('#fffbe9','#f5cea0'))+dot(100,143,22,milk,ink)+patch(star,100,144,.86);
 }
 const spoon=a.spoon==='숟가락이 필요해요'?move(138,61,box(-5,-23,10,70,5,shade('#f6ffff','#7dbeca'))+
  path('M-14 -29C-14 -63 14 -63 14 -29C14 -6 -14 -6 -14 -29Z',shade('#faffff','#75c4d2'))+
  path('M-7 -29Q-7 -37 -3 -40','none','#fff',4),28):'';
 const scoop=(x,y,s,variant)=>{
  const brown=variant==='cocoa',pink=variant==='berry';
  const icing=shade(...(brown?['#c88561','#85442c']:pink?['#ffddcb','#f47c93']:['#fffde5','#ffcb78']));
  const light=brown?'#ffca92':'#fffced',shadow=brown?'#703224':pink?'#d7566d':'#cc7e43';
  return move(x,y,path('M-48 6 C-51 -53 42 -67 49 3 C69 21 48 34 37 23 Q23 39 10 27 Q-5 43 -19 28 Q-33 37 -41 24 C-57 32 -66 12 -48 6Z',icing)+
   path('M-38 -9Q-24 -33 -6 -31','none',light,6)+
   path('M-48 17q4 5 10 1 M-29 22q4 5 9 0 M-12 24q9 6 16 -1 M17 22q8 4 14 -3 M42 17q5 3 7 -2','none',shadow,3.7)+
   stitch('M13 -32Q39 -26 42 3',light,2.5)+dot(-25,3,3,light)+dot(34,7,2.8,light),0,s);
 };
 const y=one?81:53;
 const flavor=chocolate?'cocoa':'berry';
 const layers=(one?'':scoop(100,83,1.08,a.flavor?flavor:'vanilla'))+scoop(100,y,one?1.16:.94,flavor);
 const berry=path('M-16 -2Q-16 -16 0 -11Q16 -16 16 -1Q14 15 0 18Q-13 13 -16 -2Z',shade('#ff8176','#df3f47'),ink,3)+
  path('M-17 -13Q-14 -19 -5 -15Q-6 -26 3 -21L5 -14Q12 -20 17 -13L7 -8L10 -3L0 -7L-9 -3L-7 -9Z','#6eb47b',ink,2.3)+
  path('M-8 0v2m8 4v2m7 -9v2','none',honey,2.8);
 const block=box(-15,-17,30,34,3,'#85412f')+box(-10,-12,20,23,3,shade('#cc8051','#a45c3c'),ink,2.7)+path('M-6 4v-11h11','none','#f5ba81',2.1);
 const sprinkles=a.topping==='괜찮아요'?'':move(101,y,
  path('M-33 0l6 5M15 -17l-4 6M33 3l-5 6','none','#26a198',4.7)+
  path('M-11 -15l7 4M-8 9l-4 6M11 4l5 5','none',honey,4.6)+
  path('M2 -4l4 4M-23 -10l3 2M25 -10l2 4','none',chocolate?'#ff929c':'#b54c55',4));
 return glint(27,73)+glint(173,127,.85)+glint(43,33,.68)+
  move(100,100,move(-100,-100,spoon+sleeve+layers+sprinkles+move(115,y-28,chocolate?block:berry,19,.90)),-5);
}

function ferry(a,{shade}){
 const night=a.island==='달섬',late=a.time==='오전 10시';
 const island=path('M106 83Q118 61 136 67Q150 50 162 67Q178 59 188 83Z',shade('#bde68a','#51a68f'),teal,3)+
  path('M104 84Q140 71 190 84L187 90H107Z',honey,ink,2.6)+patch(night?moon:star,153,36,1.18,night?14:8)+glint(181,27,.65);
 const flag=path('M61 62V13','none',ink,4)+path('M62 15Q85 7 100 23Q87 22 62 33Z','#fc6454',ink,3)+stitch('M68 19Q81 16 90 21')+dot(61,12,4,honey,ink,2);
 const roof=path('M58 110L64 59H115L133 110Z',shade('#fffdf1','#ffe1a2'))+
  box(53,50,74,14,6,shade('#ff9480','#db4c3b'))+stitch('M60 57H120')+
  box(69,72,18,18,5,shade('#b5efff','#4eabbc'),teal,3)+
  path('M97 72H112L118 90H97Z',shade('#acebfb','#4395aa'),teal,3)+path('M74 82l4 -4m26 5l4 -4','none','#efffff',3);
 const chimney=move(38,88,box(-12,-29,24,35,4,shade('#ffab77','#e6533a'))+box(-15,-35,30,12,4,teal)+path('M-8 -16H8','none',milk,6),-8);
 const clock=dot(39,99,18,milk,ink,3)+dot(39,99,14,'none','#c18f5d',1.6)+path(late?'M39 88V99L32 95':'M39 88V99H30','none',teal,3.8)+dot(39,99,2.4,'#ee6754');
 const deck=box(28,96,121,32,8,milk)+
  [65,88,111,134].map(x=>box(x-6,101,12,14,3,a.seat==='야외 좌석'?honey:'#519bac',teal,2)).join('')+
  path('M152 109V96L180 89V103M166 93V106','none',ink,3.2);
 const hull=path('M18 114Q105 124 185 100 Q175 149 143 161H42Q22 147 18 114Z',shade('#389b9c','#185477'))+
  path('M18 114Q105 124 185 100L182 111Q114 133 20 124Z',honey,ink,3)+stitch('M31 140Q106 152 168 131','#a8e5da')+
  [107,130,153].map((x,i)=>dot(x,135-i*4,7,milk,teal,2.4)+dot(x,135-i*4,4,teal)).join('');
 const buoy=dot(69,135,22,milk,ink)+dot(69,135,10,teal,ink)+
  path('M59 119L64 128M76 143L81 149M81 122L75 128M62 142L55 147','none','#e55142',9);
 const foam='M10 150q14 13 29 0q15 13 30 0q15 13 30 0q15 13 30 0q15 13 30 0q15 13 30 0';
 const waves=path(foam+'Q177 178 100 177Q26 179 10 150Z',shade('#8ce8dd','#379eb3'),teal,3)+stitch('M32 163Q100 184 167 163',milk,2.5);
 const tickets=a.tickets?Array.from({length:a.tickets==='세 장'?3:2},(_,i)=>move(97+i*15,172-i*4,
  box(-20,-11,40,22,4,shade('#fff2ae','#ffc465'),ink,2.4)+stitch('M6 -8V8',ink,1.3)+dot(-6,0,4,'#db5f46'),-9-i*12)).join(''):'';
 const map=a.map==='지도 받기'?move(148,167,path('M-19 -13L-6 -17L8 -12L21 -16V10L9 15L-6 10L-19 14Z',milk,ink,2.4)+
  path('M-6 -16V10L8 15V-12Z','#75c5b3','none')+stitch('M-15 6Q-9 -12 6 2L15 -6',ink,1.8)+dot(14,-6,3,'#eb6157'),10):'';
 return island+glint(27,30,.85)+flag+chimney+roof+deck+clock+hull+buoy+waves+tickets+map;
}

function belongings(a,{shade}){
 const red=a.color==='빨간색'||(!a.color&&a.thing==='모자');
 const fabric=red?shade('#ff9983','#ce4145'):shade('#89d1e2','#2874ad');
 const trim=red?'#9f3943':'#235978',light=red?'#ffd5a9':'#c9edfc';
 const badge=a.patch==='하트 무늬'?heart:star;
 const bag=box(75,16,52,34,14,'none',ink,14)+box(75,16,52,34,14,'none','#f1b269',8)+
  box(18,103,44,63,13,trim)+box(138,103,44,63,13,trim)+
  path('M20 114H43M155 114H181','none',honey,6)+
  path('M34 157L36 81Q40 28 99 28Q163 27 164 84L166 158Q165 182 143 182H57Q35 181 34 157Z',fabric)+
  path('M43 98V80Q48 39 99 39Q151 39 155 81V99','none',trim,7)+
  stitch('M43 98V80Q48 39 99 39Q151 39 155 81V99',milk,2.5)+
  path('M46 78L39 102Q41 110 50 104L50 79Z',honey,ink,2.6)+dot(45,100,2.5,ink)+
  path('M65 63Q80 48 103 50','none',light,4)+
  box(49,102,102,66,15,trim)+box(49,97,102,66,15,fabric)+
  stitch('M56 125V144Q56 157 69 157H132Q144 157 144 144V125')+
  path('M49 109Q49 97 62 97H138Q151 97 151 109V120Q98 131 49 120Z',shade('#ffdc94','#f1a24a'),ink,3)+
  stitch('M54 114Q100 123 145 114',milk,2.3)+box(91,114,19,25,6,'#b46a3d',ink,3)+dot(100,130,4,honey,ink,1.6)+
  patch(badge,102,78,1.12,-5);
 const cap=dot(107,43,11,honey,ink,3)+path('M33 128Q26 42 107 42Q180 43 179 130Q117 146 33 128Z',fabric)+
  path('M113 45Q150 74 141 131L176 128Q176 64 113 45Z',trim,'none')+
  stitch('M112 47Q151 80 141 134M95 47Q54 61 49 121',milk,2.8)+
  dot(156,85,4,milk,ink,2)+dot(166,106,4,milk,ink,2)+
  path('M35 126Q110 111 178 130Q176 144 143 145Q80 165 39 151Q24 142 35 126Z',trim)+
  path('M38 121Q79 116 147 129Q112 146 75 161Q34 179 13 160Q-1 140 38 121Z',fabric)+
  stitch('M34 131Q13 142 20 153Q26 167 68 155Q94 144 119 133',light,3)+
  patch(badge,90,88,1.42,-8);
 const place=a.place?move(156,166,dot(0,0,19,milk,ink,3)+(a.place==='공원에서'?
  path('M0 11V-3','none',ink,4)+path('M-11 3Q-9 -10 0 -14Q9 -10 11 3Z','#68ae73',ink,2):
  path('M-10 9V-3H10V9Z',honey,ink,2)+path('M-13 -2L0 -13L13 -2Z','#ec7461',ink,2)+box(-3,2,6,8,1,teal,'none'))):'';
 const time=a.when?move(34,42,a.when==='어제'?patch(moon,0,0,.8):dot(0,0,11,honey,ink,2.7)+
  Array.from({length:8},(_,i)=>group('rotate('+i*45+')',path('M0 15v4','none','#b47132',3))).join('')):glint(31,50);
 return time+glint(170,39,.85)+move(100,100,move(-100,-100,a.thing==='모자'?cap:bag),7)+place;
}

export function sceneArt(scene,pairs=[]){
 const choice=Object.fromEntries(pairs.map(({q,a})=>[q.id,a.ko]));
 const palette=paint();
 const render=scene==='cream'?sundae:scene==='boat'?ferry:scene==='lost'?belongings:null;
 if(!render)return '';
 const drawing=render(choice,palette);
 return '<svg class="scene-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true" focusable="false" fill="none" stroke="none" stroke-linecap="round" stroke-linejoin="round">'+
  palette.definitions()+'<ellipse cx="100" cy="182" rx="64" ry="8" fill="#613c26" opacity=".14"/>'+drawing+'</svg>';
}
