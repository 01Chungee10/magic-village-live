// A hand-built tile field. The same geometry drives drawing and walking.
import {stitches,shoreArt} from './shore-art.js?v=70';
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
// A single tile of interwoven light and dark threads at the display pixel scale.
let weave;
function cloth(){
 if(weave)return weave;
 weave=buffer(64,64);
 const c=weave.getContext('2d'),rng=makeRng(47);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   const high=((y+(x>>1))&3)<2;
   c.fillStyle=high?'#fff8c8':'#856040';
   c.globalAlpha=rng.range(.018,.102);
   c.fillRect(x,y,1,1);
 }
 return weave;
}
function asset(kind,n=0){
 const key=kind+n;
 if(!art.has(key)){
  if(Object.hasOwn(names,kind)){
   const image=buffer(300,276),ctx=image.getContext('2d');
   ctx.scale(3,3);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   drawHouse(ctx,kind);art.set(key,image);
  }else art.set(key,shoreArt(kind,n));
 }
 return art.get(key);
}
export function invalidateHouses(){
 for(const kind of Object.keys(names))art.delete(kind+0);
}
export function miniature(kind){
 const canvas=buffer(300,276);
 canvas.getContext('2d').drawImage(asset(kind),0,0);
 canvas.setAttribute('aria-hidden','true');return canvas;
}
export function layout(width,height){
 const upright=width<height*1.11, units=upright?min(width/258,height/422):min(width/438,height/310);
 const w=round(width/units),h=round(height/units);
 const left=round(w*(upright ? .248:.186)),right=w-left,mid=round(w/2);
 const first=round(h*(upright ? .25:.37)),last=round(h*(upright ? .8:.786));
 const row=round((first+last)*.5);
 const houses=(upright?[
   ['post',left,first],['academy',right,first-5],
   ['closet',left,row],['library',right,row],
   ['garden',left,last-3],['harbor',right,last]
 ]:[
   ['post',left,first],['academy',mid,round(h*.313)],['library',right,first],
   ['garden',left,last-3],['closet',mid,round(h*.807)],['harbor',right,last]
 ]).map(([id,x,y])=>({id,x,y}));
 const fountain={x:upright?mid:round((left+mid)*.5),y:upright?round(first+(row-first)*.62):round(h*.56)};
 const spawn={x:mid,y:upright?round(h*.563):round(h*.551)};
 const bank=x=>round(h-(upright?round(h*.095):round(h*.088))-sin(x*.044)*3-cos(x*.075)*1.6);
 return {w,h,upright,mid,left,right,first,last,row,spawn,houses,fountain,bank};
}
// All geometry is in logical pixels. The canvas scales once at presentation.
export function makeTown(width,height){
 const model=layout(width,height);
 const {w,h,upright:up,mid,left:L,right:R,first:F,last:B,row:M,fountain:well,bank,houses}=model;
 const field=buffer(w,h),c=field.getContext('2d'),rng=makeRng(165),r=rng.int;
 const objects=[],lamps=[],walls=[],fleet=[];
 const {box,dot,oval,line,star}=stitches(c);
 const light='#fff9d9',coral='#eb7965',sand='#ffe7af',green='#519976',rope='#9f7057';
 const cross=up?[F+16,M+15,B+15]:[round(h*.52),B+15];
 function place(kind,x,y,k=1,solid=true){
   x=round(x);y=round(y);
   const house=Object.hasOwn(names,kind),image=asset(kind,house?0:r(0,3));
   const width=round((house?100:image.width)*k),height=round((house?92:image.height)*k),cx=x-floor(width/2);
   const cy=y-height+(house?8:0);
   // The floating layer does not block any land path. Its sprites are
   // composited separately, so a moving hull never leaves a painted copy.
   if(kind==='sail'||kind==='dinghy'||kind==='buoy'){
     fleet.push({kind,x,y,image,width,height,near:y>h/2,phase:x*.086+y*.12});
     return;
   }
   objects.push({kind,x,y,cx,cy,image,width,height,house});
   if(kind==='lamp')lamps.push([x,cy+12]);
   if(solid)walls.push({x,y,rx:house?37:kind==='well'?19:kind==='bench'?13:kind==='lamp'?4:7,ry:house?25:kind==='well'?10:6});
 }
 function pennants(x,y,u,v){
   const steps=u-x,curve=a=>round(y+(v-y)*a+sin(a*PI)*min(12,steps/8));
   const b=3,space=10;
   for(let i=0;i<=steps;i++){
     const a=curve(i/steps);dot(x+i,a,rope);dot(x+i,a-1,'#fff6ccca');
   }
   for(let j=0;j<floor(steps/space);j++){
     const a=round(x+(steps%space)/2+space*(j+.5)),z=curve((a-x)/steps);
     const col=[coral,light,'#4ea9a0','#ffbf62',light][j%5];
     for(let k=0;k<2*b;k++){
       const d=b-floor(k/2);
       box(a-d,z+k+1,2*d,1,'#99635252');box(a-d,z+k,2*d,1,col);dot(a-d,z+k,'#ffefb781');
     }
     if(j%2===0)box(a-1,z+1,2,2,light);
   }
 }
 function rail(x,y,end){
   if(end-x<5)return;
   box(x,y-1,end-x,3,'#367a6a44');
   for(const i of [3,7]){
     box(x,y-i,end-x,3,rope);box(x,y-i,end-x,2,'#e4b47e');box(x,y-i,end-x,1,light);
   }
   for(let u=x;u<=end;u+=8){
     box(u-2,y-9,5,10,'#b98561');box(u-2,y-10,4,10,'#f1c88d');
     box(u-2,y-10,2,9,light);box(u-1,y-11,2,2,light);dot(u,y-6,'#cb986a');
   }
 }

 // A softly varied woven lawn. Larger clusters leave clear areas for paths.
 const grass=['#83c594','#91cf95','#9bd597','#a6db99','#b2df98','#bae397'];
 for(let y=0;y<h;y+=2){
   for(let x=0;x<w;x+=3){
     const k=round(2.45+sin(.04*x+.021*y)+.82*sin(.061*y-.019*x)+.5*cos(x*.121+y*.08)+hash2(x>>2,y>>2)-.5);
     box(x,y,3,2,grass[max(0,min(k,5))]);
   }
 }
 for(let i=0;i<w*h/39;i++){
   const x=r(0,w),y=r(0,h);
   box(x,y,r(1,4),1,rng.pick(['#42886634','#f0fbb04f','#fffaad52']));
   if(i%4===0){dot(x-1,y-1,green);dot(x+1,y-1,'#f1f7a4');dot(x,y,'#60b57e')}
 }
 for(let i=0;i<w*h/660;i++){
   const x=r(0,w),y=r(0,h),col=rng.pick(['#ffad7f',light,light,'#fff699','#ffb09d']);
   for(let j=r(2,5);j>0;j--){
     const a=x+r(-6,6),b=y+r(-4,4);
     box(a-1,b+1,3,1,green);dot(a-2,b,green);dot(a+1,b,'#f6ee93');
     star(a,b-1,col);dot(a,b-1,'#ffcd68');
   }
 }

 // Rounded sand-coloured blocks inside a double seam of binding and stitches.
 const path=new Uint8Array(w*h);
 function lane(x1,y1,x2,y2,radius=9){
   for(let y=max(0,y1-radius-3);y<=min(h-1,y2+radius+3);y++){
     for(let x=max(0,x1-radius-3);x<=min(w-1,x2+radius+3);x++){
       const dist=radius-hypot(max(0,x1-x,x-x2),max(0,y1-y,y-y2));
       const i=x+w*y;
       path[i]=max(path[i],min(7,round(dist)+4));
     }
   }
 }
 lane(mid,37,mid,h,up?10:11);
 for(const y of cross)lane(L-6,y,R+6,y,up?9:10);
 lane(0,cross[0],w,cross[0],7);
 for(const x of [L,R])lane(x,F,x,B+15,9);
 if(up)lane(0,cross[1],w,cross[1],7);
 else lane(well.x,cross[0],well.x,B+15,7);
 const paving=['#f8d29a','#f8d5a2','#ffdea8','#fee4b2','#ffd9a1'];
 const seam=['','#73b78b','#7eac74','#c49464','#f4ba7e','#e6af73','#f6ce93'];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const band=path[y*w+x];
   if(!band)continue;
   if(band<7){
     dot(x,y,band===5&&(x+y)%5<3?light:seam[band]);
   }else{
     const sx=x+(floor(y/6)%2)*5;
     const tile=hash2(floor(sx/10),floor(y/6));
     const edge=y%6===0||sx%10===0||((y%6===1||y%6===5)&&(sx%10===1||sx%10===9));
     dot(x,y,edge?'#eac18b':y%6===1?'#ffebbc':paving[floor(5*tile)]);
   }
 }
 for(let j=0;j<w*h/85;j++){
   const x=r(0,w-3),y=r(0,h-1);
   if(path[y*w+x]===7)box(x,y,2,1,rng.pick(['#fff4cc','#edc78f']));
 }
 for(const [rad,col] of [[33,'#639f77'],[32,'#c78c63'],[31,light],[30,'#e7ab73'],[28,'#ffdda3'],[23,'#ffedbb']]){
   oval(well.x,well.y-4,rad,round(.53*rad),col);
 }
 for(let i=0;i<32;i++){
   const a=i*PI/16;
   box(well.x+cos(a)*29,well.y-4+sin(a)*15,2,1,light);
 }

 // Far headland, little sails and a short promenade on the northern shore.
 const horizon=max(10,min(18,round((F-58)*.25)));
 box(0,0,w,horizon,'#9cdde5');
 for(let x=0;x<w+14;x+=r(34,73)){
   const y=r(4,horizon-2);
   for(const [a,b,d] of [[-7,0,3],[1,-2,5],[8,0,3],[13,1,2]]){
     oval(x+a,y+b,d+2,d,'#fff5d3');
   }
   box(x-14,y+3,26,1,'#b3e3e4');
 }
 for(let x=0;x<w;x++){
   const d=round(3+2.4*sin(.06*x)+2.5*cos(.14*x));
   if(d>0)box(x,horizon-d,1,d,'#7dc2b3');
   if(d>2)box(x,horizon-floor(d*.6),1,floor(d*.6),'#64af9f');
   const y=round(34+1.4*cos(x*.09));
   box(x,horizon,1,y-horizon,'#5ebfca');box(x,horizon,1,2,'#91dcdf');
   box(x,y-6,1,7,'#75d4cb');dot(x,y,light);dot(x,y+1,sand);
   box(x,y+2,1,3,'#7ac391');
 }
 for(let j=0;j<w/2;j++)box(r(0,w),r(horizon+1,31),r(2,6),1,'#d1ffff84');
 for(const p of up?[.12,.53,.9]:[.07,.31,.69,.92])place('sail',w*p,r(25,30),rng.pick([.37,.43,.49]),false);
 for(let j=0;j<w/100;j++){
   const x=r(6,w-6),y=r(4,horizon-1);
   line(x-3,y-2,x,y,light);line(x,y,x+3,y-2,light);
 }
 rail(0,43,w-1);

 // Southern beach, alternating arcs of white foam and turquoise swells.
 const water=['#82e3d0','#64d4c8','#51c6c3','#42b6bf','#3aa9b9','#399eaf'];
 for(let x=0;x<w;x++){
   const a=bank(x);
   for(let y=a;y<h;y++){
     const n=y-a+sin(.16*x+.7*y)*1.5+cos(.33*x-.26*y)*2;
     dot(x,y,water[min(5,max(0,floor(n/6)))]);
   }
   box(x,a-7,1,1,'#75b881');box(x,a-6,1,2,'#e9b47a');box(x,a-4,1,5,sand);
   box(x,a-1,1,3,'#fff1bd');box(x,a+1,1,2,'#c2f2dd');
   if(x%14<9)dot(x,a+2,light);
   if(x%6<3)dot(x,a-5,light);
   if(x%31===4)star(x,a-2,coral);
 }
 for(let i=0;i<w*.63;i++){
   const x=r(0,w),y=r(bank(x)+4,h);
   box(x,y,r(1,6),1,rng.pick(['#81ebd799','#d8f8e598','#21929f5c']));
   if(i%14===0)star(x,y,'#e6fff5');
 }
 const bridge=bank(mid)-10;
 for(let y=bridge;y<h;y+=5){
   box(mid-16,y,33,5,rope);box(mid-15,y,31,4,rng.pick(['#dd9e68','#e6af77','#edbd7d']));
   box(mid-15,y,31,1,'#ffe4a3');box(mid+r(-12,3),y+2,7,1,'#c48c5e');
   for(const u of [mid-11,mid+11])dot(u,y+2,rope);
 }
 for(const u of [mid-15,mid+15]){
   box(u-1,bridge-5,3,h-bridge+5,rope);box(u-1,bridge-6,2,h-bridge+5,'#ffdea1');
   for(let y=bridge;y<h+5;y+=15){
     box(u-3,y-7,7,11,rope);box(u-2,y-7,4,10,'#de9766');
     box(u-2,y-7,2,9,'#f4ba77');oval(u,y-7,3,1,light);
     box(u-3,y-4,7,2,coral);box(u-3,y-2,7,2,light);
   }
 }
 for(const p of up?[.12,.83]:[.075,.36,.71,.91]){
   const x=p<.5?min(round(w*p),mid-76):round(w*p);
   // Keep the mast clear of the sand, including the crest of the swell.
   const y=h-r(3,7);
   place('sail',x,y,min(1,(y-bank(x)-1)/32),false);
 }
 for(const p of [.26,.76]){
   const x=round(w*p);
   place('pebbles',x,bank(x)+3,.9,false);
 }
 place('buoy',mid+24,h-6,.78,false);place('dinghy',mid-39,h-4,.94,false);

 // Trees and hedges share the same draw order as the walking character.
 const tree=(x,y,k=1)=>place(rng.pick(['laurel','cedar','peach','laurel']),x,y,k,false);
 for(let x=3;x<w;x+=r(16,25)){
   place(rng.pick(['rose','juniper']),x,r(42,49),rng.range(.75,.92),false);
 }
 for(const side of [-1,1]){
   const edge=side<0?0:w;
   for(let y=50;y<h-30;y+=r(39,58)){
     if(cross.some(j=>abs(y-j)<17))continue;
     tree(edge-side*r(-4,5),y,rng.range(.76,1.06));
   }
   for(let y=41;y<h-24;y+=r(18,29)){
     if(cross.some(j=>abs(y-j)<10))continue;
     place('rose',edge-side*r(4,12),y,.84,false);
   }
 }
 for(const {id,x,y} of houses){
   for(const side of [-1,1]){
     const pad=up?36:42;
     const u=x+side*pad;
     rail(min(u,x+side*24),y+2,max(u,x+side*24));
     place('rose',u,y+5,.85,false);
     if(!up||side===(x===L?-1:1))place(side===1?'peach':'cedar',u,y-21,.8,false);
     if(!up&&x!==mid&&side===(x>mid?1:-1))place('lamp',u+side*18,y+7,1,false);
   }
   oval(x+2,y-1,41,7,'#397e6b45');
   place(id,x,y);
 }
 if(up){
   for(const y of [F-17,M-24,B-12]){
     place('rose',mid-20,y,.74,false);place('juniper',mid+21,y-3,.85,false);
   }
   place('lamp',mid-18,F+13);place('lamp',mid+18,F+13);
   place('sign',mid+21,B+4);
   if(h>455){
     place('bench',L+26,B-80);place('rose',L+46,B-83,.76,false);
     place('parasol',R-22,B-81,.83,false);
     place('rose',L+24,F+49,.73,false);place('juniper',R-21,F+46,.83,false);
   }
 }else{
   const east=round((mid+R)*.5);
   for(const x of [well.x,east]){
     place('laurel',x,F-15,.9,false);place('rose',x-6,F-7,.99,false);
     place('lamp',x-17,F+5);place('juniper',x+13,F+4,.78,false);
     place('cedar',x+12,B-24,.89,false);place('peach',x-4,B-9,.88,false);
     place('rose',x-7,B-5);place('lamp',x+13,B+5);
   }
   place('bench',east,M-3);place('rose',east-21,M-1,.74,false);
   place('parasol',east+16,M-6,.83,false);
 }
 place('well',well.x,well.y);
 objects.sort((a,b)=>a.y-b.y);

 // Bunting is tied above the roof line so none of the door targets are masked.
 const tents=up?[0,L,mid,R,w]:[0,L,well.x,mid,round((mid+R)*.5),R,w];
 for(let i=1;i<tents.length;i++)pennants(tents[i-1],-3,tents[i],-3);
 // Composite once. Retain the original facades' textile details on Retina
 // displays while preserving individual stitches in the pixel sprites.
 const scale=w*h<240000?3:w*h<410000?2:1;
 const ground=buffer(scale*w,scale*h),out=ground.getContext('2d');
 out.scale(scale,scale);
 out.drawImage(field,0,0);
 out.imageSmoothingQuality='high';
 for(const o of objects){
   out.imageSmoothingEnabled=o.house;
   out.drawImage(o.image,o.cx,o.cy,o.width,o.height);
 }
 out.setTransform(1,0,0,1,0,0);
 out.fillStyle=out.createPattern(cloth(),'repeat');
 out.fillRect(0,0,ground.width,ground.height);
 const quay={
   fleet,perch:[asset('gull',0),asset('gull',1)],
   wings:[0,1,2,3,4].map(i=>asset('glide',i)),
   flight:up?[.32,.7]:[.21,.8],
   // The last full bollard keeps the bird and its rope below the beach.
   mooring:bridge+15*floor((h-2-bridge)/15)-7
 };
 return {...model,ground,objects,lamps,walls,bridge,quay};
}

