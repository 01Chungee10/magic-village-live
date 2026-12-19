import {makeRng,createWind,createPendulum,pendulumAttach,pendulumStep,
  createFlightPath,pathMove,pathCurve,pathEnd,flightAt,createPathSample,flapAt,createFlap,swing} from '../vendor/pixelcore/village.js';
import {paintLayer} from './lighting.js';
import {learner} from '../platform/learner.js';

const {sin,cos,round,min,max}=Math;
const ink=0x402541,brass=0xd8844c,gold=0xffcf79,cream=0xfff3c6;
const motes=[0xffdb75,0x97ffe6,0xffaff6,0xfff6bb];
const key=who=>'magic-village-post-lamp-v1:'+who;
function selectedLamp(who){
  try{return localStorage.getItem(key(who))==='mint'?'mint':'gold'}catch{return 'gold'}
}
function lamp(p,x,y,mint){
  const edge=mint?0x41baad:0xec7755,inner=mint?0x95ffdb:0xffc454;
  p.rect(x-2,y-9,5,4,ink).px(x,y-10,gold).rect(x-1,y-8,3,2,brass);
  p.rect(x-5,y-6,11,2,ink).rect(x-4,y-4,9,10,ink);
  p.rect(x-4,y-5,9,1,brass).rect(x-3,y-6,6,1,gold);
  p.rect(x-3,y-4,7,8,edge).rect(x-2,y-3,5,6,inner);
  p.rect(x-1,y-2,3,4,cream).rect(x,y-3,1,6,0xffffff);
  p.rect(x-4,y+4,9,1,brass).rect(x-3,y+4,5,1,gold);
  p.rect(x-2,y+6,5,1,ink).rect(x-1,y+6,3,1,brass).px(x,y+7,cream).px(x,y+8,brass);
}
function letter(p,x,y,f){
  // Two feathered wings, each with a moving primary and trailing feather.
  for(const sign of [-1,1]){
    for(let k=0;k<6;k++){
      const xx=x+sign*(5+k), yy=y-round(k*f.elev)-2;
      p.rect(xx,yy-1,1,6-(k>>1),0x643966).rect(xx,yy,1,4-(k>>1),k%2?0xffdbef:cream);
    }
  }
  p.rect(x-6,y-4,13,9,ink).rect(x-5,y-3,11,7,0xffcf7e).rect(x-5,y-3,11,5,cream);
  for(let i=0;i<5;i++)for(const sign of [-1,1])p.px(x+sign*(5-i),y-3+round(.7*i),0xb16a55);
  p.rect(x-1,y,3,3,0xbe3e53).px(x,y,gold);
}
export function drawSky(layer,w,h,kind) {
  const {px:p,light}=layer;
  const home=kind==='home', quiet=kind==='learning', post=kind==='post';
  const rng=makeRng(5319), wind=createWind({seed:291,x:2,gust:10,scale:85,speed:.38});
  const sparkles=Array.from({length:round(min(120,w*h/1150))},(_,i)=>({
    x:rng()*w,y:rng()*h,ph:rng()*6.28,rate:rng.range(.6,2.3),depth:i%3,color:rng.pick(motes)
  }));
  const lamps=[];
  const portrait=w<h;
  const edges=home?(portrait?[.083,.915]:[.223,.773]):post?[.047,.935]:[.039,.957];
  if(!quiet&&!home)for(const [i,x] of edges.entries()){
    let endY=h*(portrait ? .205 : i%2 ? .285 : .20);
    if(home&&portrait)endY=h*(i ? .13 : .17);
    if(!home&&h<170)endY=h*.36;
    const len=max(16,round(endY));
    lamps.push(pendulumAttach(createPendulum(),round(x*w),0,round(x*w)+2,len,0,0));
  }
  const path=createFlightPath(),sample=createPathSample(),flap=createFlap();
  const line=home ? .13 : .32;
  pathMove(path,-15,h*line);
  pathCurve(path,w*.21,h*(line-.14),w*.45,h*line);
  pathCurve(path,w*.67,h*(line+.11),w*.84,h*(line-.065));
  pathCurve(path,w*.95,h*(line-.09),w+15,h*(line+.02));
  pathEnd(path);
  const shafts=lamps.map(()=>({x:0,y:0}));
  let t=0,flash=0;
  function jump(x,y){
    wind.puff(x,y,54,22,-8,.7);
    lamps.forEach(l=>{if(Math.abs(l.ax-x)<w*.27)l.omega+=.26});
    flash=1;
  }
  function paint(dt,color,still){
    t+=dt;
    wind.update(dt);
    const mint=color==='mint', aura=mint?0x6bffe7:0xff9f42;
    const drift=still?0:1;
    for(const a of sparkles){
      const level=.5+.49*sin(a.rate*t+a.ph);
      const x=round(a.x+drift*swing(t,.5,a.ph)*a.depth*4);
      const y=round(a.y+drift*sin(a.rate*t*.4+a.ph)*a.depth*2);
      if(home&&(y<h*.48||y>h*.82||x>w*.55))continue;
      if(quiet&&x>w*.12&&x<w*.88)continue;
      if(a.depth===2&&level>.7){
        p.rect(x-1,y,3,1,a.color,level*.72).rect(x,y-2,1,5,a.color,level*.7);
        p.rect(x-2,y-2,5,5,a.color,level*.09);
      }
      p.px(x,y,a.color,level);
    }
    for(let i=0;i<lamps.length;i++){
      const q=lamps[i], tip=shafts[i];
      pendulumStep(q,dt,160,wind.at(q.ax,q.len)*14,1.6);
      tip.x=round(q.ax+sin(q.theta)*q.len);tip.y=round(q.ay+cos(q.theta)*q.len);
      for(let j=0;j<tip.y-7;j++){
        p.px(q.ax+(tip.x-q.ax)*j/tip.y,j,j%4===0?brass:ink,.85);
      }
      lamp(p,tip.x,tip.y,mint);
      light(tip.x,tip.y,28+flash*13,.65+.1*sin(2.4*t+i),aura);
    }
    if(post&&!still){
      const f=((t+10)%23)/16;
      if(f<=1){
        flightAt(sample,path,path.len*f);flapAt(flap,t*2.15);
        const x=round(sample.x), y=round(sample.y+flap.bob);
        letter(p,x,y,flap);
        light(x,y,17,.36,0xffb16b);
        for(let j=1;j<7;j++)p.px(x-10-j*3,y+round(sin(j+t*5)*2),cream,1-j/7);
      }
    }
    flash=max(0,flash-dt);
    layer.render();
  }
  return {paint,jump};
}
function connect(canvas){
  const kind=canvas.dataset.pc;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const slow=navigator.connection?.saveData===true;
  let layer,sky,raf=0,last=0,hidden=false,person=learner(),color=selectedLamp(person);
  let hz=kind==='learning'?12:24,lag=0;
  const visible=()=>!hidden&&!document.hidden&&canvas.clientWidth>0&&canvas.clientHeight>0&&!document.querySelector('dialog[open]');
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0}
  function update(now){
    raf=0;
    if(!sky||!visible())return;
    const elapsed=last?now-last:0,still=reduced.matches||slow;
    if(!last||elapsed>=1000/hz-1||still){
      if(elapsed>105&&++lag>=5)hz=10;
      sky.paint(still?0:min(.08,elapsed*.001),color,still);
      last=now;
    }
    if(!still)raf=requestAnimationFrame(update);
  }
  function resume(){stop();if(sky&&visible())raf=requestAnimationFrame(update)}
  function resize(){
    const cw=canvas.clientWidth,ch=canvas.clientHeight;
    if(!cw||!ch){stop();return}
    const s=max(1.8,Math.sqrt(cw*ch/162000));
    const w=round(cw/s),h=round(ch/s);
    if(layer&&w===canvas.width&&h===canvas.height){resume();return}
    stop();
    layer?.dispose();layer=null;sky=null;
    try{
      layer=paintLayer(canvas,w,h);
      if(layer){
        sky=drawSky(layer,w,h,kind);
        canvas.dataset.renderer='pixelcore';canvas.style.opacity='';
        resume();return;
      }
    }catch(error){console.warn('Pixelcore',error.message)}
    canvas.style.opacity='0';canvas.dataset.renderer='static';
  }
  function change(who=learner(),next=selectedLamp(who)){
    person=who;color=next==='mint'?'mint':'gold';canvas.dataset.tone=color;
    if(sky&&!reduced.matches)sky.jump(canvas.width*.5,canvas.height*.23);
    resume();
  }
  // A local profile switch does not fire a storage event in its own tab.
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-who],button[data-profile]');
    const target=b?.dataset.who||b?.dataset.profile;
    if(target==='tae'||target==='se')change(target);
  });
  canvas.style.imageRendering='pixelated';canvas.dataset.tone=color;
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();stop();layer=null;sky=null;canvas.dataset.renderer='static';canvas.style.opacity='0';
  });
  canvas.addEventListener('webglcontextrestored',resize);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{hidden=!entry.isIntersecting;resume()}).observe(canvas);
  const dialogs=new MutationObserver(resume);
  dialogs.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',resume);
  reduced.addEventListener('change',resume);
  addEventListener('pagehide',stop);
  addEventListener('pageshow',()=>{change();resize()});
  addEventListener('storage',event=>{if(!event.key||event.key===key(person)||event.key==='sparkle-learner-v1')change()});
  addEventListener('moon-post-lamp',e=>change(e.detail.who,e.detail.color));
  addEventListener('village-profile',e=>change(e.detail));
  addEventListener('pointerdown',e=>{
    if(!sky||reduced.matches||!visible())return;
    const rect=canvas.getBoundingClientRect();
    sky.jump((e.clientX-rect.left)*canvas.width/rect.width,(e.clientY-rect.top)*canvas.height/rect.height);
  },{passive:true});
  resize();
}
document.querySelectorAll('canvas[data-pc]').forEach(connect);
