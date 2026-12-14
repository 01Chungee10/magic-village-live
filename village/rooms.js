import {badgeArt} from '../pixel/gifts.js';
// The pixel town owns navigation. The original host owns every transaction,
// including first visits, questions, pond time and the per-profile ledger.
import {createVillageHost} from './village-bridge.js?v=63';
import {createVillageUI} from './village-ui.js?v=63';
import * as CloudSync from '../platform/cloud-sync.js?v=canonical-v35-20261023';
import {learner} from '../platform/learner.js';
import {drawHouse} from '../pixel/houses.js';
import {icon} from '../pixel/icons.js';

const districts=new Set(['math','korean','english','hanja','kma','practice','academy','growth']);
const services=new Set(['garden','pond','ocean','career','quest','bebsu','friends','ecology','shop','adaptive']);
const architecture={
  math:'garden',korean:'library',english:'post',hanja:'library',
  practice:'academy',kma:'academy',academy:'academy',growth:'garden',shop:'closet'
};

// Only replace pictographs in known decorative labels. The problem and
// answer strings may contain meaningful symbols or counted objects.
const pictograms=new Map();
const labels='.vh-route-title,.vh-ecology-icon,.vh-building-progress,.vh-garden-slot,.vh-shop-tab,.vh-learning-loop-title,.vh-resource-title,.vh-care-effect';
const items={
  seed:'.....dd.. ....dgddd ...dddd.. ..dggggd. .dggggggd ddddddddd .dwooodd. .dooood.. ..dood... ...dd....',
  water:'....d.... ...dbd... ...dbd... ..dbbbd.. .dbbbbad. dwwbbbaad dwbbbbaad dbbbbaaad .daaaaad. ..ddddd..',
  gem:'..ddddd.. .dwbbbad. dwbbbaaad dwbbbaaad .dbbaaad. ..dbaad.. ...dad... ....d....',
  tree:'...ddd... ..dmhhd.. .dmmhhhd. ..dmhhd.. .dmmhhhd. dmmhhhhhd .ddddddd. ...dod... ...ddd...',
  feather:'......ddd .....dwwd ....dwbbd ...dwbdd. ..dwbdd.. .dwwbd... .dwdd.... .dd...... d........',
  ink:'......ddd .....dggd ....dgodd ...doood. ..ddood.. .dvvdd... .dvdd.... ddd......',
  fish:'..dddd... .dgggod.d dwddggddo dwgggodoo .dgggoddo ..dddd..d',
  song:'...dddddd ...dvvvvd ...dddddd ...d....d ...d....d .ddd..ddd dvvd.dvvd .dd...dd.',
  book:'......... dddd.dddd dwwvdvwwd dwwvdvwwd dwwvdvwwd dwwvdvwwd dwwvdvwwd dddd.dddd ....d....'
};
function emblem(key){
  if(!Object.hasOwn(items,key))return icon(key==='blue'||key==='sun'?'flower':key)
    .replaceAll('#f896ab',key==='blue'?'#90ccff':key==='sun'?'#ffdc4d':'#f896ab')
    .replaceAll('#e54e79',key==='blue'?'#6662be':key==='sun'?'#f0882c':'#e54e79');
  const colors={d:'#472446',o:'#be6331',g:'#ffd574',w:'#fffcea',m:'#91eaab',h:'#22967e',a:'#568ace',b:'#88dbf3',v:'#934db0'};
  const lines=items[key].split(' ');
  const paths=lines.map((line,y)=>Array.from(line,(k,x)=>k==='.'?'':'<path fill="'+colors[k]+'" d="M'+x+' '+y+'h1v1h-1z"/>').join('')).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 '+lines.length+'" shape-rendering="crispEdges">'+paths+'</svg>';
}
const symbolsByKind={
  '🌰':'seed','💧':'water','🪶':'feather','🖋':'ink','🎵':'song','🌊':'fish','🐠':'fish','💎':'gem',
  '🌳':'tree','🌲':'tree','🍁':'tree','📖':'book','🪻':'blue','🌻':'sun'
};
function decorate(el,force=false){
  if(!el.textContent||(!force&&!el.matches(labels)))return;
  const symbols=/\p{Extended_Pictographic}[\uFE0F]?/gu;
  const value=el.textContent;
  let offset=0;
  const parts=[];
  for(const match of value.matchAll(symbols)){
    const symbol=match[0];
    const key=symbolsByKind[Array.from(symbol)[0]]||(/[💞💖💕🎀]/u.test(symbol)?'heart':/[🌸🌷🌱🌿🌳🍃🌼🌹]/u.test(symbol)?'flower':
      /[🦋🐰🦉🐠🐢]/u.test(symbol)?'pair':/[🌙]/u.test(symbol)?'moon':'star');
    if(!pictograms.has(key))pictograms.set(key,'data:image/svg+xml,'+encodeURIComponent(emblem(key)));
    const glyph=new Image();
    glyph.src=pictograms.get(key);glyph.alt='';glyph.className='room-emblem';
    parts.push(value.slice(offset,match.index),glyph);
    offset=match.index+symbol.length;
  }
  if(parts.length)el.replaceChildren(...parts,value.slice(offset));
}

