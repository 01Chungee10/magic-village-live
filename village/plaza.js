import {readGifts,giftKey,presentGifts,glimmer} from '../pixel/gifts.js';
import {makeTown,trails,names,miniature} from './landscape.js';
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
 bar.style.backgroundImage=sky?'linear-gradient(110deg,'+sky.map(c=>c+'3d').join(',')+'),linear-gradient(#35285a,#241c45)':'';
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
   actor=walker(images,who,variant);paint();
 }).catch(()=>message('캐릭터를 불러오지 못했어. 건물을 눌러 놀 수 있어.'));
 try{lampColor=localStorage.getItem('magic-village-post-lamp-v1:'+who)==='mint'?'mint':'gold'}catch{}
 fx.dataset.tone=lampColor;
}
const pages={
 academy:[['배움 나무 · 유치~초2','../early/'],['배움터에서 놀기','../learning.html'],['세 과목 모험','academy'],['수학 정원','math'],['영어 소리 탐정','../learning.html?game=growth-english-1'],['영어 숲','english'],['마법 연습장','practice'],['오늘의 세 걸음','adaptive'],['성장의 탑','growth']],
 post:[['편지 분류하기','../moon-post/?mission=sort'],['선물 배달','../moon-post/'],['마을 옛이야기','quest']],
 closet:[['옷 갈아입기','../pixel/'],['별 상점','shop'],['모은 선물','../learning.html?view=collection']],
 garden:[['나비와 산책','../pixel/?walk=1'],['나무와 꽃 키우기','garden'],['리본 재단대','../fairy-math-garden/?course=length'],['배움 생태계','ecology'],['열매 바구니','../learning.html?game=fairy-baskets']],
 library:[['단서 두 장 비교하기','../learning.html?game=clue-library'],['국어 이야기','korean'],['한자 수련관','../learning.html?view=hanja'],['문제집','../learning.html?view=workbooks'],['경시대회 성','kma'],['뱁수 25문제','bebsu'],['한자 도전','hanja']],
 harbor:[['생명 연못','pond'],['푸른 바다','ocean'],['직업 탐색관','career'],['마을 친구들','friends'],['물가의 축제 · 결말','../festival/#finale']]
};
const festival={academy:'물가의 등불',post:'번진 우표',library:'일곱 번째 답장',garden:'빛을 모으는 꽃',closet:'나만의 환영 깃발',harbor:'사진 속 단골손님'};
const extra=['academy','post','garden','library','closet','harbor'];
const shortcuts=[['배움터','../learning.html'],['보호자','../learning.html?view=parents']];
function choice(label,target,style=''){
 const link=target.startsWith('../');
 const node=document.createElement(link?'a':'button');
 node.className='unit '+style;
 node.textContent=label;node.dataset.visit=target;
 if(link)node.href=address(target);
 else node.onclick=()=>{dialog.close();visit(target)};
 $('places').append(node);
 return node;
}
function openMenu(id='map'){
 stopTravel();held.clear();hint.classList.add('fade');
 const all=id==='map';
 $('places').replaceChildren();
 $('place-title').textContent=all?'마을 지도':names[id];
 $('back-map').hidden=all;
 if(all){
   for(const kind of extra){
     const b=choice(names[kind],kind,'house');
     b.prepend(miniature(kind));
     b.onclick=()=>openMenu(kind);
   }
   choice('이야기책 · 여섯 편','../festival/season/#book','em');
   for(const [label,to] of shortcuts)choice(label,to,'parents');
 }else{
   const picture=miniature(id);picture.className='badge';$('places').append(picture);
   const mission=choice('초대장 · '+festival[id],'../festival/#'+id,'em');
   mission.classList.add('invite');
   choice('이곳의 다른 이야기','../festival/season/#house-'+id,'parents');
   pages[id].forEach(([label,target])=>choice(label,target));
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
  const [api]=await Promise.all([import('./rooms.js?v=61'),stylesReady??=prepareStyles()]);
  await api.openRoom(target);
  hint.classList.add('fade');
 }catch(e){
  console.warn('Could not open activity',e);
  message('다시 한번 눌러 줘.');
 }finally{
  busy=false;start();
 }
}
window.addEventListener('village-room-close',()=>{held.clear();equip();start()});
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
 tag.textContent=names[house.id];node.append(tag);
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
 // Keep nearby portraits readable on a two-pixel grid, while the terrain keeps crisp edges.
 const multiple=town.w*town.h<410000?2:1;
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
 ctx.drawImage(town.ground,0,0);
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

 ctx.fillStyle='#23173179';ctx.beginPath();ctx.ellipse(x,y,14,4,0,0,PI*2);ctx.fill();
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
    light(a,b,25,.61+.12*sin(time*3+i),mint?0x73ffe6:0xff9d3e);
    if(mint)px.rect(a-2,b-3,5,6,0x99ffda,.8);
   }
   light(sx,sy-33,30,.41,0x8efcff);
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
resize();new ResizeObserver(resize).observe(scene);
wardrobe();start();message('가고 싶은 건물을 눌러 봐!',3900);
const go=params.get('go');
if(go==='map'||go==='plaza')openMenu();
else if(['post','closet','library','harbor'].includes(go))openMenu(go);
else if(go==='academy'||Object.values(pages).flat().some(([,id])=>id===go&&!id.startsWith('../')))visit(go);
