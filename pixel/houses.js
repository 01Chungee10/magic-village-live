// Tiny architecture for the village. Draw once per kind at 100 × 92.
// Each facade has its threshold at (50,84), independent of its roof line.
const palettes = {
  academy:['#2c204e','#402667','#57358b','#8051b4','#af72dd','#df9df6','#ffcfef'],
  post:['#4e203f','#782848','#a43152','#cf4a57','#ef695f','#ff9777','#ffca8f'],
  closet:['#4d224d','#762a66','#9d387a','#c84e93','#ef74ab','#ffa9c8','#ffe5d5'],
  garden:['#123149','#175066','#167673','#29a68f','#5bd3a0','#a2efb7','#edffbf'],
  library:['#1c2046','#222e62','#2d4d7a','#336793','#498ca7','#73c2ce','#c9f9e5'],
  harbor:['#212352','#303676','#364da4','#5374c9','#71aaea','#97d8f9','#f3f9ff']
};
const ink='#291937', beam='#573049', oak='#925055', bark='#b16b5b';
const bronze='#c77346', gold='#ffb950', sun='#ffe590', white='#fff9d4';
const stucco=['#634260','#a5656b','#d28e7d','#efb487','#ffdcab','#ffedc7'];
const marble=['#45385b','#735679','#a97b90','#d6a7a1','#ffdbb9','#fff2d6'];
const ivy=['#152b43','#1a4652','#17635e','#329675','#84c65e','#d3e579'];
const shadow='#180e36';

