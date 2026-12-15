import {drawWear} from './wear-art.js';
import {drawTreats} from './treat-art.js';
// Source rectangles in the original six-pose sheets. Origins are anchored
// between the boots, not to the bounding box of long hair or wings.
export const looks = {
  tae: ['별사탕 마법사','노을빛 탐험가','복숭아꽃 요정'],
  se: ['달빛 마법사','눈고양이 탐험가','수국 요정']
};
export const people = {tae:'태희',se:'세희'};
const cache=new Map();
const anchors={
  tae:[[102,317,521,107,312,513],[105,319,518,108,316,515],[106,310,524,108,315,514]],
  se:[[112,323,512,112,318,509],[112,313,511,111,314,511],[113,314,510,113,316,508]]
};
const rows=[[0,208],[208,416],[416,627]];
const bottom={
  tae:[[205,205,205,206,205,195],[413,413,414,414,415,396],[622,622,622,621,622,594]],
  se:[[206,205,206,208,208,196],[414,413,413,415,415,397],[625,623,625,625,625,604]]
};
const edges=[0,206,412,627];
const fetchSheet=async url=>{
  const img=new Image();
  img.src=url;
  await img.decode();
  if(img.naturalWidth!==627||img.naturalHeight!==627)throw Error('sprite dimensions');
  return img;
};
export function sheets(who){
  if(!Object.hasOwn(looks,who))throw Error('unknown character');
  if(!cache.has(who))cache.set(who,Promise.all(['','-actions'].map(s=>fetchSheet(
    new URL('./assets/'+who+s+'.webp',import.meta.url).href
  ))).catch(error=>{cache.delete(who);throw error;}));
  return cache.get(who);
}
export const frame={front:0,stride:1,back:2,wave:3,right:4,left:4,jump:5};
export function stamp(c,images,who,variant,x,y,height,pose,mirror=false,outfit=null) {
  const col=pose%3, [top,end]=rows[variant];
  const scale=height/208, left=edges[col], w=edges[col+1]-left;
  const origin=anchors[who][variant][pose],foot=bottom[who][variant][pose];
  c.save();
  c.imageSmoothingEnabled=height<100;
  if(height<100)c.imageSmoothingQuality='high';
  c.translate(Math.round(x),Math.round(y));
  if(mirror)c.scale(-1,1);
  c.drawImage(images[Number(pose>=3)],left,top,w,end-top,
    Math.round((left-origin)*scale),Math.round((top-foot)*scale),
    Math.round(w*scale),Math.round((end-top)*scale));
  if(outfit){
    c.scale(scale,scale);
    drawWear(c,who,variant,pose,outfit,{image:images[Number(pose>=3)],sx:left,sy:top,w,h:end-top,origin,foot});
    drawTreats(c,who,variant,pose,outfit);
  }
  c.restore();
}

// Walking uses separate contact and passing poses. At garden scale a
// two-pixel alternating boot and a moving heel read even in vertical travel.
export function walker(images,who,variant,outfit=null){
  return function draw(c,x,y,h,dir,moving,time,celebrate=Infinity) {
    if(!moving&&celebrate<880){
      const hop=celebrate<460;
      const lift=hop?Math.round(Math.max(0,1-((celebrate-230)/230)**2)*6):0;
      stamp(c,images,who,variant,x,y-lift,h,hop?frame.jump:frame.wave,false,outfit);
      return;
    }
    const side=dir==='left'||dir==='right';
    const phase=moving?Math.floor(time/108)%4:0;
    const contact=moving&&phase%2===1;
    const pose=side&&contact?frame.stride:frame[dir]??0;
    const lift=contact?0:moving?1:0;
    stamp(c,images,who,variant,x,y-lift,h,pose,dir==='left',outfit);
    if(moving&&!side&&contact){
      const offset=phase===1?-1:1;
      const left=Math.round(x+h*.06*offset-1.5),sole=Math.round(y);
      c.fillStyle=who==='tae'?'#542635':'#382551';
      c.fillRect(left-1,sole-2,5,2);
      c.fillRect(left,sole,3,1);
      c.fillStyle=who==='tae'?'#be6541':'#745096';
      c.fillRect(left,sole-2,3,1);
    }
  };
}