// Time in seconds comes from the plaza. A still frame and a paused game
// are both deterministic; sprite caches and all collision data stay intact.
export function paintHarbor(c,town,t){
 const {w,mid,h,bank,quay}=town;
 const {box,dot,line}=stitches(c);
 const wake='#d6fff1',surf='#91eadc';
 for(let i=0;i<w/7;i++){
   const x=round((i*37+t*8)%w);
   if(abs(x-mid)>20)box(x,bank(x)+3+(i*7)%11,3+round(sin(i*11+t*2)*2),1,'#9afff3c4');
 }
 // Short, staggered white threads travel away from each post.
 for(const d of [-1,1]){
   for(let j=0;j<3;j++){
     const phase=(t*.38+j/3+(d<0 ? .31 : 0))%1;
     const dist=round(19+phase*10),y=h-4-(h-bank(mid)-12)*(j+1)/3;
     box(mid+d*dist-2,y+2*sin(phase*PI),4,1,phase<.55?wake:surf);
   }
 }
 for(const boat of quay.fleet){
   const {kind,image,width,height,near,phase}=boat;
   // A short sea carries adjacent hulls in the same direction. The smaller
   // buoy answers the faster ripples while the sails rock around the keel.
   const wave=t*(kind==='buoy'?2.5:1.58)+phase;
   const heave=(near?1:.48)*(sin(wave)+.24*sin(2*wave+.5));
   const surge=(kind==='sail'?(near?2.3:3.4):.75)*sin(t*.59+phase);
   const x=boat.x+surge,y=boat.y+heave;
   const roll=(near ? .043 : .027)*cos(wave);
   if(kind==='dinghy'){
     // Both ends of the slack line follow their attachment points.
     const a=mid-15,b=quay.mooring,u=x+width*.4,v=y-height*.48;
     const bend=(b+v)*.5+1.5+.55*cos(wave);
     line(a,b,(a+u)*.5,bend,'#9f6649');line((a+u)*.5,bend,u,v,'#9f6649');
     dot(a,b,'#fff3bf');
   }
   const crest=1.8+1.7*sin(wave);
   for(const d of [-1,1]){
     const outer=x+d*(width*.4+crest);
     box(outer-2,y-2,near?4:2,1,wake);
     if(near)box(outer+d*3-1,y-1,3,1,surf);
   }
   c.save();c.translate(x,y-2);c.rotate(roll);
   c.drawImage(image,-floor(width/2),2-height,width,height);c.restore();
 }
 const blink=t%5.2>5.02;
 c.drawImage(quay.perch[+blink],mid-23,quay.mooring-13);
 // Short glides in the free stretches between the northern masts.
 for(let i=0;i<quay.flight.length;i++){
   const phase=t*.52+i*3.1;
   const x=w*quay.flight[i]+min(10,w*.03)*sin(phase);
   const y=19+1.6*sin(phase*2.1);
   const beat=(t+i*1.8)%4.5;
   const flap=beat<1.6?round(2+2*sin(beat*PI*2.5)):2;
   c.drawImage(quay.wings[flap],round(x)-6,round(y)-4);
 }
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
