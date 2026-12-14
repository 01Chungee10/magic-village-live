// A hand-built tile field. The same geometry drives drawing and walking.
import {grove} from '../pixel/grove.js';
import {drawHouse} from '../pixel/houses.js';
import {makeRng, hash2} from '../vendor/pixelcore/village.js';
const {min,max,sin,cos,round,abs,floor,hypot,PI}=Math;
const buffer=(w,h)=>{
 const image=document.createElement('canvas');image.width=w;image.height=h;
 image.getContext('2d').imageSmoothingEnabled=false;
 return image;
};
export const names={academy:'마법학교',post:'달빛 우체국',closet:'옷장',garden:'꽃의 정원',library:'도서관',harbor:'별빛 항구'};
const art=new Map();
function asset(kind,n=0){
 const key=kind+n;
 if(!art.has(key)){
  if(Object.hasOwn(names,kind)){
   let image=buffer(100,92);drawHouse(image.getContext('2d'),kind);art.set(key,image);
  }else art.set(key,grove(kind,n));
 }
 return art.get(key);
}
export function miniature(kind){
 const canvas=buffer(100,92);
 canvas.getContext('2d').drawImage(asset(kind),0,0);
 canvas.setAttribute('aria-hidden','true');return canvas;
}
export function layout(width,height){
 const upright=width<height*1.11, units=upright?min(width/258,height/422):min(width/438,height/285);
 const w=round(width/units),h=round(height/units);
 const left=round(w*(upright ? .248:.186)),right=w-left,mid=round(w/2);
 const first=round(h*(upright ? .236:.36)),last=round(h*(upright ? .828:.817));
 const row=round((first+last)*.5);
 const houses=(upright?[
   ['post',left,first],['academy',right,first-5],
   ['closet',left,row],['library',right,row],
   ['garden',left,last-3],['harbor',right,last]
 ]:[
   ['post',left,first],['academy',mid,round(h*.31)],['library',right,first],
   ['garden',left,last-3],['closet',mid,round(h*.838)],['harbor',right,last]
 ]).map(([id,x,y])=>({id,x,y}));
 const fountain={x:upright?mid:round((left+mid)*.5),y:upright?round(first+(row-first)*.62):round(h*.56)};
 const spawn={x:mid,y:upright?round(h*.563):round(h*.559)};
 const bank=x=>round(h-(upright?26:18)-sin(x*.044)*4-cos(x*.075)*1.6);
 return {w,h,upright,mid,left,right,first,last,row,spawn,houses,fountain,bank};
}
// All geometry is in logical pixels, the canvas is scaled once at presentation.
export function makeTown(width,height){
 const model=layout(width,height);
 const {w,h,upright:up,mid,left:L,right:R,first:F,last:B,row:M,fountain:well,bank,houses}=model;
 const ground=buffer(w,h),c=ground.getContext('2d'),rng=makeRng(165),r=rng.int;
 const objects=[],lamps=[],walls=[],island=round(w*.5);
 function dot(x,y,a,b,color){c.fillStyle=color;c.fillRect(round(x),round(y),round(a),round(b))}
 function oval(x,y,a,b,color){
  for(let j=-b;j<=b;j++){const d=round(a*Math.sqrt(max(0,1-j*j/((b+.28)*(b+.28)))));dot(x-d,y+j,2*d+1,1,color)}
 }
 const grass=['#24615d','#2c7163','#347e66','#41916b','#4e9e70','#60af76','#7db778'];
 const field=(x,y)=>sin(.045*x+.02*y)+.6*sin(.082*y-.023*x)+.56*cos(x*.143+y*.08);
 for(let y=0;y<h;y+=2){
  for(let x=0;x<w;x+=3){
   const k=round(3+field(x,y)*.66+hash2(floor(x/10),floor(y/5),6)*1.3);
   dot(x,y,3,2,grass[max(0,min(k,6))]);
  }
 }
 for(let j=0;j<w*h*.056;j++){
  const x=r(0,w),y=r(0,h),f=field(x,y);
  dot(x,y,r(2,6),1,rng.pick(['#16515c33','#e5eb8e4d','#bbe58738','#12516526']));
  if(j%4===0){
    dot(x,y-1,1,2,'#1e635c88');dot(x+1,y-2,1,2,f>.5?'#cef58a':'#9ed17c');dot(x-1,y-2,1,1,'#72b45e');
  }
 }
 // Meadow patches and flowers, laid before paths so the footways stay clear.
 for(let j=0;j<round(w*h/450);j++){
  const x=r(0,w),y=r(0,h),color=rng.pick(['#ffef9d','#f696af','#fff6cf','#d9a2ff','#a1dbfd']);
  for(let n=r(2,6);n;n--){
   const xx=x+r(-7,7),yy=y+r(-5,5);
   dot(xx,yy,1,2,'#19606a');dot(xx+1,yy+1,1,1,'#8bdd72');
   dot(xx-1,yy-1,3,1,color);dot(xx,yy-2,1,2,'#fff7c0');
  }
 }
 const lanes=[],cross=up?[F+17,M+16,B+16]:[round(h*.508),B+16];
 function lane(x1,y1,x2,y2,radius=9){lanes.push({x1,y1,x2,y2,radius})}
 lane(mid,0,mid,h,up?9:10);
 for(let y of cross)lane(L-8,y,R+8,y,up?8:10);
 lane(0,cross[0],w,cross[0],7);
 for(const x of [L,R])lane(x,F,x,B+16,9);
 if(up)lane(0,cross[1],w,cross[1],7);
 else lane(well.x,cross[0],well.x,B+16,7);
 const paving=['#d19271','#e2a57a','#e6ad7f','#efc188','#f3c98b'];
 const path=new Uint8Array(w*h);
 for(const l of lanes){
   const {x1,x2,y1,y2,radius:a}=l;
   for(let y=max(0,y1-a-3);y<=min(h-1,y2+a+3);y++){
    for(let x=max(0,x1-a-3);x<=min(w-1,x2+a+3);x++){
      const d=a-hypot(max(0,x1-x,x-x2),max(0,y1-y,y-y2))+.8*hash2(x>>2,y>>1);
      const i=x+w*y;path[i]=max(path[i],d>0?4:d>-1?3:d>-2?2:d>-3?1:0);
    }
   }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const band=path[y*w+x];
   if(!band)continue;
   const sx=x+((y>>2)%2)*4;
   const tile=hash2(sx>>3,y>>2);
   const color=band<4?['','#32695b','#9c9d62','#b57c61'][band]:y%4===0||sx%8===0?'#d59a74':paving[1+floor(4*tile)];
   dot(x,y,1,1,color);
 }
 for(let j=0;j<w*h/90;j++){
   const x=r(0,w-3),y=r(0,h-1);
   if(path[y*w+x]===4)dot(x,y,2,1,rng.pick(['#ffe7ac','#c08b66']));
 }
 for(const [rad,col] of [[34,'#30635d'],[33,'#866b69'],[31,'#f7d39a'],[29,'#b98064'],[28,'#e9b079'],[23,'#ffe5a9']]){
  oval(well.x,well.y-4,rad,round(.54*rad),col);
 }
 for(let i=0;i<26;i++){
  const a=i*PI/13;
  dot(well.x+cos(a)*26,well.y-4+sin(a)*14,2,1,'#aa725a');
 }
 // Blue stream, broken foam lines and a plank footbridge out of town.
 for(let x=0;x<w;x++){
  const y=bank(x);
  dot(x,y,1,h-y,'#155778');dot(x,y,1,10,'#217891');dot(x,y,1,7,'#38a6ad');dot(x,y,1,3,'#82ddc7');
  dot(x,y-3,1,4,'#675373');dot(x,y-5,1,3,'#443e57');dot(x,y-6,1,2,'#638351');
  if(x%5<3)dot(x,y-7,1,2,'#a8ca71');
  if(x%9>5)dot(x,y+1,1,1,'#d2fff4');
  if(rng.chance(.37))dot(x,r(y+5,h),r(2,6),1,'#8ad9cd88');
 }
 const bridge=bank(island)-10;
 for(let y=bridge;y<h;y+=4){
  dot(mid-16,y,33,4,'#58374b');dot(mid-15,y,31,3,rng.pick(['#b86c54','#ce865c','#cf955e']));
  dot(mid-15,y,29,1,'#ffcf80');
  if(y%2)dot(mid-9,y+1,7,1,'#9e5a49');
 }
 for(const x of [mid-15,mid+13]){
  dot(x,bridge-3,3,h-bridge+4,'#67404b');dot(x,bridge-4,2,h-bridge+4,'#efae65');
  for(let y=bridge;y<h+4;y+=13){
    dot(x-1,y-6,5,8,'#573543');dot(x,y-5,3,6,'#a96448');dot(x,y-6,3,2,'#ffca76');
  }
 }
 // The trees and buildings share a single depth order with the walker.
 function place(kind,x,y,k=1,solid=true){
   x=round(x);y=round(y);
   const house=Object.hasOwn(names,kind),image=asset(kind,house?0:r(0,3));
   const width=round(image.width*k),height=round(image.height*k),cx=x-floor(width/2);
   const cy=y-height+(house?8:0);
   objects.push({kind,x,y,cx,cy,image,width,height,house});
   if(kind==='lamp')lamps.push([x,cy+12]);
   if(solid)walls.push({x,y,rx:house?37:kind==='well'?19:kind==='bench'?13:kind==='lamp'?4:7,ry:house?25:kind==='well'?10:6});
 }
 function tree(x,y,k=1){place(rng.pick(['pine','cherry','wisteria','pine']),x,y,k,false)}
 function fence(x,y,end){
  if(end-x<6)return;
  dot(x,y-6,end-x,6,'#27384665');
  for(let i of [3,8]){
    dot(x,y-i,end-x,3,'#623748');dot(x,y-i,end-x,1,'#f6c67c');
  }
  for(let xx=x;xx<=end;xx+=11){
    dot(xx-2,y-11,5,12,'#582e45');dot(xx-1,y-10,3,10,'#af6655');
    dot(xx-1,y-11,3,2,'#ffdf99');dot(xx-1,y-9,1,6,'#d89d64');
  }
 }
 // Treeline and rows of garden fences. Leave gaps at intersections.
 for(let x=0;x<w+22;x+=r(12,21))tree(x,r(5,22),.88+rng()*.26);
 for(let x=0;x<w+22;x+=r(26,39))tree(x,r(25,46),.75+rng()*.27);
 for(const x of [0,w-1]){
  const dir=x? -1:1;
  for(let y=18;y<h;y+=r(24,36)){
    if(cross.some(j=>abs(y-j)<14))continue;
    tree(x+dir*r(-4,7),y,.74+rng()*.38);
  }
  for(let y=17;y<h-10;y+=r(17,26)){
    if(cross.some(j=>abs(y-j)<11))continue;
    place('bush',x+dir*r(3,14),y,1,false);
  }
 }
 for(const {id,x,y} of houses){
   for(const side of [-1,1]){
     const pad=up?34:42;
     const q=x+side*pad;
     fence(min(q,x+side*20),y+2,max(q,x+side*20));
     place('bush',q,y+4,.87,false);
     if(!up||side===(x===L?-1:1))place(side===1?'cherry':'pine',q,y-27,.84,false);
     if(side===(x>mid?1:-1))place('lamp',q+side*7,y+8,1,false);
   }
   place(id,x,y);
 }
 if(up){
   for(const y of [F-18,M-24,B-12]){
     place('bush',mid-19,y,.72,false);place('bush',mid+18,y-3,.82,false);
   }
   place('lamp',mid-17,F+14);place('lamp',mid+17,M+16);
   place('sign',mid+21,B+4);
   if(h>455){
     place('bench',L+28,B-72);place('bush',L+48,B-76,.77,false);
     place('lamp',R-23,B-64);place('bush',R-37,B-64,.7,false);
     place('bush',L+22,F+52,.71,false);place('rocks',R-19,F+48,.9,false);
   }
 }else{
   for(let x of [round((mid+L)*.5),round((mid+R)*.5)]){
    place('wisteria',x-5,F-7,1.05,false);
    place('bush',x-4,F-1);
    place('lamp',x-15,F+7);
    place('bush',x+15,F+6);
    place('pine',x+15,B-32,1,false);
    place('cherry',x+4,B-14,1,false);
    place('bush',x-6,B-5);
    place('lamp',x+13,B+5);
   }
   const east=round((mid+R)*.5);
   place('bench',east,M-3);place('bush',east-22,M);place('lamp',east+20,M-3);
 }
 for(let n=0;n<r(6,8);n++){
   const x=round(rng()*w);if(abs(x-mid)<30)continue;
   place('rocks',x,bank(x)+r(2,7),.84,false);
 }
 place('well',well.x,well.y);
 objects.sort((a,b)=>a.y-b.y);
 // Bake static scenery and edge shading once per layout, not on every animation frame.
 const s=c;
 for(const o of objects)c.drawImage(o.image,o.cx,o.cy,o.width,o.height);
 const g=s.createRadialGradient(w*.5,h*.48,h*.13,w*.5,h*.5,hypot(w,h)*.52);
 g.addColorStop(0,'#50246a00');g.addColorStop(.65,'#2c135322');g.addColorStop(1,'#150b4b93');
 s.fillStyle=g;s.fillRect(0,0,w,h);
 return {...model,ground,objects,lamps,walls,bridge};
}

