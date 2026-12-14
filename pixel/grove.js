// All props sit at the bottom centre of their tile. One seed per planted tree.
import {makeRng} from '../vendor/pixelcore/village.js';

const dimensions={
  wisteria:[65,72],cherry:[58,58],pine:[35,55],bush:[26,16],lamp:[18,34],
  bench:[30,20],well:[54,46],sign:[22,22],rocks:[24,14]
};
const leaf=['#1c2948','#22405b','#275767','#2c7775','#399683','#60b68a','#99ce86','#d5ef9d'];
const blush=['#432452','#60295f','#893768','#b84d7f','#d96192','#f6869c','#ffb5b1','#ffe8cd'];
const violet=['#2c244f','#44316f','#5d4296','#7d55b2','#a067cf','#cd8ade','#f0b6ef','#ffe8f5'];
const wood=['#271d3d','#462c47','#643956','#895066','#b76b62','#de915f','#ffbf7d','#ffe399'];
const stone=['#242449','#3a3260','#564875','#766093','#9984af','#bdabc8','#ecccad','#fff2cd'];
const wave=['#153866','#166285','#1c819b','#28a6b1','#4bc9c3','#82ead7','#b0ffee','#edffff'];

export function grove(kind,seed=1){
  if(!Object.hasOwn(dimensions,kind))throw new RangeError('Unknown village prop');
  const [w,h]=dimensions[kind],canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');
  c.imageSmoothingEnabled=false;
  const {floor,round,abs,sqrt,max,min,cos,sin,PI}=Math;
  const cx=floor(w/2),r=makeRng(seed),i=r.int;
  const color=(pal,k)=>pal[min(7,max(0,round(k)))];
  const box=(x,y,a,b,fill)=>{
    c.fillStyle=fill;
    c.fillRect(round(x),round(y),round(a),round(b));
  };
  const dot=(x,y,fill)=>box(x,y,1,1,fill);
  function oval(x,y,a,b,fill){
    for(let yy=-b;yy<=b;yy++){
      const dx=floor(a*sqrt(1-(yy/(b+.2))**2)+.2);
      box(x-dx,y+yy,2*dx+1,1,fill);
    }
  }
  function line(x,y,u,v,col,s=1){
    const d=max(abs(u-x),abs(v-y),1);
    for(let j=0;j<=d;j++)box(x+(u-x)*j/d,y+(v-y)*j/d,s,s,col);
  }
  function flare(x,y,col){
    box(x-1,y,3,1,col);box(x,y-1,1,3,col);dot(x,y,'#fff');
  }
  function shadow(a,b){
    oval(cx,h-b-1,a,b,'#1b194459');
    oval(cx,h-b-1,floor(a*.7),max(1,b-1),'#150f3d60');
  }
  function tuft(x,y){
    for(let j=-2;j<3;j++){
      const n=i(1,4);
      line(x,y,x+j,y-n,leaf[1]);
      line(x,y-1,x+j,y-n-1,leaf[i(3,6)]);
    }
  }

  // A crown grows in overlapping lobes, with light falling from the upper left.
  function cluster(x,y,a,b,pal,l){
    const buds=[];
    for(let k=0;k<14;k++){
      const t=k*PI/7,rr=max(1,round(a*r.range(.19,.36)));
      buds.push([round(a*.74*cos(t)),round(b*.78*sin(t)),rr]);
    }
    for(let k=0;k<7;k++)buds.push([i(-round(a*.5),round(a*.5)),i(-round(b*.55),round(b*.55)),i(2,max(2,round(a*.38)))]);
    buds.sort((m,n)=>n[1]-m[1]);
    oval(x,y,a,b,color(pal,l-2));
    for(const [dx,dy,s] of buds)oval(x+dx,y+dy,s+1,s,color(pal,l-2.1-dy/b));
    for(const [dx,dy,s] of buds){
      const px=x+dx,py=y+dy,k=l+r.signed()*.48-.5*dx/a-dy/b;
      oval(px,py,s,max(1,s-1),color(pal,k));
      oval(px-1,py-1,max(1,s-1),max(0,s-2),color(pal,k+.95));
      if(r.chance(.66))box(px-i(0,s),py-s,2,1,color(pal,k+2));
      if(r.chance(.45))dot(px+1,py-s+1,color(pal,k+1.8));
    }
  }
  function branch(points,thickness){
    for(let layer=0;layer<3;layer++){
      for(let j=1;j<points.length;j++){
        const [x0,y0]=points[j-1],[x1,y1]=points[j];
        const n=max(1,abs(x1-x0),abs(y1-y0));
        for(let k=0;k<=n;k++){
          const ratio=k/n,d=round(thickness*(1-(j-1+ratio)/points.length*.88));
          const radius=d-layer;
          if(radius>=0)oval(x0+(x1-x0)*ratio-layer,y0+(y1-y0)*ratio-layer,radius,radius,wood[[0,2,3][layer]]);
        }
      }
    }
  }
  function blossomTree(purple){
    const foot=h-6,mid=foot-13;
    const trunk=purple?8:6;
    const crown=purple?24:21;
    const pal=purple?violet:blush;
    shadow(purple?18:15,3);
    for(const s of [-1,1]){
      branch([[cx,mid],[cx+6*s,mid-8],[cx+16*s,crown+11],[cx+19*s,crown-2]],4);
      branch([[cx+10*s,mid-9],[cx+19*s,crown+13],[cx+24*s,crown+5]],2);
      branch([[cx,foot-8],[cx+s*6,foot-2],[cx+s*14,foot]],4);
    }
    branch([[cx,foot-1],[cx-2,mid+2],[cx+3,mid-9],[cx,crown-5]],trunk);
    for(let k=-3;k<4;k+=2){
      const x=cx+k;
      line(x,foot,x-2,mid+2,k>0?wood[1]:wood[4]);
      line(x-2,mid+2,x+3,mid-7,k>0?wood[1]:wood[3]);
    }
    line(cx-4,mid-5,cx-5,mid+6,wood[4]);
    line(cx-5,mid+6,cx-2,foot-3,wood[3]);
    line(cx+1,mid-10,cx-2,mid-4,wood[5]);
    line(cx+4,mid+1,cx+5,foot-2,wood[1]);
    line(cx-3,foot-2,cx-8,foot,wood[4]);
    oval(cx-1,mid+1,3,4,wood[4]);oval(cx,mid+1,2,3,wood[1]);dot(cx,mid+3,wood[3]);
    for(const d of [-12,-9,8,12])tuft(cx+d,foot+2);
    for(let j=0;j<13;j++)box(cx+i(-14,14),foot+i(-1,4),i(1,2),1,pal[i(4,6)]);
    const groups=purple?
      [[-19,26,9,8],[-7,27,11,8],[12,25,11,8],[21,23,7,6],[-19,16,8,6],[-11,16,11,8],[14,15,10,8],[0,12,11,8]]:
      [[-17,24,8,7],[15,25,9,6],[-3,25,10,6],[5,22,9,6],[18,18,6,5],[-16,16,8,6],[-5,15,11,7],[9,13,9,6],[-2,10,8,5]];
    if(purple){
      for(const [x,y,a,b] of groups)cluster(cx+x,y,a,b,leaf,2.25);
      for(let x=4;x<61;x+=i(2,4)){
        const y=26+i(-3,3),len=i(10,22)+round(abs(x-cx)*.19);
        for(let n=0;n<len;n++){
          const d=x+round(sin(n*.3)),rad=n<len*.58?2:n<len*.85?1:0;
          box(d-rad,y+n,2*rad+1,1,violet[i(2,3)]);
          if(r.chance(.8))box(d-rad,y+n,i(1,rad+1),1,violet[i(4,6)]);
          if(n%4===0)dot(d+rad,y+n-1,violet[6]);
        }
        dot(x,y+len+1,violet[5]);
      }
    }
    for(const [x,y,a,b] of groups){
      cluster(cx+x,y+i(-1,1),a,b,pal,2.6+(26-y)*.12-x*.024);
      for(let n=0;n<a;n++){
        const xx=cx+x+i(-a+2,a-2),yy=y+i(-4,3);
        if(!purple&&n%4===0)flare(xx,yy,blush[6]);
        else box(xx,yy,2,1,pal[i(5,7)]);
      }
    }
  }
  function evergreen(){
    shadow(12,2);
    box(cx-3,28,7,25,wood[0]);box(cx-2,32,4,20,wood[3]);box(cx-2,42,1,10,wood[4]);
    for(const d of [-6,5])tuft(cx+d,52);
    for(let j=0;j<5;j++){
      const span=15-j*2,foot=43-j*7;
      const top=foot-(j===4?13:15)+i(-1,1);
      for(let d=-span;d<=span;d++){
        const t=abs(d/span),x=cx+d;
        const y=round(top+(foot-top-3)*t**.93)+i(0,1);
        const end=round(foot+1+1.4*cos((d+j)*.85)+i(-1,1));
        if(y>end)continue;
        const k=round(3.8-d/span*1.2+j*.16+r.signed()*.55);
        box(x,y,1,end-y+2,leaf[0]);box(x,y,1,max(1,end-y),color(leaf,k-1));
        box(x,y,1,round((end-y)*.73),color(leaf,k));
        box(x,y,1,i(1,2),color(leaf,k+1.3));
        if(r.chance(.46))dot(x,y+i(1,3),color(leaf,k+1.3));
      }
    }
  }
  function lamp(){
    const iron=stone[0];
    shadow(7,1);
    box(7,2,4,29,iron);box(8,3,1,26,stone[4]);box(6,23,6,3,iron);box(7,23,4,1,wood[6]);
    box(5,28,8,4,iron);box(4,30,10,2,iron);box(6,29,5,1,wood[5]);box(5,30,4,1,wood[6]);
    box(3,8,12,8,iron);box(4,15,10,2,iron);box(6,17,6,2,iron);box(6,17,5,1,wood[5]);
    oval(9,12,8,9,'#ffb84728');
    box(4,9,10,6,'#db6747');box(5,9,8,6,'#ffac42');box(6,10,6,4,'#ffeb7a');
    box(7,10,4,4,'#fffdd6');box(5,9,1,6,wood[4]);box(12,9,1,6,wood[4]);
    for(let k=0;k<6;k++){
      box(8-k,2+k,2*k+2,1,iron);
      box(8-k,3+k,k+1,1,stone[k?4:3]);
    }
    box(2,7,14,2,iron);box(3,7,12,1,wood[5]);box(4,7,6,1,wood[7]);
    box(8,0,2,3,wood[4]);box(8,0,2,1,wood[7]);box(6,16,5,1,wood[6]);
    tuft(4,32);tuft(13,32);
  }
  function bench(){
    shadow(14,2);
    for(const x of [3,24]){
      box(x,2,3,16,wood[0]);box(x,3,1,13,wood[4]);box(x-1,13,3,5,wood[0]);
      box(x-1,14,1,3,wood[5]);box(x,1,3,2,wood[1]);dot(x,1,wood[6]);
    }
    for(let n=0;n<4;n++){
      const y=3*n+3,x=3-max(0,n-1);
      box(x-1,y-1,26,4,wood[0]);box(x,y,24,2,wood[4]);
      box(x,y,22,1,wood[n<2?5:6]);dot(x+1,y,wood[7]);dot(x+22,y,wood[7]);
      box(x+i(4,11),y,4,1,wood[4]);
    }
    for(const x of [2,25]){
      box(x-1,10,3,4,wood[0]);line(x,10,x+2,8,wood[0],2);line(x,10,x+2,8,wood[6]);
    }
    box(7,9,2,2,blush[5]);dot(8,9,blush[7]);
  }
  function sign(){
    shadow(9,1);
    box(9,1,4,19,wood[0]);box(10,2,2,17,wood[3]);box(10,1,1,18,wood[5]);
    for(let n=0;n<2;n++){
      const y=2+7*n;
      for(let x=0;x<20;x++){
        const b=min(3,x),u=n?x+1:20-x;
        box(u,y+3-b,1,b*2+1,wood[0]);
        if(x<19&&x)box(u,y+4-b,1,2*b-1,wood[4]);
        if(x>2&&x<19)dot(u,y+1,wood[6]);
      }
      const col=n?wave[6]:wood[7];
      box(7,y+3,7,1,col);box(n?7:12,y+2,2,3,col);
      dot(n?8:12,y+3,wood[4]);dot(n?16:5,y+3,wood[1]);
    }
    tuft(7,20);tuft(14,20);
  }
  function rocks(){
    shadow(10,2);
    for(const [x,y,a,b] of [[14,6,6,5],[7,8,6,4],[18,10,4,2]]){
      oval(x,y,a,b,stone[0]);oval(x,y,a-1,b-1,stone[2]);
      oval(x-1,y-1,a-2,b-1,stone[3]);oval(x-2,y-2,a-3,max(0,b-3),stone[5]);
      box(x-3,y-2,3,1,stone[6]);dot(x,y+1,stone[2]);
    }
    tuft(3,11);tuft(16,12);
  }
  function well(){
    shadow(26,6);
    // Successively smaller ellipses taper the lower basin.
    for(let j=0;j<7;j++)oval(27,36-j,24,7,stone[[0,1,2,3,4,1,5][j]]);
    for(let j=0;j<=20;j++){
      const a=j*PI/20,x=27+round(23*cos(a)),y=30+round(7*sin(a));
      box(x,y,1,5,stone[2]);box(x-1,y+1,1,4,stone[4]);dot(x-1,y,stone[6]);
    }
    oval(27,30,23,6,stone[6]);oval(27,30,21,5,stone[1]);
    oval(27,31,20,4,wave[1]);oval(27,31,19,3,wave[3]);
    for(let j=0;j<35;j++){
      const x=i(-18,16),b=round(3*sqrt(1-(x/19)**2));
      box(27+x,31+i(-b,b),i(1,3),1,wave[i(2,5)]);
    }
    oval(27,32,8,2,wave[6]);oval(27,32,7,1,wave[4]);
    box(22,22,11,10,stone[0]);box(23,23,8,9,stone[3]);box(24,24,2,8,stone[5]);box(26,23,2,9,wave[2]);box(26,25,1,8,wave[5]);
    for(let j=0;j<5;j++)oval(27,22-j,10+j,3,stone[[0,2,4,1,6][j]]);
    oval(27,18,12,2,wave[1]);oval(27,18,11,1,wave[5]);
    for(const d of [-1,1]){
      for(let j=0;j<=15;j++){
        const x=27+round(d*(6+j*.62)),y=19+round(.065*j*j-.26*j);
        box(x,y,2,2,wave[2]);dot(x,y,wave[6]);
      }
      for(let j=0;j<12;j++){
        const x=27+round(d*(2+.67*j)),y=17-round(.16*j*(11-j));
        dot(x,y,wave[6]);dot(x,y+1,wave[4]);
      }
      oval(27+15*d,31,4,1,wave[5]);box(25+15*d,30,4,1,wave[7]);
      flare(27+17*d,27,wave[6]);dot(27+11*d,10,wave[7]);
    }
    box(26,13,3,5,wave[4]);box(27,12,1,7,wave[7]);
    oval(27,8,10,8,'#ffe7a32b');
    const star=[
      '......x......','.....x+x.....','.....x+x.....','....x+*+x....','xxxx++*++xxxx',
      'x++++***++++x','.x+++***+++x.','..x+++*+++x..','...x+++++x...','...x++x++x...',
      '..x+xx.xx+x..','..xx.....xx..'
    ];
    star.forEach((row,y)=>Array.from(row).forEach((item,x)=>{
      if(item!=='.')dot(x+21,y+1,item==='x'?wood[4]:item==='+'?'#ffd151':'#fffde5');
    }));
    flare(26,7,'#fff6aa');flare(19,5,wood[7]);flare(36,8,wave[7]);
    tuft(7,40);tuft(45,41);
  }

  switch(kind){
    case 'cherry': blossomTree(false); break;
    case 'wisteria': blossomTree(true); break;
    case 'pine': evergreen(); break;
    case 'lamp': lamp(); break;
    case 'bench': bench(); break;
    case 'well': well(); break;
    case 'sign': sign(); break;
    case 'rocks': rocks(); break;
    case 'bush':
      shadow(12,2);
      oval(cx,9,12,5,leaf[0]);oval(cx,8,11,5,leaf[2]);
      for(let j=0;j<12;j++)tuft(i(3,22),i(8,14));
      for(const [x,y] of [[5,7],[18,5],[12,5],[20,10],[10,10]]){
        const palette=r.chance(.5)?violet:blush;
        oval(x,y,4,3,palette[1]);oval(x,y-1,3,2,palette[4]);
        for(let j=0;j<6;j++)box(x+i(-3,1),y+i(-3,0),2,1,palette[i(4,6)]);
        flare(x-1,y-1,palette[6]);
      }
      break;
  }
  return canvas;
}