// Decode once for the plaza and its six menu thumbnails. A failed download
// leaves that building fully playable using the vector-pixel facade below.
const fronts=new Map();
export async function prepareHouses(){
 await Promise.all(Object.keys(palettes).map(async kind=>{
   const image=new Image(),file=kind==='harbor'?'harbor-house':kind;
   image.src=new URL('./assets/shore/'+file+'.webp',import.meta.url).href;
   try{await image.decode();fronts.set(kind,image)}catch{}
 }));
 return fronts.size;
}
export function drawHouse(ctx,kind){
 const facade=fronts.get(kind);
 if(facade){
   ctx.save();
   ctx.fillStyle='#4b513638';ctx.beginPath();ctx.ellipse(50,83,39,5,0,0,Math.PI*2);ctx.fill();
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   ctx.drawImage(facade,8,2,84,84);ctx.restore();return;
 }
  if(!Object.hasOwn(palettes,kind))throw new RangeError('unknown district');
  const P=palettes[kind], S=kind==='academy'||kind==='harbor'?marble:stucco;
  const {sin,cos,PI,abs,sqrt,floor,round,max,min}=Math;
  let seed=1031;
  const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>16)%n;
  function rect(x,y,w,h,c){
    ctx.fillStyle=c;ctx.fillRect(round(x),round(y),round(w),round(h));
  }
  function dot(x,y,c){rect(x,y,1,1,c)}
  function stroke(x,y,a,b,c,t=1){
    const n=max(1,abs(a-x),abs(b-y));
    for(let i=0;i<=n;i++)rect(x+(a-x)*i/n,y+(b-y)*i/n,t,t,c);
  }
  function ellipse(x,y,w,h,c){
    for(let j=-h;j<=h;j++){
      const r=round(w*sqrt(1-(j/(h+.2))**2));
      rect(x-r,y+j,2*r+1,1,c);
    }
  }
  function edge(x,y,w,h,c){
    rect(x-1,y,w+2,h,ink);rect(x,y-1,w,h+2,ink);rect(x,y,w,h,c);
  }
  function shine(x,y){
    rect(x-3,y,7,1,gold);rect(x,y-4,1,9,gold);
    rect(x-1,y-1,3,3,sun);dot(x,y,white);
  }
  function flower(x,y,hue=P){
    rect(x-2,y,5,2,hue[1]);rect(x-1,y-2,3,5,hue[2]);
    rect(x-2,y-1,5,2,hue[4]);rect(x-1,y-2,3,4,hue[4]);
    rect(x-1,y-2,2,1,hue[6]);dot(x-1,y-1,white);dot(x,y,gold);
  }
  function hedge(x,y,n,hue=palettes.closet){
    ellipse(x,y,n,4,ivy[0]);
    for(let k=0;k<3;k++)for(let i=-n+2;i<n;i+=3){
      const t=y-k*2+rand(3);
      ellipse(x+i,t,3,2,ivy[k+1]);rect(x+i-1,t-2,2,1,ivy[k+2]);dot(x+i+1,t-1,ivy[k+2]);
    }
    for(let i=-n+3;i<n-1;i+=5)flower(x+i,y-3-rand(4),hue);
  }
  function vine(x,y,l,hue=palettes.closet){
    for(let i=0;i<l;i++){
      const a=x+round(1.7*sin(i*.35));
      rect(a-1,y+i,2,1,ivy[0]);
      if(i%3!==0)continue;
      const u=a+(i%2?2:-2);
      rect(u-1,y+i-1,3,3,ivy[1]);rect(u-1,y+i-1,3,2,ivy[3]);dot(u-1,y+i-1,ivy[4]);
      if(i%9===0)flower(a,y+i,hue);
    }
  }
  // Lit masonry blocks wrap round the darker return wall.
  function wall(x,y,w,h,side=6){
    edge(x,y,w,h,S[2]);rect(x,y,w-side,h,S[4]);rect(x+w-side,y,1,h,S[0]);
    for(let i=1;i<h;i+=4){
      for(let a=x+(i%8===1?1:5);a<x+w-side-4;a+=8){
        if(rand(3)===0)rect(a,y+i,4+rand(2),2,S[rand(2)+2]);
        else if(rand(2))rect(a,y+i,3,1,S[5]);
      }
    }
    rect(x,y+h-5,w,5,S[0]);
    for(let i=x;i<x+w-2;i+=6){
      const r=min(5,x+w-i);
      rect(i,y+h-4,r,3,S[1]);rect(i,y+h-4,r,1,S[3]);
    }
    rect(x,y,w,4,S[0]);rect(x+1,y+4,w-2,2,S[2]);
  }
  function timber(x,y,h){
    rect(x-2,y,4,h,beam);rect(x-1,y,2,h,oak);rect(x-1,y+1,1,h-3,bark);
    rect(x-3,y+h-4,6,4,beam);rect(x-2,y+h-4,4,1,bronze);
  }
  function arch(x,y,r,h,c){
    ellipse(x,y+r,r,r,c);rect(x-r,y+r,r*2+1,h-r,c);
  }
  function windowPane(x,y,r=4,h=15){
    arch(x,y,r+2,h+1,S[1]);arch(x,y+1,r+1,h,beam);
    arch(x,y+2,r,h-2,'#d36844');arch(x,y+3,r-1,h-4,gold);
    rect(x-r+1,y+r+3,r*2-1,h-r-5,sun);rect(x-r+1,y+r+3,1,h-r-5,white);
    rect(x,y+2,1,h-2,oak);rect(x-r,y+r+3,r*2+1,1,oak);
    rect(x-r-2,y+h,r*2+5,2,beam);rect(x-r-2,y+h,r*2+4,1,bronze);
    dot(x-1,y+r+2,white);
  }
  function door(p=P){
    arch(50,57,10,24,beam);arch(50,58,9,23,bronze);arch(50,59,8,22,gold);
    arch(50,60,7,21,ink);arch(50,61,6,19,p[2]);
    for(let x=45;x<=55;x+=3){
      rect(x,69,1,11,p[1]);rect(x+1,69,1,10,p[3]);
    }
    arch(50,62,5,7,gold);arch(50,63,4,5,sun);
    rect(50,61,1,8,beam);stroke(46,64,49,68,beam);stroke(54,64,51,68,beam);
    rect(43,69,14,1,beam);rect(49,70,2,10,p[0]);rect(50,71,1,8,p[4]);
    for(const a of [47,52]){rect(a,73,2,2,bronze);dot(a,73,sun)}
    rect(48,57,5,3,bronze);rect(49,57,3,2,sun);
    for(let i=0;i<3;i++){
      rect(40-i*2,80+i*2,21+i*4,3,beam);
      rect(41-i*2,80+i*2,19+i*4,2,S[2]);rect(41-i*2,80+i*2,18+i*4,1,S[5-i%2]);
    }
  }
  function lantern(x,y){
    rect(x,y-4,1,14,ink);edge(x-2,y,5,7,bronze);
    rect(x-1,y+1,3,5,gold);rect(x,y+1,1,4,white);
    rect(x-3,y-1,7,1,ink);rect(x-1,y-2,3,1,gold);dot(x,y+8,gold);
  }
  // Staggered glazed tiles on bell, cone or curved glass roofs.
  function roof(x,y,top,base,h,p=P,glass=false){
    let old=top;
    for(let j=0;j<h;j++){
      const k=j/(h-1);
      const r=round(top+(base-top)*(glass?sqrt(1-(k-1)**2):k*(.69+.31*k)));
      const row=floor(j/4),v=j%4;
      rect(x-r-1,y+j,r*2+3,1,ink);
      for(let a=-r;a<=r;a++){
        const u=(a+r)/(r*2+1);
        const t=(a+130+row*3)%6;
        let col=u<.1?4:u<.3?5:u<.55?4:u<.75?3:u<.9?2:1;
        if(glass){
          if(j%8===0)col--;
          if(abs(a)===round(r*.5)||a===0)col=1;
          else if(abs(a)===round(r*.5)+1||a===-1)col=5;
          else if((a+j+155)%21<3)col++;
        }else{
          if(v===3||t===0&&v>0)col--;
          if(v===2&&t>=1&&t<=3&&u<.84)col++;
          if((row*11+floor((a+row*3)/6)*7)%13===2)col++;
        }
        dot(x+a,y+j,p[max(0,min(6,col-1))]);
      }
      rect(x-r,y+j,max(1,r-old),1,p[5]);old=r;
    }
    edge(x-base-1,y+h,2*base+3,3,p[0]);
    rect(x-base-1,y+h,base*2+3,1,bronze);rect(x-base,y+h,base+4,1,sun);
    for(let i=-base+3;i<base;i+=6)rect(x+i,y+h+2,2,1,p[3]);
    rect(x-top,y-1,top*2+1,1,ink);rect(x-top,y,top*2+1,1,p[6]);
  }
  function spire(x,y,r,h,flank=false){
    wall(x-r+3,y+4,2*r-5,h-4,r>>1);
    windowPane(x-1,y+9,3,min(h-12,14));
    roof(x,y-r*2,1,r,r*2);
    if(!flank){rect(x,y-2*r-6,1,6,bronze);shine(x,y-2*r-6)}
    else{rect(x,y-2*r-6,1,6,gold);rect(x+1,y-2*r-6,7,3,'#dd5080');rect(x+1,y-2*r-6,4,1,'#ffb866')}
  }
  function crest(x,y,r=8){
    ellipse(x,y,r+1,r+1,ink);ellipse(x,y,r,r,bronze);
    ellipse(x-1,y-1,r-1,r-1,sun);ellipse(x,y,r-2,r-2,P[1]);
  }
  function shopFront(){
    wall(17,51,67,29);
    for(const x of [19,37,63,80])timber(x,53,27);
    for(const x of [28,72]){
      windowPane(x,56,6,16);
      edge(x-7,74,15,3,oak);rect(x-6,74,12,1,bronze);
    }
    door();
  }
  function porch(){
    for(let i=0;i<=23;i++){
      const r=round(.94*i);
      rect(49-r,32+i,r*2+3,1,ink);rect(50-r,32+i,2*r+1,1,S[i%4?4:3]);
    }
    for(const d of [-1,1]){
      stroke(50,30,50+23*d,54,ink,3);
      stroke(50,29,50+23*d,53,P[2],2);
      stroke(50,29,50+23*d,53,gold);
      rect(49+23*d,54,4,2,bronze);
    }
    rect(35,55,31,2,beam);rect(37,55,27,1,bronze);
  }
  function chimney(x,y){
    wall(x,y,9,23,3);edge(x-1,y,11,3,S[1]);
    rect(x,y,9,1,S[4]);rect(x+1,y+6,3,2,S[2]);
  }
  function bow(x,y){
    const pink=palettes.closet;
    for(const d of [-1,1]){
      for(let j=0;j<17;j++){
        const a=x+d*(3+round(j*.64));
        rect(a-4,y+j,9,1,ink);rect(a-3,y+j,7,1,pink[2]);
        if(j<15)rect(a-2,y+j,3,1,pink[4]);
      }
      for(let i=0;i<18;i++){
        const r=3+round(i*.44)-max(0,i-14)*2;
        const a=x+i*d,b=y-floor(i*.24);
        rect(a,b-r,1,r*2+2,ink);rect(a,b-r+1,1,r*2,pink[2]);
        rect(a,b-r+1,1,r*2-3,pink[4]);rect(a,b-r+1,1,2,pink[6]);
        if(i<11)rect(a,b-1,1,2,pink[3]);
        if(i>11&&i<15)rect(a,b-4,1,3,pink[5]);
      }
    }
    for(const d of [-1,1]){
      stroke(x+d*18,y-10,x+d*18,y+2,ink);
      stroke(x+d*17,y+2,x+d*15,y+6,ink);
      stroke(x+d*7,y-2,x+d*12,y-5,pink[3]);
    }
    crest(x,y,6);shine(x,y);
  }
  function mail(x,y){
    edge(x-8,y-5,17,11,sun);
    rect(x-8,y-5,17,6,white);
    for(const d of [-1,1]){
      stroke(x,y+1,x+d*8,y-5,bark);
      stroke(x,y,x+d*8,y+5,bronze);
    }
    rect(x-2,y-1,5,4,P[2]);rect(x-1,y-1,3,3,P[4]);dot(x-1,y,sun);
  }
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ellipse(50,78,46,10,shadow+'43');ellipse(51,78,40,7,shadow+'77');
  ellipse(50,79,36,5,shadow+'cb');
  switch(kind){
    case 'academy':
      spire(17,46,11,33,true);
      spire(81,43,12,36,true);
      spire(50,33,11,27);
      wall(22,52,55,28);
      roof(49,39,19,30,15);porch();
      for(const x of [30,69])windowPane(x,59,4,14);
      door();crest(50,46,8);shine(50,46);
      for(const x of [38,62])lantern(x,59);
      vine(21,54,16);vine(76,56,12);
      break;
    case 'post':
      chimney(66,19);shopFront();
      roof(49,29,19,37,22);
      // Eyebrow dormer and the gold-eyed owl above the mail slot.
      for(const d of [-1,1]){
        for(let i=0;i<11;i++){
          rect(50+d*11-floor(i*.4),16+i,1+floor(i*.8),1,ink);
          if(i>2)rect(50+d*11-floor(i*.3),16+i,floor(i*.6),1,oak);
        }
      }
      ellipse(50,31,15,13,ink);ellipse(50,30,14,12,'#85424a');
      ellipse(50,29,12,11,'#cd7354');
      for(const x of [44,56]){
        ellipse(x,31,7,7,ink);ellipse(x,31,6,6,sun);ellipse(x,30,5,5,white);
        ellipse(x,31,3,4,ink);rect(x-1,28,2,2,white);dot(x+1,33,gold);
        stroke(x-4,24,x+3,23,bronze);
      }
      for(let j=0;j<4;j++)rect(47+j,34+j,7-2*j,1,j<2?gold:bronze);
      dot(48,23,sun);dot(50,24,sun);dot(52,23,sun);
      mail(50,48);vine(18,53,14);vine(80,52,17);
      edge(10,65,4,16,oak);edge(5,61,14,11,P[2]);
      rect(6,61,12,3,P[4]);rect(7,62,8,1,P[5]);rect(7,65,10,2,ink);rect(8,68,7,1,gold);
      break;
    case 'closet':
      shopFront();roof(49,25,16,35,23, palettes.academy);
      bow(49,25);
      for(let i=0;i<11;i++){
        const a=11+7*i,c=i%2===0;
        rect(a,45,7,8,c?P[3]:S[4]);ellipse(a+3,53,3,3,ink);ellipse(a+3,52,3,3,c?P[4]:S[5]);
        rect(a,45,6,3,c?P[5]:white);dot(a+1,53,white);
      }
      for(const x of [19,80])lantern(x,58);
      for(const x of [28,72]){
        rect(x-2,63,5,3,P[4]);rect(x-1,66,3,2,P[2]);
        rect(x-2,68,5,1,P[4]);rect(x-3,69,7,2,P[5]);
      }
      vine(36,55,13);vine(64,55,17);
      break;
    case 'garden':
      wall(11,53,78,26);
      for(const x of [19,31,69,81]){
        windowPane(x,54,5,18);rect(x-5,56,1,17,P[1]);
      }
      roof(50,34,5,41,19,P,true);
      wall(33,44,34,35);
      roof(50,19,4,21,26,P,true);
      for(const x of [35,65]){rect(x,49,2,26,P[0]);rect(x,49,1,25,P[3])}
      door();vine(33,48,20);vine(67,49,20, palettes.post);
      crest(50,49,7);
      for(let i=0;i<6;i++)ellipse(50+round(4*cos(i*PI/3)),49+round(4*sin(i*PI/3)),2,2,white);
      ellipse(50,49,2,2,gold);
      rect(49,10,3,9,bronze);shine(50,11);
      for(const x of [23,77])hedge(x,76,10);
      break;
    case 'library':
      chimney(20,18);shopFront();
      roof(49,28,20,37,24);
      // The book has a gilt spine and individually stepped pages.
      for(const d of [-1,1]){
        for(let i=0;i<16;i++){
          const a=round(3*sin(i*.16))+(i>13?1:0),x=50+d*i;
          rect(x,20-a,1,19,ink);rect(x,21-a,1,17,bronze);
          rect(x,21-a,1,14,i>12?S[3]:white);
          if(i>2&&i<12)for(let j=0;j<3;j++)rect(x,24+3*j-a,1,1,S[2]);
        }
      }
      rect(49,21,2,16,bark);rect(48,32,3,9,'#d34470');
      ellipse(64,14,8,8,bronze);ellipse(64,13,7,7,gold);
      ellipse(66,11,6,6,P[0]);shine(67,10);
      crest(50,48,7);shine(50,48);
      for(const x of [20,79])lantern(x,57);
      break;
    case 'harbor':
      for(let i=0;i<55;i++){
        const r=round(9+i*.115),y=i+22;
        rect(20-r,y,2*r+1,1,ink);
        const c=floor(i/11)%2?palettes.post:marble;
        rect(21-r,y,2*r-1,1,c[2]);rect(22-r,y,r,1,c[4]);rect(23-r,y,3,1,c[5]);
      }
      for(const y of [31,48])windowPane(17,y,2,8);
      edge(11,14,18,10,P[1]);rect(12,15,16,8,gold);rect(16,15,6,8,white);
      for(const x of [14,19,24])rect(x,14,1,9,beam);
      for(let x=12;x<=28;x+=3)dot(x,15,white);
      edge(7,24,26,3,P[1]);rect(7,24,25,1,P[5]);
      roof(20,5,1,11,7);rect(20,1,1,5,gold);
      wall(33,52,53,28);
      roof(59,34,14,29,18);
      windowPane(71,57,6,15);door();
      vine(83,53,12);
      crest(50,46,9);
      // Ship's wheel and brass hub.
      for(let i=0;i<8;i++)stroke(50,46,50+round(7*cos(i*PI/4)),46+round(7*sin(i*PI/4)),gold);
      ellipse(50,46,2,2,sun);
      for(let i=0;i<3;i++){
        edge(19+i*8,66+i%2*3,7,12,oak);
        rect(20+i*8,67+i%2*3,4,9,bark);
        for(const y of [68,74]){rect(19+i*8,y+i%2*3,7,2,beam);rect(20+i*8,y+i%2*3,3,1,bronze);}
      }
      break;
  }
  hedge(13,80,7,kind==='garden'?palettes.post:palettes.closet);
  hedge(85,78,9,kind==='post'?palettes.academy:palettes.closet);
  if(kind!=='harbor')hedge(28,78,7,kind==='closet'?palettes.academy:palettes.post);
  hedge(72,80,7,palettes.academy);
  for(const x of [36,64]){
    dot(x,81,sun);
    rect(x-1,80,2,1,gold);
  }
  // Faint reflected torchlight at the door and brass edging along the step.
  ellipse(50,83,11,2,'#ffad4833');
  rect(47,84,6,1,white);dot(46,84,gold);dot(53,84,gold);
  ctx.restore();
}