// Four-neighbour flood, cached until the next orientation change. Grid cells
// cover the *feet*, so walking behind trees keeps the right depth order.
export function trails(town){
 const {w,h,bank,walls,mid}=town;
 const k=3,cols=floor(w/k),rows=floor(h/k),size=cols*rows;
 const free=new Uint8Array(size);
 const index=(x,y)=>round(x/k)+cols*round(y/k);
 const X=i=>i%cols*k,Y=i=>floor(i/cols)*k;
 const open=(x,y)=>x>=10&&x<w-10&&y>=42&&y<h-4&&(abs(x-mid)<11||y<bank(x)-7)&&
   walls.every(o=>abs(o.x-x)>o.rx||y<o.y-o.ry||y>o.y+3);
 for(let i=0;i<size;i++)free[i]=+open(X(i),Y(i));
 function nearest(x,y){
  let a=index(x,y);
  if(free[a]&&abs(X(a)-x)<=k)return a;
  let dist=Infinity,best=-1;
  for(let i=0;i<size;i++)if(free[i]){
    const score=(X(i)-x)**2+(Y(i)-y)**2;
    if(score<dist){dist=score;best=i}
  }
  return best;
 }
 const queue=new Int32Array(size),prev=new Int32Array(size);
 function route(from,dest){
  const start=nearest(from.x,from.y),end=nearest(dest.x,dest.y);
  if(start<0||end<0)return [];
  prev.fill(-1);prev[start]=start;queue[0]=start;
  let head=0,tail=1;
  const step=(n,j)=>{if(free[n]&&prev[n]===-1){prev[n]=j;queue[tail++]=n}};
  while(head<tail&&prev[end]===-1){
    const j=queue[head++];
    step(j+1,j);step(j-1,j);step(j+cols,j);step(j-cols,j);
    for(const dx of [-1,1])for(const dy of [-cols,cols]){
      if(free[j+dx]&&free[j+dy])step(j+dx+dy,j);
    }
  }
  if(prev[end]===-1)return [];
  const list=[];
  for(let i=end;i!==start;i=prev[i])list.push({x:X(i),y:Y(i)});
  return list.reverse();
 }
 return {open,route,nearest:(x,y)=>{const i=nearest(x,y);return {x:X(i),y:Y(i)}}};
}
