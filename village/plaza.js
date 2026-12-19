import {activityNames,firstVariant} from '../festival/activity-names.js?v=63';
import {houses} from '../festival/rules.js?v=61';
import {loadBook} from '../festival/save.js?v=61';
import {readGifts,giftKey,presentGifts,glimmer} from '../pixel/gifts.js';
import {prepareHouses} from '../pixel/houses.js';
import {makeTown,trails,names,miniature,invalidateHouses} from './landscape.js';
import {learner,selectLearner} from '../platform/learner.js';
import {readPick,selectionKey} from '../pixel/preferences.js';
import {sheets,walker,people,looks} from '../pixel/sprites.js';
import {paintLayer} from '../pixel/lighting.js';
import {makeRng,createWind,swing} from '../vendor/pixelcore/village.js';

const $=id=>document.getElementById(id);
const scene=$('lane'),canvas=$('town-map'),portals=$('portals'),dialog=$('place'),hint=$('hint-town');
const ctx=canvas.getContext('2d',{alpha:false}),fx=document.createElement('canvas');
fx.id='fx';fx.setAttribute('aria-hidden','true');canvas.after(fx);
const params=new URLSearchParams(location.search),request=params.get('who');
if(request==='tae'||request==='se')selectLearner(request);
const who=learner(),calm=matchMedia('(prefers-reduced-motion: reduce)');
if(location.search)history.replaceState(history.state,'',location.pathname);
const {sin,cos,round,max,min,hypot,abs,PI}=Math;
const player={x:0,y:0,dir:'front',moving:false};
let town,grid,actor,layer,route=[],arrival=null,speed=0,frame=0,last=0,t=0,wave=0,busy=false;
let lampColor='gold', tipTimer,lookRequest=0;
const held=new Set();
const isPaused=()=>document.hidden||dialog.open||busy||document.documentElement.hasAttribute('data-village-room');
function message(text,delay=2400){
  clearTimeout(tipTimer);
  hint.classList.remove('fade');hint.textContent=text;
  if(delay)tipTimer=setTimeout(()=>hint.classList.add('fade'),delay);
}
function address(path){
  const url=new URL(path,location.href);
  url.searchParams.set('who',who);
  return url.href;
}
const titleTag=$('nametag');
let gifts={};
function equip(){
 gifts=readGifts(who);
 titleTag.hidden=!gifts.title;
 titleTag.textContent=gifts.title?.label||'';
 canvas.dataset.gifts=Object.values(gifts).map(g=>g.id).join(' ');
 const sky=gifts.background?.colors;
 const bar=document.querySelector('#town .ribbon');
 bar.style.backgroundImage=sky?'linear-gradient(110deg,'+sky.map(c=>c+'3d').join(',')+'),linear-gradient(#fff7df,#f6e5c7)':'';
}
function wardrobe(){
 equip();
 const turn=++lookRequest, variant=readPick(who)??0;
 $('change').href=address('../');
 $('change').querySelector('i').style.backgroundImage='url("../pixel/assets/'+who+'-small.webp")';
 $('change').querySelector('i').style.backgroundPosition='0% '+variant*50+'%';
 $('change').querySelector('span').textContent=people[who];
 $('change').ariaLabel=people[who]+' · '+looks[who][variant]+', 캐릭터 다시 고르기';
 canvas.dataset.who=who;canvas.dataset.look=variant;
 sheets(who).then(images=>{
   if(turn!==lookRequest)return;
   actor=walker(images,who,variant,gifts);paint();
 }).catch(()=>message('캐릭터를 불러오지 못했어. 건물을 눌러 놀 수 있어.'));
 try{lampColor=localStorage.getItem('magic-village-post-lamp-v1:'+who)==='mint'?'mint':'gold'}catch{}
 fx.dataset.tone=lampColor;
}
const pages={
 academy:[
  ['학년별 문제 풀기','../early/','유치·초1·초2 · 다섯 과목'],
  ['과목별 놀이 고르기','../learning.html','수학·국어·영어·한자'],
  ['세 과목 문제 고르기','academy','수학·국어·영어'],
  ['수와 길이 비교하기','math','개수·길이·무게'],
  who==='tae'?['짧은 영어 문장 읽기','../learning.html?game=growth-english-3']:['영어 듣고 동물 찾기','../learning.html?game=growth-english-1'],
  ['생활 영어 연습하기','english'],
  ['수학 25문제 연습하기','practice'],
  ['오늘의 맞춤 문제 풀기','adaptive','복습·도전·응용'],
  ['내 기록과 단계 보기','growth','과목별 단계 바꾸기']
 ],
 post:[
  ['색과 도장으로 편지 나누기','../moon-post/?mission=sort'],
  ['선물 배달할 길 찾기','../moon-post/'],
  ['이야기 읽고 길 고르기','quest']
 ],
 closet:[
  ['옷과 소품 고르기','../pixel/'],
  ['모은 별로 선물 사기','shop'],
  ['내 선물과 놀이 기록 보기','../learning.html?view=collection']
 ],
 garden:[
  ['나비와 꽃 세 송이 찾기','../pixel/?walk=1'],
  ['나무와 꽃 키우기','garden'],
  ['리본 길이 재기','../fairy-math-garden/?course=length'],
  ['오래 기억한 문제 보기','ecology','7일·14일·30일 뒤 기록'],
  ['딸기를 두 바구니에 나누기','../learning.html?game=fairy-baskets']
 ],
 library:[
  ['두 단서로 사건 풀기','../learning.html?game=clue-library'],
  ['국어 낱말과 문장 읽기','korean'],
  ['급수별 한자 카드 보기','../learning.html?view=hanja'],
  ['학년별 수학 문제집 풀기','../learning.html?view=workbooks'],
  ['수학 경시대회 시험지 고르기','kma','학년별 25문제'],
  ['내 시험지 이어 풀기','bebsu','틀린 문제만 다시 풀기'],
  ['한자 뜻과 소리 맞히기','hanja']
 ],
 harbor:[
  ['물고기 먹이 주기','pond'],
  ['바다 생물 관찰하기','ocean'],
  ['직업과 하는 일 알아보기','career'],
  ['친구와 쌓은 추억 보기','friends'],
  ['축제의 마지막 장면 고르기','../festival/#finale']
 ]
};
const guides={
 post:['bunny','편지 분류·선물 배달','도장이 같은 편지를 모으고, 선물을 배달할 길도 찾아보자.'],
 academy:['teacher','과목별 문제·복습','어떤 과목을 해 볼까? 풀던 문제를 이어서 해도 좋아.'],
 closet:['cat','옷 갈아입기·선물','문제를 풀어 모은 별로 옷과 간식, 동물 친구를 골라 봐.'],
 library:['owl','글 읽기·한자·시험지','단서를 읽고 사건을 풀어 보자. 풀던 시험지도 여기 있어.'],
 garden:['squirrel','식물 키우기·길이 재기','꽃에 물을 주거나 리본 길이를 재 볼까?'],
 harbor:['fox','물고기 돌보기·직업','물고기에게 먹이를 주고 바다에 사는 친구들을 만나 보자.']
};
const preschool=who==='se';
const track=preschool?'preschool':'primary';
dialog.dataset.track=track;
$('town').dataset.track=track;
// Keep every destination reachable. Reading-heavy activities are one layer
// deeper for early readers and the chosen curriculum level is left intact.
const first={
 academy:['../early/','../learning.html?game=growth-english-1'],
 library:['../early/?subject=kr','../early/?subject=hj'],
 garden:['../pixel/?walk=1','../learning.html?game=fairy-baskets'],
 post:['../moon-post/?mission=sort','../moon-post/'],
 closet:['../pixel/','shop'],harbor:['pond','ocean']
};
const littleLabels={
 '../early/':'그림 보고 풀기','../early/?subject=kr':'말소리 듣기','../early/?subject=hj':'한자 그림 찾기',
 '../learning.html?game=growth-english-1':'동물 이름 듣기','../pixel/?walk=1':'나비와 꽃 찾기',
 '../learning.html?game=fairy-baskets':'딸기 나누기','../moon-post/?mission=sort':'편지 나누기',
 '../moon-post/':'선물 배달하기','../pixel/':'옷 갈아입기',shop:'선물 고르기',pond:'물고기 밥 주기',ocean:'바닷속 구경하기'
};
if(preschool){
 const descriptions={
  academy:['그림·소리','그림을 보고, 소리를 듣고 골라 봐.'],
  post:['편지·선물','편지를 나누고 선물을 전해 볼까?'],
  library:['말소리·글자','소리를 듣고 글자를 찾아볼까?'],
  garden:['꽃·딸기','꽃을 찾거나 딸기를 나눠 보자.'],
  closet:['옷·선물','어떤 옷을 입어 볼까?'],
  harbor:['물고기·바다','물고기를 만나러 가자.']
 };
 for(const [kind,words] of Object.entries(descriptions))guides[kind]=[guides[kind][0],...words];
 pages.library.unshift(['말소리 듣기','../early/?subject=kr'],['한자 그림 찾기','../early/?subject=hj']);
}
const extra=['academy','post','garden','library','closet','harbor'];
const shortcuts=[['과목별 놀이 고르기','../learning.html'],['학습 설정·현황','../learning.html?view=parents'],['아이별 학습 성과','../review/']];
const hosts={
 post:['puffin','우편배달부 포리'],academy:['otter','선생님 도담'],
 closet:['duck','재봉사 다미'],library:['dormouse','사서 모리'],
 garden:['goat','정원사 송이'],harbor:['seal','등대지기 누리']
};
function guideArt(id){
 const p=document.createElement('img');
 p.className='guide-art';p.alt='';p.draggable=false;
 p.src='../pixel/assets/shore/'+hosts[id][0]+'.webp';
 return p;
}
function choice(label,target,style='',detail=''){
 const link=target.startsWith('../');
 const node=document.createElement(link?'a':'button');
 node.className='unit '+style;
 node.textContent=label;node.dataset.visit=target;
 if(detail){const sub=document.createElement('small');sub.textContent=detail;node.append(sub)}
 if(link)node.href=address(target);
 else node.onclick=()=>{dialog.close();visit(target)};
 $('places').append(node);
 return node;
}
function quickStart(){
 let subject='ma',ongoing=false;
 const terms={ma:'수학',kr:'국어',lf:'생활',en:'영어',hj:'한자'};
 try{
  const saved=JSON.parse(localStorage.getItem('magic-village-early-v1:'+who));
  if(Object.hasOwn(terms,saved?.subject))subject=saved.subject;
  for(const id of new Set([subject,...Object.keys(terms)])){
   const run=JSON.parse(localStorage.getItem('magic-village-fit-v1:'+who+':'+id));
   if(run?.roaming&&Array.isArray(run.past)){subject=id;ongoing=true;break}
  }
 }catch{}
 const title=ongoing?terms[subject]+' 이어 풀기':preschool?'보고 듣고 풀기':terms[subject]+' 맞춤 세 문제 풀기';
 const href=preschool&&!ongoing?'../early/':'../early/#fit/'+subject;
 const card=choice(title,href,'em quick',preschool?'그림과 소리로 시작해요':'내가 푼 문제에 따라 바뀌어요');
 const portrait=guideArt('academy');card.prepend(portrait);
}
function activities(id){
 const rows=pages[id],top=first[id];
 if(!preschool){
  const order=id==='academy'?['../early/','adaptive','../learning.html','growth']:
   id==='library'?['korean','../learning.html?view=workbooks','../learning.html?game=clue-library']:[];
  const rank=([,key])=>order.includes(key)?order.indexOf(key):order.length;
  for(const [text,key,detail] of [...rows].sort((a,b)=>rank(a)-rank(b))){
   choice(text,key,'activity',key==='../early/'?'학습 순서 · 오늘의 복습':detail);
  }
  return;
 }
 const main=top.map(t=>rows.find(r=>r[1]===t));
 for(const [,target] of main)choice(littleLabels[target],target,'activity favorite');
 const rest=rows.filter(row=>!top.includes(row[1]));
 if(!rest.length)return;
 const detail=document.createElement('details'),head=document.createElement('summary');
 detail.className='other-games';head.textContent='다른 놀이 '+rest.length+'개 보기';
 detail.append(head);
 const links=document.createElement('div');
 for(const [text,target,description] of rest)links.append(choice(text,target,'activity',description));
 detail.append(links);$('places').append(detail);
}
function openMenu(id='map'){
 stopTravel();held.clear();hint.classList.add('fade');
 const all=id==='map';
 $('places').replaceChildren();
 dialog.dataset.page=id;
 $('place-title').textContent=all?people[who]+'의 마을 지도':names[id];
 $('back-map').hidden=all;
 if(all){
   quickStart();
   for(const kind of (preschool?['academy','garden','post','closet','harbor','library']:extra)){
     const b=choice(names[kind],kind,'house',guides[kind][1]);
     b.prepend(miniature(kind));
     b.onclick=()=>openMenu(kind);
   }
   choice('이야기 속 놀이 고르기','../festival/season/#book','em','이야기 6편 · 놀이 36개');
   for(const [label,to] of shortcuts)choice(label,to,to==='../learning.html'?'full':'parents');
 }else{
   const friend=document.createElement('div'),talk=document.createElement('p');
   friend.className='host';talk.textContent=guides[id][2];const host=document.createElement('b');host.textContent=hosts[id][1];talk.prepend(host);friend.append(guideArt(id),talk);
   $('places').append(friend);
   const i=houses.findIndex(h=>h[0]===id),book=loadBook(who);
   const v=firstVariant(book.journeys[book.grade],i);
   activities(id);
   choice(activityNames[0][i][v],'../festival/#'+id,'em invite',v?'1장 복습 · '+houses[i][6]:'1장 · '+houses[i][2]);
   choice('이 건물의 이야기 놀이 6개 보기','../festival/season/#house-'+id,'stories');

 }
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
 $('places').querySelector('.unit')?.focus({preventScroll:true});
}

