// Six stills per story. Use the normalized story progress, from 0 to 5.
const cream='#fff6d9',gold='#ffd363',ink='#613e38',red='#e95e50',pine='#17574d';
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const group=(x,y,body,s=1,a=0)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+body+'</g>';
const paint=(fill,stroke,width)=>'fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const p=(d,c='none',s='none',w=2)=>'<path d="'+d+'" '+paint(c,s,w);
const line=(d,s,w=2)=>p(d,'none',s,w);
const sew=(d,c=cream,w=1.6)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="3 5"/>';
const oval=(x,y,r,h,c,s='none',w=2)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" '+paint(c,s,w);
const dot=(x,y,r,c,s,w)=>oval(x,y,r,r,c,s,w);
const rect=(x,y,w,h,c,r=0,s='none',t=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" '+paint(c,s,t);
const sparkle=(x,y,s=1,c=cream)=>group(x,y,p('M0 -11 Q1 -1 8 0 Q1 1 0 11 Q-1 1 -8 0 Q-1 -1 0 -11',c),s);
const star=(x,y,s=1,c=gold)=>group(x,y,p('M0 -13L4 -5L13 -4L7 3L8 12L0 8L-8 12L-7 3L-13 -4L-4 -5Z',c,'#a56341',1.6)+line('M-6 -2L-2 -3L0 -7',cream,1.8),s,12);
const cloud=(x,y,s=1,c=cream)=>group(x,y,p('M0 0Q-4 -17 17 -16Q25 -46 51 -30Q61 -27 63 -14Q85 -18 88 0Z',c),s);
const glimmers=(n,y,h,c)=>times(n,i=>rect((i*151+31)%642,y+i*31%h,8+i*29%35,2+i%2,c,2));
const gull=(x,y,s)=>group(x,y,line('M-12 -4Q-4 -5 0 2Q5 -5 13 -4','#34596a',2.8),s);
const leaf=(x,y,a,s,c)=>group(x,y,p('M0 0Q-24 -23 -1 -48Q21 -30 0 0Z',c)+line('M0 0L-1 -34','#ffffff50',2),s,a);
const flower=(x,y,c,s=1)=>group(x,y,times(6,i=>group(0,0,oval(0,-7,4.8,7,c),1,i*60))+dot(0,0,5,'#e58b33')+dot(-1,-1,3,gold),s,14);
const leaves=(x,y,s=1)=>group(x,y,times(6,i=>leaf(0,0,i*29-73,.62+(i*5%6)/9,['#368257','#79ab4c','#4e9951'][i%3])),s);
const shadow=(x,y,r=40)=>oval(x,y,r,r*.17,'#49231d32');
const flag=(x,y,s=1)=>group(x,y,line('M0 0V-40',ink,3)+p('M1 -38Q9 -44 30 -30Q19 -30 1 -23Z',red,ink,2)+dot(0,-40,3.8,gold,ink),s);
const apple=group(0,0,p('M0 -14C-30 -26 -19 25 0 16C19 25 30 -26 0 -14Z',red,ink,2.5)+line('M-1 -12L3 -23',ink,3)+leaf(1,-19,67,.33,pine)+line('M-12 -4Q-12 -9 -7 -10',cream,3),.95);
const glass=group(0,0,p('M-16 -42H16L12 0H-12Z','#ffd164',ink,2.6)+oval(0,-42,16,4,cream,ink)+dot(-13,-39,10,gold,ink)+dot(-13,-39,6,'#ffa541',cream)+line('M3 -39L10 -60L23 -64',red,5)+line('M-7 -25L-6 -12',cream,4));
function picnic(n,g){
 const sea=g('#479dac','#98e9cd'),sky=g('#74d5e6','#ffedbd'),cloth=g('#fff5d2','#f8c7a3');
 const melon=group(0,0,p('M-34 0A34 32 0 0 0 34 0Z','#428265',ink,2.5)+p('M-30 0A30 27 0 0 0 30 0Z','#ff7266',cream,3)+times(5,i=>oval(16*Math.cos((i+.5)*.63),15*Math.sin((i+.5)*.63),1.7,2.7,ink)),1,-8);
 const basket=group(342,155,shadow(0,15,61)+line('M-40 -27C-40 -94 40 -94 40 -27',ink,10)+line('M-40 -27C-40 -94 40 -94 40 -27','#e4a763',4)+
  group(-14,-28,apple,.93,-22)+group(26,-23,rect(-9,-35,18,56,'#ffc269',9,ink)+line('M-4 -23L3 -27M-4 -15L3 -19M-4 -7L3 -11',cream,3),1,27)+
  p('M-50 -30H50L41 11Q0 21 -41 11Z','#d98b48',ink,3)+times(3,j=>line('M-42 '+(-17+10*j)+'q42 8 84 0','#a55f36',5))+
  times(8,i=>line('M'+(-39+i*11)+' -25l'+(4-i)+' 34','#f1ad60',5))+
  rect(-53,-35,106,13,'#ffcf78',5,ink,3)+sew('M-45 -28H44')+group(2,-7,rect(-16,-17,32,40,'#d85345',3,ink)+sew('M-10 -10V17H10V-10')+star(0,1,.67)));
 const end=group(511,76,line('M0 91L0 0',ink,7)+line('M-1 90V0','#e4b66e',3)+
  p('M-84 0Q-56 -51 0 -52Q56 -51 84 0Q63 17 42 0Q21 17 0 0Q-21 17 -42 0Q-63 17 -84 0Z',red,ink,3)+
  p('M-42 0Q-30 -42 0 -52V0Q-21 17 -42 0M42 0Q33 -41 0 -52Q56 -51 84 0Q63 17 42 0',cream,ink,2)+sew('M-76 -2H-44M4 -2H38')+dot(0,-52,5,gold,ink),1,8);
 return rect(0,0,640,108,sky)+dot(262,50,34,'#ffedaa88')+dot(262,50,26,'#ffe190',cream,3)+cloud(66,54,1.6)+cloud(315,57,.94)+cloud(528,43,1.3)+
  p('M0 96Q124 52 171 87Q198 69 242 98M411 98Q465 57 509 89Q605 50 640 71V101Z','#6bb3a2')+
  rect(0,96,640,124,sea)+glimmers(29,98,43,'#fffacd99')+
  group(211+19*n,104,p('M-22 0H21L14 9H-15Z',red,ink)+line('M0 0V-38',ink)+p('M-2 -36L-19 -4H-2Z',cream)+p('M3 -30L18 -5H3Z',gold))+
  p('M-10 153Q96 125 222 145T441 141T660 133V230H-10Z',g('#ffdf99','#f8b96c'),'#fffae1',8)+
  gull(185,32,.81)+gull(219,53,.58)+gull(390,33,.95)+
  group(405,176,p('M-136 -33H127L182 25L-172 34Z',cloth,ink,2.5)+
   times(9,i=>p('M'+(-132+i*30)+' -32h14l'+(i*10-33)+' '+(65-i)+'h-19Z','#eb685a'))+
   line('M-148 -8L148 -10M-160 18L169 13','#fff8dd9e',9)+sew('M-164 29L173 21',ink))+
  (n===5?end:'')+basket+
  shadow(439,184,50)+oval(439,177,54,16,'#79bdaf',ink,2.6)+oval(439,174,47,11,cream)+
  (n>=1?group(434,149,melon):'')+(n>=2?group(478,164,apple):'')+
  (n>=3?group(528,177,glass):'')+(n>=4?group(287,168,glass,.85,-7):'')+
  leaves(32,222,1.65)+leaves(623,223,1.5)+flower(611,192,cream)+flower(636,167,'#ef6159',1.2);
}
function garden(n,g){
 const x=229+n*48,y=[162,168,155,164,148,136][n];
 const animal=group(x,y,shadow(0,16,38)+
  p('M-10 10C-74 21 -65 -54 -35 -41Q-19 -34 -30 -24Q-38 -18 -43 -28Q-44 -4 -20 -8Z','#ca6741',ink,3)+
  sew('M-19 6Q-56 5 -49 -28Q-46 -41 -34 -35','#ffbd7c')+
  oval(-3,0,23,20,'#dc7b44',ink,3)+oval(4,5,13,13,'#ffdfac')+
  oval(-14,16,10,5,'#ab5638',ink)+oval(14,16,9,5,'#ab5638',ink)+
  p('M-18 -32L-17 -55L-3 -45Q8 -49 17 -44L29 -51L28 -26Q35 -3 4 -6Q-24 -7 -18 -32Z','#f4954c',ink,3)+
  oval(11,-17,18,10,'#ffe4b4')+dot(-1,-27,3.6,ink)+dot(20,-27,3.3,ink)+dot(-2,-28,1.1,cream)+
  oval(11,-20,4.4,3.3,ink)+line('M11 -18q-1 7 5 4',ink,1.5)+oval(-9,-19,4,2.4,'#ff8764')+
  p('M-18 -9Q5 -3 18 -10L14 -1L-6 3L-27 13L-25 1Z','#6cbfc0',ink,2)+
  (n===5?group(22,-66,p('M0 8C-27 -10 -5 -16 0 -6C8 -17 24 -7 0 8Z',red,ink,2)):''));
 const cottage=group(486,120,rect(-56,-52,111,75,'#ffdc92',9,ink,3)+
  rect(-19,-32,40,55,n===5?'#ffb957':'#995438',18,ink,3)+dot(11,-8,3,gold)+
  dot(36,-17,10,'#ffd254',ink,3)+line('M36 -27V-7M26 -17H46',ink)+
  p('M-75 -47Q-67 -100 0 -99Q65 -99 76 -47Q73 -33 39 -41Q0 -32 -35 -42Q-73 -33 -75 -47Z',g('#f88b61','#c44b35'),ink,3)+
  sew('M-67 -50Q0 -42 67 -50')+oval(-31,-68,12,8,cream)+dot(16,-79,9,'#ffe4bf')+dot(45,-60,7,cream)+dot(0,-100,7,'#ffbf53',ink));
 return rect(0,0,640,220,g('#559e82','#fff09a'))+dot(326,55,51,'#fff4a450')+
  times(11,i=>rect(i*69-20,-30,14+i%3*7,188,'#1d655637',5))+
  times(14,i=>dot(i*51,114+i*31%31,32+i*20%23,['#3a8964','#65aa61','#83b660'][i%3]))+
  p('M0 138Q188 105 389 133Q488 118 640 126V224H0Z',g('#9ebd58','#5fa567'))+
  p('M191 220Q183 166 356 167Q449 165 468 126H508Q492 182 396 185Q252 193 320 220Z','#f6ca84')+
  times(9,i=>dot(i*81,8-i*17%28,38+i*13%27,['#1b6654','#34795c','#45955c'][i%3]))+
  p('M535 -9Q629 63 567 157L660 180V-10Z','#73503b',ink,4)+line('M580 -7Q631 85 598 139','#996244',10)+
  cottage+times(12,i=>flower(172+i*22,127+i*19%17,[cream,'#ff9580','#feda65'][i%3],.48+i%3*.12))+
  times(n,i=>star(248+i*47,190-i*4,.56))+
  animal+times(8,i=>leaves(i*95-10,234,.78+i%3*.25))+
  times(13,i=>flower(i*53,192+i*7%28,[cream,'#ffa182','#fad05a'][i%3],.7+i%4*.17))+
  times(9,i=>sparkle(130+i*51,40+(i*37)%96,.4+i%3*.22,'#fffb95'));
}
function boat(n,g){
 const over='#524341',fold='#804f39';
 const vessel=group(361+n*15,n===5?142:148,shadow(0,22,96)+
  p('M-102 -34L-34 -18L0 -72L46 -16L102 -34L58 20H-56Z',cream,fold,3)+
  p('M-33 -17L0 -72V-1Z','#f5c876',fold,2)+
  p('M0 -2L0 -72L44 -17Z','#ffe9ac',fold,2)+
  p('M-102 -34L0 -1L102 -34L58 20H-56Z',g('#fffce3','#ffd695'),fold,3)+
  p('M-101 -34L52 17H-56Z','#fff1c7',fold,2)+
  line('M-83 -19L-55 12H51L81 -18',red,4)+
  sew('M-77 -12L-56 8H49L73 -11',fold,1.2)+
  (n>=1?flag(0,-68,.85):'')+(n>=2?star(-34,-2,.73):'')+
  (n>=3?times(3,i=>dot(25+i*11,-1-i*2,3.7,'#58b6bf',ink,1.6)):'')+
  (n>=4?group(-12,-90,sew('M0 0Q-34 31 -82 -2',cream,2.7)+times(4,i=>group(-73+i*16,[1,8,11,9][i],p('M-6 0L5 0L0 13Z',[red,gold,'#7ae3e3',cream][i],fold,1.8)))):''),
  n===5?.85:1,n===5?4:-4);
 const window=rect(0,0,640,220,g('#396281','#bee0da'))+
  cloud(150,60,1.6,'#9abcca')+cloud(333,41,.9,'#89adc2')+cloud(467,62,1.45,'#9abcca')+
  p('M0 125Q170 50 273 103Q335 71 423 117Q508 54 640 104V172H0Z','#426f71')+
  rect(0,113,640,108,g('#77b2ae','#285a69'))+glimmers(33,113,98,'#c1e5d9')+
  times(54,i=>line('M'+(i*89%643)+' '+(i*41%152)+'l-6 14','#f7ffff6b',1.7))+
  rect(151,-10,16,182,'#815135',2,over,3)+rect(556,-10,16,182,'#815135',2,over,3)+rect(0,6,640,17,'#83533a',0,over,3)+line('M0 19H640','#d39561',3)+
  rect(0,0,146,216,'#966442')+rect(574,0,66,216,'#965e42')+
  times(6,i=>line('M0 '+i*34+'h146M574 '+i*34+'h66','#634238',3));
 const bench=rect(0,154,640,67,g('#f6ba68','#a85b34'),2,over,3)+
  line('M0 159H640M0 191H640','#f6cf8b',3)+line('M0 194H640','#7e492d',2)+glimmers(14,164,54,'#96502275')+
  group(230,181,p('M-47 -9L-6 -31L40 -7L3 7Z',cream,ink,2)+sew('M-37 -10L32 -6',red))+
  group(250,195,rect(-35,-4,64,8,gold,2,ink)+p('M29 -4L41 0L29 4Z',cream,ink)+line('M37 0H41',ink,3)+rect(-37,-4,11,8,red,2,ink),1,-13)+
  group(554,158,times(4,i=>group(0,-6,rect(-4,-78+i*6,8,75,['#77ced9',red,gold,'#6ab557'][i],1,ink),1,-16+i*13))+
   rect(-26,-34,51,49,'#67b8b5',9,ink,3)+rect(-29,-42,57,13,'#94d4bd',4,ink,3)+star(0,-10,1));
 const lantern=group(215,61,line('M0 -46V-19',ink,4)+dot(0,4,63,'#fff69926')+dot(0,4,38,'#ffda7840')+rect(-16,-14,32,41,g('#fff7b4','#ffa745'),7,ink,3)+
  line('M-15 -10L15 24M15 -10L-15 24',ink,2)+rect(-22,-20,44,10,red,3,ink)+rect(-20,24,40,8,'#ab4f37',3,ink)+dot(0,8,8,'#fffadc'));
 return window+lantern+
  (n<5?bench+vessel:
   vessel+p('M0 154H143L201 220H0ZM640 145H594L536 220H640Z','#b17646',ink,3)+
   times(7,i=>sparkle(309+i*32,172+i*23%31,.48+i%3*.23,'#ffefa0')))+
  group(605,87,dot(0,0,39,'#87462d',ink,3)+dot(0,0,35,cream)+dot(0,0,20,'#87513e',ink,3)+
   times(4,i=>group(0,0,p('M-12 -33Q0 -37 12 -33L7 -19H-7Z',red),1,i*90)),.99,25);
}
function stars(n,g){
 const sky=g('#192c5d','#866ca1'),far=g('#8d80b4','#4d538b');
 const moon=group(520,71,dot(0,0,78,'#ffeeb316')+dot(0,0,61,'#ffeeac29')+
  p('M20 -45C-3 -12 16 24 50 18A51 51 0 1 1 20 -45Z',g('#fff4b7','#ffbd5b'),'#ffeca0',3)+
  sew('M7 -43C-68 -35 -51 76 37 26',cream,2)+line('M-26 2q6 6 12 -1','#66434c',3)+oval(-21,12,6,3,'#f29556')+star(29,-12,1.2));
 const balloon=group(266+n*37,113-8*n,
  line('M-18 41L-13 69M18 41L13 69M-8 41L-6 69M8 41L6 69','#fed18e',2)+
  rect(-20,66,40,24,'#c5853f',7,ink,3)+rect(-22,64,44,9,gold,3,ink)+sew('M-16 80H16')+
  p('M-20 43C-34 18 -80 -4 -59 -51C-38 -96 38 -96 59 -51C80 -4 34 18 20 43Z',g('#f88981','#c14d57'),ink,3)+
  p('M-14 43C-32 15 -74 -49 -6 -82C-30 -50 -15 14 -5 43ZM14 43C32 15 74 -49 6 -82C30 -50 15 14 5 43Z',cream,'#b85846',2)+
  sew('M-53 -49Q-74 6 -15 36M54 -48Q70 7 16 36',gold,2)+rect(-20,39,40,9,'#86c6b8',3,ink)+
  line('M-60 -13Q-37 17 -11 -6Q12 15 39 -6Q49 2 59 -13','#91494a',2.4)+
  times(5,i=>dot([-45,-30,1,22,48][i],[-1,4,2,3,-1][i],4,gold,ink,1.5))+
  dot(0,-24,21,'#5d7796',cream,3)+star(0,-24,1.16),.88,-7+n*2);
 return rect(0,0,640,220,sky)+
  times(74,i=>dot((i*97)%643,(i*73+14)%203,i%3*.58+.66,i%3?'#fff9cbad':'#f9af96'))+
  times(11,i=>sparkle(i*60+21,i*37%113+19,.5+i%3*.27))+
  group(391,37,line('M0 0l-66 -30','#ffd08245',9)+line('M0 0l-66 -30','#ffeba1',2)+star(0,0,.72))+
  moon+cloud(27,123,1.5,'#b29cc769')+cloud(364,139,1,'#cba6ce6b')+
  times(12,i=>dot(i*63,202+i%2*13,40+i*31%21,far))+
  sew('M203 191Q335 130 521 177',gold,2)+times(5,i=>star(i*60+247,[174,164,158,162,171][i],.78,i<n?gold:'#827ea8'))+
  balloon+(n===5?times(6,i=>sparkle(357+i*34,122+i*17%28,.6+i%3*.19,gold)):'')+
  times(10,i=>dot(81*i-7,238,44+i*5%14,i%3?'#ccb4d4':'#f1d7e5'))+cloud(499,223,1.62,'#f4dce3');
}
// Small stitched badges use pre-drawn primitives only. Passing arbitrary text
// can neither insert markup nor select an external asset.
const eyes=dot(-6,0,2.5,ink)+dot(6,0,2.5,ink)+line('M-3 5Q0 9 3 5',ink,1.6);
const props={
 crab:line('M-9 -2L-17 -7M-7 2L-18 4L-21 9M-6 5L-14 11L-13 15M9 -2L17 -7M7 2L18 4L21 9M6 5L14 11L13 15',ink,3)+
  p('M-20 -17L-16 -11L-11 -16C-5 2 -29 0 -20 -17ZM20 -17L16 -11L11 -16C5 2 29 0 20 -17Z',red,ink)+oval(0,2,14,11,'#ff7c56',ink)+eyes,
 apple:group(0,3,apple),
 sandwich:p('M-21 4L6 -11L21 4L21 12L-21 12Z','#f2b448',ink)+line('M-20 6L-13 4L-5 6L4 4L10 6L20 4','#48834b',5)+
  p('M-21 1L5 -14L21 1Z','#ffdda3',ink)+line('M-11 -1L-2 -6',cream,3),
 juice:group(0,19,glass,.61),
 basket:line('M-12 -6C-12 -25 12 -25 12 -6',ink,5)+p('M-18 -6H18L14 14H-14Z','#d48244',ink)+
  rect(-20,-8,40,8,gold,3,ink)+sew('M-11 7H11',cream,3),
 cookie:dot(0,0,18,'#edaa55',ink,2.5)+line('M-12 -5Q-10 -11 -5 -12',cream,3)+
  dot(6,-8,3,ink)+dot(-2,0,3.5,ink)+dot(-8,9,2.8,ink)+dot(8,6,3,ink),
 banana:p('M12 -17L16 -18L17 -8Q20 17 -17 13L-19 8Q9 5 12 -17Z',gold,ink)+line('M-10 10Q10 7 13 -6','#dc872f',2.2),
 shell:p('M-6 15L-20 -4Q-24 -12 -13 -12Q-9 -20 0 -15Q9 -20 13 -12Q24 -12 20 -4L6 15Z','#fcad93',ink)+
  line('M-13 -9L-4 9M0 -12V8M13 -9L4 9',cream,2.5)+oval(0,13,8,3,'#d77459',ink),
 squirrel:p('M-4 11C-31 17 -22 -22 -10 -13C-5 -9 -9 -5 -13 -6Q-17 6 -6 0Z','#d06536',ink)+
  p('M-8 -3L-9 -15L0 -9Q5 -11 10 -9L17 -15L18 -1Q22 13 4 13Q-14 13 -8 -3Z','#ef9247',ink)+
  oval(5,7,10,5,cream)+group(5,0,eyes,.86),
 bird:p('M-17 0Q-27 -6 -14 8Q6 21 14 3Q20 -16 6 -15Q-3 -16 -6 -3Z','#67cad5',ink)+
  p('M15 -8L23 -4L15 -1Z',gold,ink)+dot(7,-7,2.5,ink)+oval(-5,3,7,5,'#26848e'),
 flower:flower(0,0,'#ef6d56',1.34),
 leaf:group(0,0,p('M-11 13Q-23 -12 15 -16Q20 18 -11 13Z','#72b858',pine)+line('M-16 18L8 -9M-5 5L-7 -4M0 0L9 0',pine,2.6)),
 paw:oval(0,7,13,10,'#a36044',ink)+times(4,i=>oval(-15+i*10,[-4,-12,-12,-4][i],4,5,'#a36044',ink,1.4)),
 mouse:dot(-12,-10,10,'#baa5a6',ink)+dot(12,-10,10,'#baa5a6',ink)+dot(-12,-10,6,'#ffa4a2')+dot(12,-10,6,'#ffa4a2')+
  oval(0,3,15,13,'#ccbdb8',ink)+eyes+oval(0,6,3,2.5,ink),
 sail:p('M-20 6H20L12 15H-12Z','#449cad',ink)+line('M1 -18V7',ink,3)+p('M-2 -18L-15 2H-2ZM4 -11L16 2H4Z',red,ink),
 flag:flag(-9,17,.8),
 umbrella:line('M0 -17V12Q0 21 8 14',ink,3)+p('M-19 1Q-17 -15 0 -15Q17 -15 19 1Q12 -4 6 1Q0 -4 -6 1Q-12 -4 -19 1Z',red,ink)+
  p('M-6 0Q-4 -12 0 -14Q5 -10 6 0Q0 -4 -6 0',cream),
 paper:p('M-13 -17H5L13 -9V17H-13Z','#fffcf0',ink)+line('M5 -17V-9H13',ink)+line('M-8 -4H5M-8 2H8M-8 8H2','#5493ad',2.5),
 map:p('M-18 -11L-6 -16L5 -11L18 -16V11L5 16L-6 11L-18 16Z','#8fcab3',ink)+line('M-6 -14V9M5 -8V14',cream)+sew('M-13 7Q-11 -8 7 -1',ink,2.5)+line('M6 -7L14 1M14 -7L6 1',red,3),
 star:star(0,0,1.48),
 telescope:line('M-11 17L0 -2L12 17M0 -2V17',ink,3)+group(0,-5,rect(-21,-3,26,7,gold,2,ink)+rect(-6,-6,23,12,'#4f91ab',3,ink)+rect(12,-9,8,18,gold,2,ink),1,-24),
 moon:p('M7 -17Q-6 6 18 6A18 18 0 1 1 7 -17Z',gold,ink)+sparkle(11,-8,.77,'#617dbd'),
 cloud:oval(-9,2,11,9,'#84c5e4',ink)+dot(0,-4,12,'#84c5e4',ink)+dot(11,3,9,'#84c5e4',ink)+
  rect(-12,-4,25,14,'#84c5e4',7)+line('M-7 -7Q-5 -13 2 -12',cream,3)
};
export const propIds=Object.freeze(Object.keys(props));
function patches(draw,items){
 if(!Array.isArray(items))return '';
 const chosen=[...new Set(items.filter(item=>typeof item==='string'&&Object.hasOwn(props,item)))].slice(0,2);
 const left=draw===picnic||draw===boat;
 const rim=left?'#9e6045':draw===garden?pine:'#69558e';
 return chosen.map((id,i)=>group(left?194+i*64:561-i*64,181+i*3,
  shadow(1,26,30)+dot(0,0,31,cream,rim,2.8)+
  sew('M0 -26A26 26 0 1 1 0 26A26 26 0 1 1 0 -26',rim,1.5)+props[id],1,i?6:-6)).join('');
}
const scenes={picnic,garden,boat,stars};
let serial=0;
export function panorama(scene,phase=0,items=[]){
 const draw=Object.hasOwn(scenes,scene)?scenes[scene]:picnic;
 const n=Number.isFinite(phase)?Math.min(5,Math.max(0,Math.round(phase))):0;
 const prefix='bay'+(++serial)+'-';
 let defs='',count=0;
 function gradient(a,b){
  const id=prefix+count++;
  defs+='<linearGradient id="'+id+'" x1="0" x2="0" y1="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
  return 'url(#'+id+')';
 }
 const body=draw(n,gradient)+patches(draw,items);
 const weave='<pattern id="'+prefix+'cloth" patternUnits="userSpaceOnUse" width="6" height="6">'+line('M1 0v6M4 0v6','#fff7d520',.8)+line('M0 2h6M0 5h6','#56283b12',.8)+'</pattern>';
 return '<svg class="panorama" viewBox="0 0 640 220" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="presentation" aria-hidden="true" focusable="false" fill="none" stroke="none" stroke-linejoin="round" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg"><defs>'+defs+weave+'</defs>'+body+rect(0,0,640,220,'url(#'+prefix+'cloth)')+'</svg>';
}