function reef(){
  const canvas=document.createElement('canvas');
  canvas.className='room-reef';canvas.width=180;canvas.height=90;
  canvas.setAttribute('aria-hidden','true');
  const c=canvas.getContext('2d');
  function block(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
  const ocean=['#89e5e6','#59d4dc','#35b6d2','#269bc6','#2284bc','#2763a6','#2a558e','#2d467e','#1b355e'];
  for(let j=0;j<9;j++)block(0,10*j,180,10,ocean[j]);
  for(let i=0;i<75;i++){
    for(const x of [22,35,96,163])block(x-i*.6,i,5+i%2,1,'#eafffe1a');
    block(i*41%179,i*27%76,1,1,'#bffff7');
  }
  for(let x=0;x<180;x++){
    let y=78+3*Math.sin(x*.12);
    block(x,y,1,18,'#82679a');block(x,y,1,9,'#d19692');block(x,y,1,3,'#ffda9a');
    if(x%5===2)block(x,y+5,2,1,'#ffd7a7');
  }
  for(const [x,h] of [[10,31],[19,21],[30,15],[66,14],[125,19],[151,22],[167,36]]){
    for(let i=0;i<h;i++){
      const y=80-i,k=x+2*Math.sin(i*.35);
      block(k,y,3,1,'#16507b');block(k,y,1,1,'#81e8ae');
      if(i%6===3)block(k-2,y,3,2,'#42c9ab');
      if(i%6===0)block(k+2,y,3,2,'#2c9993');
    }
  }
  for(const x of [22,43,108,147,173]){
    block(x,65,3,17,'#bc4f7e');block(x,64,2,16,'#ff8c87');
    for(const [d,y] of [[-5,74],[4,70],[-4,66]]){
      block(x+Math.min(d,0),y,6,2,'#fd8e8a');block(x+d,y-5,2,6,'#fd8e8a');
      block(x+d,y-6,2,2,'#ffe49a');
    }
  }
  return canvas;
}
function banner(area,description){
  if(area==='ocean')return reef();
  const figure=document.createElement('figure');
  figure.className='room-view';
  const canvas=document.createElement('canvas');
  canvas.width=100;canvas.height=92;canvas.setAttribute('aria-hidden','true');
  drawHouse(canvas.getContext('2d'),architecture[area]||'academy');
  figure.append(canvas);
  if(description){
    const caption=document.createElement('figcaption');
    caption.textContent=description;
    figure.append(caption);
  }
  return figure;
}

// Present the owned character, collectible and wildlife art on an integer
// pixel grid. Only decorative artwork is eligible. Source pages, letters,
// counted quantities, problem diagrams and controls stay at full resolution.
function spritePass(root){
  const selector=[
    '.vh-friend-icon img','.vh-shop-icon img','.vh-growing-plant img',
    '.vh-reward-art img','.vh-water-resident img','.vh-fish-art img',
    '.pond-swimmer img','.pond-scene-art','.career-detail-artwork',
    '.career-card-artwork','.vh-round-image','.vh-spatial-guide'
  ].join(',');
  const cache=new Map();
  function stamp(img){
    if(!img.matches(selector)||img.src.startsWith('data:')||!img.naturalWidth)return;
    if(new URL(img.src).origin!==location.origin)return;
    const key=img.src+'|'+img.className;
    let source=cache.get(key);
    if(!source){
      const size=img.matches('.pond-scene-art')?184:img.matches('.career-detail-artwork')?100:44;
      const scale=Math.min(1,size/Math.max(img.naturalWidth,img.naturalHeight));
      const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const g=c.getContext('2d');
      g.imageSmoothingQuality='high';
      g.drawImage(img,0,0,c.width,c.height);
      const pixels=g.getImageData(0,0,c.width,c.height),data=pixels.data;
      for(let i=0;i<data.length;i+=4){
        data[i+3]=data[i+3]<100?0:255;
        for(let k=0;k<3;k++)data[i+k]=Math.round(data[i+k]/17)*17;
      }
      g.putImageData(pixels,0,0);
      source=c.toDataURL();
      if(cache.size>=120)cache.delete(cache.keys().next().value);
      cache.set(key,source);
    }
    img.dataset.pixelSprite='';
    img.src=source;
  }
  root.addEventListener('load',event=>{if(event.target instanceof HTMLImageElement)stamp(event.target);},true);
}

let context,session;
function setup(){
  const root=document.getElementById('village-ui');
  root.dataset.lite='true';
  root.dataset.pixelRooms='';
  root.hidden=true;
  const ui=createVillageUI({root,banner,decorate,badgeArt,sendRequest:dispatch,sendToUnity(command){
    if(command==='CLOSE_QUEST')queueMicrotask(()=>{if(panel.hidden)finish()});
  }});
  const panel=root.querySelector('#village-dialog-wrap');
  root.querySelector('#vh-exit').textContent='마을로';
  const title=root.querySelector('#vh-title');
  new MutationObserver(()=>{if(!title.childElementCount)decorate(title,true)}).observe(title,{childList:true});
  // A control may disappear while it is focused (e.g. the pond's Start
  // button). Keep Esc available even when focus has fallen back to body.
  window.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented||!session||panel.hidden)return;
    if(document.querySelector('dialog[open]'))return;
    event.preventDefault();ui.close();
  });
  const host=createVillageHost(message=>{
    ui.update(message);
    if(message.ok&&['AREA_OPEN','POND_OPEN'].includes(message.action)&&root.dataset.mode==='pond'){
      for(const el of panel.querySelectorAll('.pond-control-icon,.pond-pause-title'))decorate(el,true);
    }
    if(!message.ok){
      if(session&&panel.hidden)session.failure=new Error(message.error||'방을 열지 못했어요.');
      return;
    }
    if(!['POND_BEGIN','POND_RESUME','POND_TICK'].includes(message.action))CloudSync.scheduleSync();
  });
  spritePass(root);
  function dispatch(request){
    if(request.action==='START'&&request.gameId==='fairy-baskets'){
      const url=new URL('../learning.html',location.href);
      url.searchParams.set('game',request.gameId);
      url.searchParams.set('who',learner());
      location.assign(url.href);return;
    }
    return host.handle(JSON.stringify(request));
  }
  return {root,panel,ui,host};
}
function finish(){
  if(!session)return;
  const {origin,blocked,name}=session;session=null;
  context.root.hidden=true;
  for(const el of blocked)el.inert=false;
  delete document.documentElement.dataset.villageRoom;
  const returnTo=origin!==document.body&&origin?.isConnected?origin:document.getElementById('town-map');
  returnTo?.focus({preventScroll:true});
  window.dispatchEvent(new CustomEvent('village-room-close',{detail:{name}}));
}
let run=0;
export async function openRoom(name){
  if(!districts.has(name)&&!services.has(name))throw Error('이 장소를 찾을 수 없어요.');
  if(session)return false;
  const {root,panel,ui,host}=context??=setup();
  const current=session={name,origin:document.activeElement,blocked:[],failure:null};
  document.documentElement.dataset.villageRoom=name;
  try{
    await host.prepare();
    if(CloudSync.isPaired())await CloudSync.autoSync();
    await host.handle(JSON.stringify({action:'INIT',requestId:'room-init-'+ ++run}));
    if(current.failure)throw current.failure;
    // Prevent keyboard navigation and background clicks outside the room.
    for(let el=root;el!==document.body;el=el.parentElement){
      for(const sibling of el.parentElement.children){
        if(sibling===el||sibling.inert||sibling.matches('script,style,link,template'))continue;
        sibling.inert=true;current.blocked.push(sibling);
      }
    }
    root.hidden=false;
    await ui.visit(name);
    if(current.failure)throw current.failure;
    if(panel.hidden)throw Error('마을에서 다시 한 번 눌러 줘.');
    return true;
  }catch(error){finish();throw error}
}
export function closeRoom(){
  if(session&&context&&!context.panel.hidden)context.ui.close();
}