$('hide').onclick=()=>dialog.close();
$('back-map').onclick=()=>openMenu();
$('guide').onclick=()=>openMenu();
dialog.addEventListener('click',event=>{
 const rect=dialog.getBoundingClientRect();
 if(event.target===dialog&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom))dialog.close();
});
dialog.addEventListener('close',()=>{wave=t;start()});
// Keep activity styles off the entrance path. Insert them in their original cascade order.
let stylesReady;
function prepareStyles(){
 const slot=$('room-styles');
 const fragment=slot.content.cloneNode(true);
 const links=[...fragment.querySelectorAll('link')];
 const ready=Promise.all(links.map(link=>new Promise((resolve,reject)=>{
   link.onload=resolve;
   link.onerror=()=>reject(new Error('Room stylesheet failed: '+link.href));
 })));
 slot.after(fragment);
 return ready.catch(error=>{
   for(const link of links)link.remove();
   stylesReady=null;throw error;
 });
}
async function visit(target){
 if(busy)return;
 busy=true;
 message('문을 열고 있어…',0);
 try{
  const [api]=await Promise.all([import('./rooms.js?v=67'),stylesReady??=prepareStyles()]);
  await api.openRoom(target);
  hint.classList.add('fade');
 }catch(e){
  console.warn('Could not open activity',e);
  message('다시 한번 눌러 줘.');
 }finally{
  busy=false;start();
 }
}
window.addEventListener('village-room-close',()=>{held.clear();wardrobe();start()});
function stopTravel(){
 route=[];arrival=null;
 for(const b of portals.children)b.removeAttribute('data-near');
}
function travel(dest,id){
 if(isPaused())return;
 stopTravel();held.clear();hint.classList.add('fade');
 if(id)portals.querySelector('[data-house="'+id+'"]').dataset.near='';
 if(calm.matches){
  Object.assign(player,grid.nearest(dest.x,dest.y));player.moving=false;
  paint();if(id)openMenu(id);return;
 }
 route=grid.route(player,dest);arrival=id;
 speed=max(126,route.length*3.6/(id ? .68:1.45));
 if(!route.length&&id)openMenu(id);
 start();
}
function enter(house){travel({x:house.x,y:house.y+12},house.id)}
function portal(house){
 const node=document.createElement('button');
 node.type='button';node.className='door';node.dataset.house=house.id;
 node.setAttribute('aria-haspopup','dialog');
 const tag=document.createElement('span');
 tag.textContent=names[house.id];
 node.classList.toggle('guide-right',house.x>=town.mid);
 node.setAttribute('aria-label',names[house.id]+' · '+guides[house.id][1]);
 node.append(guideArt(house.id),tag);
 node.style.width=88/town.w*100+'%';
 node.style.height=98/town.h*100+'%';
 node.style.left=house.x/town.w*100+'%';
 node.style.top=(house.y+19)/town.h*100+'%';
 node.onclick=()=>enter(house);
 return node;
}
function resetLights(){
 layer?.dispose();layer=null;
 if(!town)return;
 try{layer=paintLayer(fx,town.w,town.h)}catch{}
 fx.dataset.renderer=layer?'pixelcore':'static';
}
fx.addEventListener('webglcontextlost',event=>{event.preventDefault();layer=null;fx.dataset.renderer='static'});
fx.addEventListener('webglcontextrestored',()=>{resetLights();paint()});
function resize(){
 const {clientWidth:w,clientHeight:h}=scene;
 if(!w||!h||canvas.dataset.viewport===w+'x'+h)return;
 canvas.dataset.viewport=w+'x'+h;
 const previous=town,focus=document.activeElement?.dataset.house;
 const oldX=player.x,oldY=player.y;
 const target=arrival;
 stopTravel();
 town=makeTown(w,h);grid=trails(town);
 // Use the same resolution as the baked terrain and cloth facades.
 const multiple=town.ground.width/town.w;
 canvas.width=town.w*multiple;canvas.height=town.h*multiple;
 ctx.setTransform(multiple,0,0,multiple,0,0);ctx.imageSmoothingEnabled=false;
 const pos=previous&&town.upright===previous.upright?
  grid.nearest(town.w*oldX/previous.w,town.h*oldY/previous.h):town.spawn;
 Object.assign(player,pos,{moving:false});
 portals.replaceChildren(...town.houses.map(portal));
 if(focus)portals.querySelector('[data-house="'+focus+'"]')?.focus({preventScroll:true});
 resetLights();paint();
 if(target&&!isPaused())enter(town.houses.find(x=>x.id===target));
}
const wind=createWind({seed:57,x:2,gust:10,scale:90,speed:.35}),random=makeRng(57);
const fireflies=Array.from({length:70},()=>[random(),random(),random()*6.28,random()+.5]);
function step(dt){
 const oldX=player.x,oldY=player.y;
 const dx=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
 const dy=Number(held.has('ArrowDown'))-Number(held.has('ArrowUp'));
 if(dx||dy){
   const d=dt*95/hypot(dx,dy),n=max(1,Math.ceil(d));
   for(let i=0;i<n;i++){
     if(grid.open(player.x+dx*d/n,player.y))player.x+=dx*d/n;
     if(grid.open(player.x,player.y+dy*d/n))player.y+=dy*d/n;
   }
 }else if(route.length){
   let dist=dt*speed;
   while(dist>0&&route.length){
    const a=route[0],x=a.x-player.x,y=a.y-player.y,d=hypot(x,y);
    if(d<=dist){player.x=a.x;player.y=a.y;dist-=d;route.shift()}
    else{player.x+=dist*x/d;player.y+=dist*y/d;break}
   }
 }
 const vx=player.x-oldX,vy=player.y-oldY;
 player.moving=abs(vx)+abs(vy)>.01;
 if(player.moving)player.dir=abs(vx)>abs(vy)?vx>0?'right':'left':vy>0?'front':'back';
 if(arrival&&!route.length){
    const id=arrival;arrival=null;player.moving=false;player.dir='front';
    openMenu(id);
 }
}
function paint(){
 if(!town)return;
 const {w,h,mid,bank,objects,fountain,lamps}=town;
 const time=calm.matches?0:t;
 const x=round(player.x),y=round(player.y);
 const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(round(x),round(y),w,h)};
 function shine(x,y,n,col){
  box(x-n,y,2*n+1,1,col);box(x,y-n,1,2*n+1,col);box(x,y,1,1,'#fffddd');
 }
 ctx.drawImage(town.ground,0,0,w,h);
 for(let i=0;i<w/7;i++){
   const x=round((i*37+time*8)%w);
   if(abs(x-mid)>20)box(x,bank(x)+3+(i*7)%11,3+round(sin(i*11+time*2)*2),1,'#9afff3c4');
 }
 const target=route.at(-1);
 if(target){
   for(let i=0;i<route.length;i+=4)box(route[i].x-1,route[i].y,2,2,'#fff7a2');
   shine(target.x,target.y,3,'#ffe668');
 }
 const above=[];
 for(const obj of objects){
  const {cx,cy,width}=obj;
  if(y<obj.y&&x>=cx-15&&x<cx+width+15&&y>=cy-2)above.push(obj);
 }
 const sx=fountain.x,sy=fountain.y;
 shine(sx,sy-39,round(1.6+sin(time*3.5)),'#fff4b5');
 for(const dir of [-1,1]){
  for(let i=0;i<3;i++){
   const a=(time*1.12+i/3)%1;
   box(sx+dir*(4+11*a),sy-25+9*a-5*sin(a*PI),1,2,'#acfbff');
  }
 }

 ctx.fillStyle='#325d5872';ctx.beginPath();ctx.ellipse(x,y,14,4,0,0,PI*2);ctx.fill();
 if(gifts.light)glimmer(ctx,gifts.light,x,y,time);
 if(actor)actor(ctx,x,y,46,player.dir,player.moving,time*1000,calm.matches?Infinity:(t-wave)*1000);
 presentGifts(ctx,gifts,x,y,time,w);
 if(gifts.title){
   titleTag.style.left=(max(46,min(w-46,x))/w*100)+'%';
   titleTag.style.top=(min(h-28,y+6)/h*100)+'%';
 }
 for(const prop of above){
   // Only paint the intersection a second time. No fading of the entire building.
   ctx.save();ctx.beginPath();ctx.rect(x-24,y-51,48,55);ctx.clip();
   ctx.globalAlpha=prop.house ? .17:.26;
   ctx.drawImage(prop.image,prop.cx,prop.cy,prop.width,prop.height);ctx.restore();
 }
 ctx.globalAlpha=1;
 if(!player.moving&&!route.length){
   const yy=y-47+round(sin(time*3));
   box(x-3,yy,7,2,'#482942');box(x-2,yy+2,5,1,'#482942');box(x-1,yy+3,3,1,'#482942');
   box(x-2,yy,5,1,'#fff5ae');box(x-1,yy+1,3,1,'#ffca5b');box(x,yy+2,1,1,'#ffda64');
 }
 for(const b of portals.children){
   const house=town.houses.find(q=>q.id===b.dataset.house);
   b.classList.toggle('behind',abs(x-house.x)<39&&y>house.y-1&&y<house.y+57);
 }
 if(layer){
   const {px,light}=layer;
   const mint=lampColor==='mint';
   for(const [i,[a,b]] of lamps.slice(0,7).entries()){
    light(a,b,18,.24+.08*sin(time*3+i),mint?0x73ffe6:0xff9d3e);
    if(mint)px.rect(a-2,b-3,5,6,0x99ffda,.8);
   }
   light(sx,sy-33,30,.17,0x8efcff);
   for(const [a,b,ph,v] of fireflies){
     const power=sin(time*2*v+ph);
     if(power<0)continue;
     const qx=round(a*w+6*swing(time,.5,ph)),qy=round(b*h+4*cos(time*v+ph)+wind.at(a*w,b*h));
     px.px(qx,qy,0xffffb4,power);
     if(power>.89)px.rect(qx-1,qy,3,1,0xffffa1,.67).rect(qx,qy-1,1,3,0xffefba,.6);
   }
   layer.render();
 }
}
function tick(ms){
 frame=0;
 if(isPaused())return;
 const gap=ms-last;
 if(last&&gap<(route.length||held.size?15:40)){frame=requestAnimationFrame(tick);return}
 const dt=min(.08,gap/1000);
 last=ms;t+=dt;
 wind.update(dt);step(dt);paint();
 if(!isPaused()&&(!calm.matches||held.size||route.length||player.moving))frame=requestAnimationFrame(tick);
}
function start(){
 if(frame||isPaused())return;
 last=performance.now();frame=requestAnimationFrame(tick);
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0||!town)return;
 const rect=canvas.getBoundingClientRect();
 const x=(e.clientX-rect.left)*town.w/rect.width,y=(e.clientY-rect.top)*town.h/rect.height;
 if(abs(x-player.x)<17&&y>player.y-44&&y<player.y+4){
   player.dir='front';wave=t;start();return;
 }
 travel({x,y},null);
});
addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||isPaused())return;
 if(['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault();stopTravel();held.add(e.key);hint.classList.add('fade');start();
 }else if(e.key==='Enter'&&e.target===canvas){
   const distance=h=>hypot(h.x-player.x,h.y-player.y);
   const nearest=town.houses.slice().sort((a,b)=>distance(a)-distance(b))[0];
   if(distance(nearest)<52)enter(nearest);else openMenu();
 }
});
addEventListener('keyup',e=>held.delete(e.key));
addEventListener('blur',()=>held.clear());
document.addEventListener('visibilitychange',()=>{held.clear();start()});
addEventListener('pagehide',()=>{held.clear();cancelAnimationFrame(frame);frame=0});
function refresh(){
 if(learner()!==who){location.replace(addressFor(learner()));return}
 wardrobe();start();
}
function addressFor(person){return './?who='+person}
addEventListener('storage',e=>{
 if(!e.key||[giftKey,selectionKey(who),'sparkle-learner-v1','magic-village-post-lamp-v1:'+who].includes(e.key))refresh();
});
addEventListener('pageshow',e=>{if(e.persisted)refresh()});
calm.addEventListener('change',start);
// Start walking immediately, then swap in the decoded toy facades in one pass.
resize();new ResizeObserver(resize).observe(scene);
prepareHouses().then(count=>{
 if(!count)return;
 invalidateHouses();
 canvas.dataset.facades=String(count);
 delete canvas.dataset.viewport;
 resize();
 for(const icon of dialog.querySelectorAll('.house canvas')){
   const kind=icon.parentElement.dataset.visit;
   if(Object.hasOwn(names,kind))icon.replaceWith(miniature(kind));
 }
});
wardrobe();start();message(preschool?'동물 친구를 눌러 봐!':'마법학교에서 오늘의 문제를 풀어 볼까?',3900);
const go=params.get('go');
if(go==='map'||go==='plaza')openMenu();
else if(['post','closet','library','harbor'].includes(go))openMenu(go);
else if(go==='academy'||Object.values(pages).flat().some(([,id])=>id===go&&!id.startsWith('../')))visit(go);
