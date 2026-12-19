// Small, hand-drawn props for the shell quay. The units are physical stitches
// in the scene's pixel grid. One atlas entry per shape and colour variation.
import {makeRng} from '../vendor/pixelcore/village.js';
const {min,max,round,floor,sqrt,abs,sin,cos,PI}=Math;

export function stitches(c){
 function box(x,y,w,h,color){
   c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
 }
 function dot(x,y,color){box(x,y,1,1,color)}
 function oval(x,y,rx,ry,color){
   for(let i=-ry;i<=ry;i++){
     const d=round(rx*sqrt(1-(i/(ry+.16))**2));
     box(x-d,y+i,d*2+1,1,color);
   }
 }
 function line(x,y,u,v,color,weight=1){
   const n=max(abs(x-u),abs(y-v),1);
   for(let t=0;t<=n;t++)box(x+(u-x)*t/n,y+(v-y)*t/n,weight,weight,color);
 }
 function star(x,y,color){
   box(x-1,y,3,1,color);box(x,y-1,1,3,color);dot(x,y,'#fffdf1');
 }
 return {box,dot,oval,line,star};
}
const dimensions={
 laurel:[42,53],peach:[48,55],cedar:[30,55],rose:[28,18],juniper:[28,18],
 lamp:[18,33],bench:[32,20],sign:[21,21],well:[58,48],parasol:[39,37],
 sail:[36,32],dinghy:[25,13],buoy:[14,17],pebbles:[19,10],gull:[16,14],glide:[13,8]
};
const fir=['#3f806b','#4f9b73','#60b981','#83cc83','#a7d982','#dbeb9f'];
const mint=['#397d70','#489c7a','#63b682','#7eca87','#9ddd90','#d1e898'];
const peach=['#bc7064','#db8771','#f39c7d','#ffb993','#ffd4a3','#ffe8ba'];
const cream='#fff5d2',light='#fffbea',gold='#ffbf55',bronze='#c57b45',salmon='#ef7560';
const wood='#865744',honey='#ce8d5d',ink='#425d56',teal='#397e7f',leaf='#509b6b',shade='#2c716750';
export function shoreArt(kind,variant){
 const [w,h]=dimensions[kind],x=w>>1,canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const {box,dot,oval,line,star}=stitches(canvas.getContext('2d'));
 const rng=makeRng(93+variant*170),r=rng.int;
 function shadow(a,b){
   oval(x,h-b-1,a,b,shade);
   oval(x-2,h-b-2,round(a*.63),b-1,'#40725852');
 }
 function leaves(a,b){
   for(const d of [-1,1]){
     line(a,b,a+3*d,b-2,leaf,2);
     line(a,b-1,a+3*d,b-3,'#abda7b');
   }
 }
 function bloom(a,b,petal){
   oval(a,b+1,2,2,'#93584465');
   box(a-1,b-2,3,5,petal);box(a-2,b-1,5,3,petal);
   box(a-1,b-2,2,1,light);dot(a-2,b-1,light);
   box(a,b,2,2,bronze);dot(a,b,gold);dot(a+1,b,cream);
 }
 // Felt balls made of overlapping lobes. Each seam follows a curved surface.
 function tuft(a,b,rx,ry,pal){
   const clouds=[];
   for(let k=0;k<12;k++){
     const t=k*PI/6;
     clouds.push([round(rx*.75*cos(t)),round(ry*.74*sin(t)),round(min(rx,ry)*.31)+r(0,1)]);
   }
   oval(a,b,rx,ry,pal[0]);
   for(const [u,v,s] of clouds)oval(a+u,b+v,s,s,pal[0]);
   oval(a,b-1,rx-1,ry-1,pal[2]);
   for(const [u,v,s] of clouds){
     const k=max(1,min(4,round(2.3-v/ry*1.4-u/rx)));
     oval(a+u,b+v-1,s-1,s-1,pal[k]);
   }
   oval(a-1,b-2,rx-3,ry-3,pal[3]);
   oval(a-round(rx*.3),b-round(ry*.38),round(rx*.53),round(ry*.47),pal[4]);
   for(let j=0;j<rx*ry/3;j++){
     const u=r(-rx+1,rx-1),v=r(-ry+1,ry-1);
     if((u/rx)**2+(v/ry)**2>.85)continue;
     const k=min(5,max(1,round(3.2-u/rx-v/ry*1.3+rng.signed())));
     box(a+u,b+v,r(1,2),1,pal[k]);
   }
   for(let i=-ry+2;i<ry-1;i+=4){
     const u=round(rx*(.10+.25*cos(i/ry*1.8)));
     box(a+u,b+i,1,2,pal[i>0?2:3]);box(a+u-1,b+i,1,2,'#fff5c37d');
   }
   for(let i=0;i<rx/2;i++){
     const u=r(-rx+3,-2),v=r(-ry+3,-1);
     if((u/rx)**2+(v/ry)**2<.84)box(a+u,b+v,2,1,pal[5]);
   }
 }
 function tree(){
   const coral=kind==='peach',spire=kind==='cedar',pal=coral?peach:spire?mint:fir;
   shadow(spire?9:15,3);
   const foot=h-5;
   box(x-3,15,7,foot-15,wood);box(x-2,27,4,foot-27,honey);
   box(x-2,28,1,foot-30,'#f7c477');
   for(const d of [-1,1]){
     line(x-1,foot-7,x+6*d,foot-2,wood,3);
     line(x,foot-6,x+6*d,foot-1,honey);
     leaves(x+7*d,foot+1);
     line(x,foot-10,x+10*d,foot-22,wood,3);
   }
   if(spire){
     for(const [u,v,a,b] of [[0,33,11,9],[0,22,9,10],[0,11,6,8]])tuft(x+u,v,a,b,pal);
   }else{
     const span=coral?12:10;
     for(const [u,v,a,b] of [[-span,26,8,9],[span,25,8,9],[0,25,12,12],[-7,15,10,9],[6,15,10,9],[0,11,9,8]]){
       tuft(x+u,v+r(-1,1),a,b,pal);
     }
     for(let n=0;n<9;n++){
       const a=x+r(-15,15),b=r(9,31);
       if(b<15&&abs(a-x)>12)continue;
       if(coral)star(a,b,cream);
       else{
         oval(a,b,1,1,bronze);box(a-1,b-1,2,2,gold);dot(a-1,b-1,cream);box(a,b-2,2,1,leaf);
       }
     }
     // Little ribbon on the trunk.
     box(x-3,foot-9,7,3,wood);box(x-3,foot-9,7,2,coral?teal:salmon);
     box(x-5,foot-10,3,3,coral?'#88cfbe':'#ff9973');
     box(x-2,foot-9,2,2,cream);
   }
 }
 function bush(){
   shadow(12,2);
   for(const [u,v] of [[-7,10],[7,9],[0,8]])tuft(x+u,v,5,5,mint);
   if(kind==='rose'){
     for(const [u,v] of [[-9,8],[-2,5],[2,11],[8,7]]){
       bloom(x+u,v+r(-1,1),rng.pick([cream,'#ff9977','#ffd18e','#ffae9f']));
     }
   }
 }
 function lamp(){
   shadow(7,1);
   box(7,12,5,18,ink);box(8,15,2,15,teal);box(8,14,1,16,'#a8d1ad');
   for(const [y,a] of [[17,3],[26,3],[29,5]]){
     box(x-a,y,2*a+1,3,ink);box(x-a+1,y,2*a-1,1,gold);box(x-a+1,y+1,a,1,bronze);
   }
   box(4,8,11,9,wood);box(5,9,9,7,gold);box(6,9,6,6,'#ffeaae');
   for(const u of [6,11])box(u,9,1,7,honey);
   box(x-1,9,2,6,light);
   for(let j=0;j<6;j++){
     box(x-j-1,2+j,3+j*2,1,ink);box(x-j,2+j,j+2,1,teal);
   }
   box(2,7,15,2,wood);box(3,7,13,1,gold);box(4,7,5,1,light);
   oval(9,2,1,2,bronze);box(8,1,2,1,gold);
   box(5,21,9,2,'#d45546');box(6,20,5,2,salmon);dot(8,21,cream);leaves(4,31);
 }
 function bench(){
   shadow(15,2);
   for(const u of [3,26]){
     box(u,2,3,16,wood);box(u,2,1,16,honey);box(u,1,3,2,bronze);dot(u,1,cream);
   }
   for(let j=0;j<4;j++){
     const y=j*3+3,a=j>1?2:4;
     box(a-1,y,w-2*a+2,4,wood);box(a,y,w-2*a,3,honey);box(a,y,w-2*a,1,cream);
     box(a+2,y+1,w-2*a-4,1,'#f3b573');
   }
   box(17,5,7,5,salmon);box(18,5,5,1,'#ffa889');box(20,5,1,5,cream);
   box(17,7,7,1,cream);box(10,7,6,3,'#7ac5b2');dot(11,7,cream);
 }
 function sign(){
   shadow(8,2);
   box(8,1,4,18,wood);box(9,2,2,16,honey);
   for(const j of [0,1]){
     const y=2+j*7;
     for(let i=0;i<19;i++){
       const a=min(3,i),b=j?i+1:19-i;
       box(b,y+3-a,1,a*2+1,wood);
       if(i&&i<18)box(b,y+4-a,1,2*a-1,j?teal:salmon);
     }
     box(8,y+3,6,1,cream);box(j?8:13,y+2,1,3,cream);dot(j?7:14,y+3,light);
   }
   leaves(6,19);leaves(14,19);
 }
 function well(){
   shadow(27,6);
   for(let j=0;j<7;j++)oval(x,38-j,25,7,[wood,'#bd8664','#f7c897',cream,honey,'#e9ac78',light][j]);
   for(let j=0;j<=21;j++){
     const a=j*PI/21,u=x+round(24*cos(a)),v=32+round(7*sin(a));
     box(u,v,1,5,'#bf8966');box(u-1,v,1,4,'#ffe5b0');dot(u-1,v,light);
   }
   oval(x,32,23,6,honey);oval(x,33,22,5,teal);oval(x,33,21,4,'#5ecbc1');
   for(let j=0;j<46;j++){
     const u=r(-19,18),v=round(3*sqrt(1-(u/20)**2));
     box(x+u,33+r(-v,v),2,1,rng.pick(['#4cb3bc','#83e4d4','#d1fff4']));
   }
   oval(x,33,8,2,light);oval(x,33,6,1,'#8ee6cf');
   box(x-5,21,11,11,wood);box(x-4,21,9,11,honey);box(x-3,21,5,11,cream);
   for(let j=0;j<5;j++)oval(x,24-j,10+j,3,[wood,gold,cream,honey,light][j]);
   oval(x,20,12,2,teal);oval(x,20,11,1,'#99f1e2');
   for(const d of [-1,1]){
     for(let j=0;j<16;j++){
       const u=x+round(d*(6+j*.62)),v=21+round(.065*j*j-.26*j);
       box(u,v,2,2,'#40acad');dot(u,v,light);
     }
     oval(x+15*d,33,4,1,cream);box(x+13*d,32,4,1,light);star(x+17*d,29,light);
   }
   // Open scallop with a pale pearl. The live water and sparkle sit above it.
   for(const d of [0,1]){
     for(let j=-3;j<=3;j++){
       const a=x+j*3,b=6+round(j*j*.67);
       line(x-1,17,a-1,b,d?'#eb8868':wood,d?3:4);
       oval(a,b,3-d,3-d,d?'#ffae86':wood);
       if(d){line(x,17,a,b-1,'#ffdfab');box(a-1,b-2,2,1,light)}
     }
   }
   oval(x,13,5,5,'#c16d5b');oval(x,12,4,4,'#ffdaca');oval(x-1,11,3,3,light);
   star(x-1,11,'#fff');box(x-7,18,15,2,bronze);box(x-5,18,11,1,gold);
   for(const d of [-1,1]){leaves(x+19*d,41);bloom(x+20*d,38,salmon)}
 }
 function parasol(){
   shadow(17,3);
   box(18,11,3,23,wood);box(18,11,1,23,cream);
   for(let i=-18;i<=18;i++){
     const a=round(4+12*(1-sqrt(1-(i/18)**2))),v=18+round(1.5*cos(i*.78));
     const stripe=floor((i+22)/9)%2;
     box(x+i,a,1,v-a+1,wood);box(x+i,a,1,v-a,stripe?'#da6654':'#e5b788');
     box(x+i,a,1,16-a,stripe?salmon:cream);
     if(a<15)box(x+i,a,1,2,stripe?'#ffac83':light);
   }
   box(18,2,3,3,bronze);box(18,2,2,2,gold);
   for(let j=0;j<4;j++)box(5,26+j*2,13,2,j%2?cream:'#7ec8bd');
   box(24,28,8,5,honey);box(23,28,10,2,gold);bloom(27,27,cream);
 }
 // A little dock keeper. The second frame closes its one visible eye,
 // leaving both feet on the same mooring post.
 function gull(){
   for(const u of [6,9]){box(u,10,1,3,bronze);box(u,13,2,1,gold)}
   box(0,6,5,1,ink);box(1,7,5,2,teal);box(1,5,4,1,light);
   oval(7,8,5,3,ink);oval(7,8,4,3,'#c2d9cc');oval(8,7,4,3,cream);
   oval(6,7,3,2,'#82b6b1');box(4,7,3,1,teal);box(5,5,3,1,light);
   box(7,6,6,2,'#b7503e');box(8,6,4,1,salmon);box(7,5,2,2,salmon);
   oval(10,3,3,3,ink);oval(10,3,3,2,cream);box(9,1,3,3,light);
   box(12,4,4,1,bronze);box(13,3,2,1,gold);dot(10,5,'#ffb392');
   if(variant)box(10,4,2,1,ink);else box(11,2,1,2,'#423334');
 }
 // Wings open on the downstroke and bend back at the tip on the upstroke.
 function glide(){
   const spread=[5,6,6,5,4][variant],tip=[0,2,3,5,7][variant];
   for(const d of [-1,1]){
     const bend=variant<3?2:3;
     line(x,4,x+3*d,bend,'#397e7f');
     line(x+3*d,bend,x+d*spread,tip,'#397e7f');
     line(x,3,x+3*d,bend-1,light);
     line(x+3*d,bend-1,x+d*(spread-1),max(0,tip-1),light);
   }
   box(x-1,3,3,2,light);dot(x,4,gold);dot(x,5,'#449698');
 }
 function sail(){
   oval(x,29,16,2,'#277b8a71');box(3,31,10,1,'#a3e4df');box(20,31,12,1,light);
   box(17,1,1,25,wood);
   for(let j=0;j<4;j++)box(18,1+j,8-j*2,1,salmon);
   for(let j=0;j<17;j++){
     const span=1+floor(j*.78);
     box(17-span,5+j,span,1,'#c67a55');box(18,5+j,span,1,'#bfdfc9');
     box(18-span,5+j,span-1,1,variant%2?cream:'#ff9277');
     box(19,5+j,span-1,1,light);
     if(j%7===3)box(18-span,5+j,span-1,1,variant%2?'#5caab4':cream);
   }
   for(let j=0;j<5;j++)box(2+j,24+j,31-j*2,1,[cream,wood,salmon,'#c75744',wood][j]);
   for(let j=5;j<29;j+=4)dot(j,26,cream);
   box(5,29,8,1,light);box(21,29,7,1,light);
 }
 function dinghy(){
   oval(x,9,12,3,shade);oval(x,7,11,4,wood);oval(x,5,11,4,cream);oval(x,5,9,3,teal);
   for(const i of [7,15]){box(i,3,3,6,ink);box(i,2,2,6,'#ffd481')}
   line(7,1,19,10,wood);box(17,9,4,2,bronze);
 }
 function buoy(){
   oval(7,14,6,1,shade);box(6,1,3,13,wood);box(7,0,2,11,honey);box(6,0,3,1,cream);
   oval(7,8,6,6,'#aa5742');oval(7,7,6,6,salmon);
   box(6,1,3,13,light);box(1,6,13,3,light);oval(7,7,3,3,'#bf5744');oval(7,8,2,2,teal);
   box(1,14,4,1,light);box(9,14,3,1,light);
 }
 function pebbles(){
   shadow(9,2);
   for(const [u,v,a,b] of [[6,4,5,4],[12,6,5,3],[3,8,3,1]]){
     oval(u,v,a,b,'#748b87');oval(u,v-1,a-1,b-1,'#b0b49a');box(u-2,v-b,3,1,cream);
   }
 }
 if(['laurel','cedar','peach'].includes(kind))tree();
 else if(['rose','juniper'].includes(kind))bush();
 else ({lamp,bench,sign,well,parasol,sail,dinghy,buoy,pebbles,gull,glide})[kind]();
 return canvas;
}
