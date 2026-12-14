import {createFlightPath,pathMove,pathCurve,pathEnd,createPathSample,flightAt,createFlap,flapAt} from '../vendor/pixelcore/village.js';

// All scenery is painted on an integer pixel grid. Cache static tiles and sprites
// separately so only animated water, pollen and characters change between frames.
const {sin,cos,round,floor,ceil,hypot,min,max,abs,PI}=Math;
const clamp=(n,lo,hi)=>max(lo,min(n,hi));
const colors={
  mint:['#193547','#204959','#206069','#22786d','#36926a','#55ae70','#9bd66c','#dced8e'],
  pine:['#172945','#223958','#285667','#23756d','#289979','#64bb82','#8cd686','#e5f2ab'],
  cherry:['#392546','#55355d','#944874','#c55984','#e77591','#f89b9e','#ffc5ac','#ffe5ca'],
  lilac:['#2e2853','#463364','#5e437e','#885996','#a475ad','#c498c8','#eabee0','#ffdeed']
};
const petals=[
  ['#602344','#af335d','#f36989','#ffb6bd','#fff9de'],
  ['#442556','#64359e','#a484ef','#e8c2ff','#fff7ff'],
  ['#723339','#d87440','#ffa53b','#ffe56f','#fff9da']
];
function randomSource(seed){
  let s=seed;
  return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
}
function sheet(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;
  canvas.height=h;
  return canvas;
}
function pen(canvas) {
  const c=canvas.getContext('2d',{alpha:true});
  c.imageSmoothingEnabled=false;
  function box(x,y,w,h,color){
    c.fillStyle=color;
    c.fillRect(round(x),round(y),round(w),round(h));
  }
  function oval(x,y,a,b,color){
    x=round(x);y=round(y);b=round(b);
    for(let i=-b;i<=b;i++){
      const r=round(a*Math.sqrt(1-(i/(b+.22))**2));
      box(x-r,y+i,2*r+1,1,color);
    }
  }
  function line(x,y,x2,y2,color,n=1){
    const length=max(1,ceil(hypot(x2-x,y2-y)));
    for(let i=0;i<=length;i++)box(x+(x2-x)*i/length,y+(y2-y)*i/length,n,n,color);
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+'00');
    box(x-r,y-r,2*r,2*r,g);
  }
  function spark(x,y,r,col='#fffad1'){
    box(x-r,y,r*2+1,1,col);
    box(x,y-r,1,r*2+1,col);
    box(x,y,1,1,'#ffffff');
  }
  return {c,box,oval,line,glow,spark};
}
function shrub(p,x,y,w,h,palette,random) {
  const {box,oval}=p;
  const specks=[];
  oval(x,y,w,h,palette[0]);
  for(let j=0;j<16;j++) {
    const angle=j/8*PI;
    const cx=round(x+cos(angle)*w*.76), cy=round(y+sin(angle)*h*.72);
    const radius=max(2,round(w*(.23+random()*.23)));
    oval(cx,cy,radius,round(radius*.75),palette[0]);
    specks.push([cx,cy,radius]);
  }
  for(let j=0;j<w*1.2;j++){
    const angle=random()*2*PI,d=random()*.92;
    specks.push([x+round(cos(angle)*d*w),y+round(sin(angle)*d*h),max(2,round(w*(.12+random()*.18)))]);
  }
  specks.sort((a,b)=>b[1]-a[1]);
  for(const [cx,cy,r] of specks){
    const depth=(y-cy)/h-(cx-x)/w*.45;
    const tint=clamp(round(2.6+depth*1.8+random()*.9),1,5);
    const a=max(1,r-1),b=max(1,round(r*.75)-1);
    oval(cx,cy,a,b,palette[tint]);
    oval(cx-1,cy-b*.35,max(1,a*.73),max(1,b*.56),palette[tint+1]);
    for(let k=0;k<r+1;k++){
      const dx=cx+round((random()-.62)*a*1.5),dy=cy-round(random()*b);
      const shade=palette[random()>.45?tint+2:tint];
      box(dx,dy,random()>.65?2:1,1,shade);
      if(random()>.67)box(dx+1,dy-1,1,1,shade);
    }
  }
}
function tree(type,seed){
  const canvas=sheet(96,106),p=pen(canvas);
  const {box,line,oval}=p;
  const rng=randomSource(seed);
  const bark=['#32243c','#553649','#774550','#a86657','#cd8864','#ffbc77'];
  for(let i=0;i<4;i++) {
    const width=[13,11,8,5][i],dx=[0,0,0,-1][i];
    line(42+dx,79,44+dx,50,bark[i],width);
    for(const [x,y,tx,ty] of [[47,75,29,57],[48,78,67,51],[45,86,34,90],[48,88,59,90]]){
      line(x-width/3,y-width/3,tx,ty,bark[i],max(1,round(width*.49)));
    }
  }
  line(45,72,43,86,bark[4],1);box(44,80,3,2,bark[2]);
  oval(45,92,9,2,bark[0]);
  for(let i=0;i<16;i++)box(34+rng()*27,92+rng()*3,2,1,colors.mint[round(3+rng()*3)]);
  const c=colors[type];
  for(const [dx,dy,rx,ry] of [[0,53,26,15],[20,45,16,15],[-21,50,16,13],[-4,43,17,16],[-17,32,16,12],[12,28,17,13],[-4,22,15,13]]){
    shrub(p,48+dx,dy,rx,ry,c,rng);
  }
  return canvas;
}
function lamp(){
  const image=sheet(52,64);
  const {box,oval,glow,spark}=pen(image);
  const outline='#342746', rim='#95604b', gold='#fdb95b';
  box(23,24,6,30,outline);box(24,26,2,25,'#7f4e4a');box(24,32,1,14,'#c3844c');
  box(21,49,10,5,outline);box(20,52,12,4,outline);box(22,50,8,1,rim);
  box(24,10,4,7,outline);oval(26,11,2,2,gold);
  box(18,18,16,3,outline);box(21,16,10,2,outline);box(23,14,6,2,outline);
  box(20,20,12,11,outline);box(21,21,10,9,'#ef843f');box(22,21,8,7,'#ffd45f');
  box(23,22,6,5,'#fffbe3');
  box(21,17,9,1,gold);box(19,31,14,2,outline);box(21,31,10,1,gold);
  box(25,21,1,9,'#db8048');
  glow(26,25,26,'#ffac425d');
  glow(26,24,13,'#ffe96866');
  spark(25,23,2);
  return image;
}
function flower(index){
  const image=sheet(25,28),p=pen(image);
  const {line,oval,box}=p,colors=petals[index];
  const edge='#293447';
  line(11,13,11,24,edge,3);line(12,15,12,24,'#8bcb63');
  for(const d of [-1,1]){
    const x=12+d*5,y=d<0?20:18;
    oval(x,y,5,3,edge);oval(x,y,4,2,'#307e56');line(x+3*d,y-2,x-2*d,y+1,'#c4e365',1);
  }
  oval(12,10,7,7,colors[0]);
  const n=[5,6,7][index];
  for(let i=0;i<n;i++){
    const a=i*PI*2/n;
    const x=12+round(5*sin(a)),y=10-round(5*cos(a));
    oval(x,y,4,4,colors[0]);
  }
  for(let i=0;i<n;i++){
    const a=i*PI*2/n;
    const x=12+round(5*sin(a)),y=10-round(5*cos(a));
    oval(x,y,3,3,colors[1]);oval(x,y-1,3,2,colors[2]);oval(x,y-2,2,1,colors[3]);
    box(x-1,y-2,1,1,colors[4]);
  }
  oval(12,10,4,4,'#9c4339');oval(12,9,3,3,'#ffc33f');
  box(10,7,3,2,'#fff4a0');box(14,11,1,1,'#ea8541');
  return image;
}
// Prepaint whole-pixel wing silhouettes at five points of the stroke.
// The body stays anchored while the upper and lower wings fold at different rates.
function butterflyFrames(palette){
  const [edge,shade,main,tip,dot]=palette;
  return Array.from({length:5},(_,k)=>{
    const image=sheet(23,21),{box,line,oval,glow}=pen(image);
    const x=11,y=11;
    glow(x,y,10,tip+'80');
    for(const d of [-1,1]){
      const a=x+d*(2+round(k*.55));
      oval(a,y+2,1+round(k*.42),3,edge);
      oval(a,y+2,1+floor(k*.42),2,shade);
      box(a,y+2,1,2,tip);
      line(x,y-2,x+d*2,y-5,edge);
      box(x+d*2,y-5,1,1,dot);
      const far=3+k;
      for(let i=1;i<=far;i++){
        const u=i/far,xx=x+d*i,top=y-round(2+u*(7-k*.67))+(i===far?1:0);
        const base=y+1-round(1.5*u);
        box(xx,top,1,base-top+1,edge);
        if(i===far)continue;
        box(xx,top+1,1,base-top-1,shade);
        box(xx,top+1,1,base-top-2,main);
        box(xx,top+1,1,1,tip);
        if(i===far-2)box(xx,top+2,1,1,dot);
      }
    }
    oval(x,y,1,2,'#3a2247');
    box(x,y-2,1,2,'#ffe2a0');
    box(x,y+2,1,2,'#392142');
    return image;
  });
}

// A butterfly is also a tap target for its flower. On pickup its curve
// begins at its current position and ends at its own fountain perch.
function butterflyFlight(f,i,map,atFountain){
  const dir=i===1?-1:1;
  const homeX=f.x+dir*14,homeY=f.y-27;
  const perchX=map.mid+[-23,23,0][i],perchY=map.center-[30,30,42][i];
  const path=createFlightPath(33),point=createPathSample(),flap=createFlap();
  let start=atFountain?-Infinity:null,duration=0;
  const wing={
    x:homeX,y:homeY,
    fly(t){
      pathMove(path,wing.x,wing.y);
      pathCurve(path,(wing.x+perchX)/2+(i===2?-25:0),min(wing.y,perchY)-15,perchX,perchY,32);
      duration=clamp(pathEnd(path)*10,730,1850);
      start=t;
    },
    paint(c,frames,time,still){
      const age=start===null?0:time-start;
      const flight=start!==null&&!still&&age<duration;
      const phase=still?0:time*.0023+i*2.1;
      let x=homeX,y=homeY;
      if(flight){
        const k=clamp(age/duration,0,1);
        flightAt(point,path,path.len*k*k*(3-2*k));
        x=point.x;y=point.y;
      }else if(start!==null){
        x=perchX;y=perchY;
      }
      flapAt(flap,time*.0028+i*.23);
      const amp=still||flight?0:start===null?1:min(1,(age-duration)/320);
      wing.x=round(x+cos(phase)*amp*5);
      wing.y=round(y+sin(phase*1.5)*amp*3-(still?0:flap.bob));
      const frame=still?4:clamp(round((1-flap.elev)*2),0,4);
      c.drawImage(frames[frame],wing.x-11,wing.y-11);
    }
  };
  return wing;
}

function fountain(){
  const image=sheet(80,78);
  const {oval,box,line,spark}=pen(image);
  const stone=['#302946','#494468','#6d6986','#a697a0','#dec5aa','#ffe7be'];
  function basin(y,r,h){
    for(let i=h;i>=0;i--)oval(40,y+i,r,round(r*.35),stone[i===h?0:i===1?4:i===0?5:2]);
    for(let x=-r+4;x<r;x+=7){
      const top=y+round(Math.sqrt(r*r-x*x)*.35);
      box(40+x,top+1,1,h-1,stone[1]);box(41+x,top+1,1,h-1,stone[3]);
    }
    oval(40,y,r-3,round(r*.35)-2,stone[1]);
    oval(40,y+1,r-4,round(r*.35)-3,'#3b84af');
    oval(40,y+2,r-6,round(r*.35)-4,'#54c5c8');
    for(let i=0;i<9;i++)box(40+sin(i*8.3)*r*.61,y+2+cos(i*3)*r*.11,2+i%3,1,'#bbf7dc');
  }
  basin(55,31,7);
  oval(40,56,11,4,stone[1]);oval(40,54,10,3,stone[3]);
  box(33,36,15,18,stone[1]);box(35,37,10,17,stone[3]);box(35,38,3,16,stone[5]);
  for(const dir of [-1,1]){
    for(let i=0;i<19;i++){
      const x=40+dir*(9+8*Math.sqrt(i/18)), y=38+i;
      box(x,y,4,1,'#4384bb');box(x,y,2,1,'#70d9e5');if(i%5)box(x,y,1,1,'#c4fffb');
    }
    oval(42+dir*18,57,5,1,'#c9fff9');
  }
  basin(33,16,5);
  oval(40,33,5,2,stone[1]);box(37,23,7,10,stone[2]);box(38,23,3,10,stone[4]);
  for(let i=-8;i<=8;i++){
    const n=round(6*(1-abs(i)/9));
    box(40-n,17+i,2*n+1,1,stone[0]);
    box(41-n,17+i,max(1,2*n-1),1,i<0?'#ffcf75':'#e48e49');
    box(40-n+1,17+i,n,1,i<0?'#fff9ac':'#ffdc63');
  }
  line(37,14,40,10,'#fffbc2');spark(37,14,2);return image;
}

// The same world geometry drives both picking and collision. All coordinates
// refer to the actor's feet, even on the sloped riverbanks.
function garden(w,h,top,bottom,art){
  const map=sheet(w,h),p=pen(map),{box,oval,line,glow,c}=p;
  const random=randomSource(937);
  const mid=floor(w/2),height=bottom-top;
  const reach=min(floor(w*.30),158);
  const left=mid-reach,right=mid+reach;
  const center=top+round(height*.24),spawn=center+min(51,round(height*.255));
  const river=top+round(height*.735),size=min(20,round(height*.082));
  const bank=x=>river+round(3*sin((x-mid)*.057)+3*sin((x-mid)*.038));
  const flowers=[
    {x:left,y:center+3},
    {x:right,y:spawn+2},
    {x:mid-round(reach*.48),y:bottom-4}
  ];
  const objects=[],solids=[];
  function add(image,x,y,base,rx=0,ry=0,scale=1){
    const sw=round(image.width*scale),sh=round(image.height*scale);
    const sprite={image,x:round(x),y:round(y),sx:round(x-sw/2),sy:round(y-base*scale),sw,sh};
    objects.push(sprite);
    if(rx)solids.push({x,y,rx,ry});
    return sprite;
  }
  box(0,0,w,h,'#5eab78');
  // Angular clumps of grass and tiny wildflowers under the paths.
  for(let i=0;i<w*h/58;i++){
    const x=random()*w,y=random()*h;
    const g=['#579e72','#69b77a','#72bc79','#56a775','#4e9d71'][i%5];
    box(x,y,9,4,g);box(x+4,y-1,9,3,g);box(x-1,y+3,5,2,g);
  }
  for(let i=0;i<w*h/24;i++){
    const x=random()*w,y=random()*h;
    box(x,y,3,1,i%3?'#8ac970':'#549d6f');box(x+2,y-1,1,1,'#46886a');
    if(i%8===1){
      box(x,y,1,2,'#39765e');box(x+1,y-2,2,2,['#fff7a5','#fda29c','#b49de3'][i%3]);
      box(x+1,y-2,1,1,'#fffac7');
    }
  }
  // A cobblestone lane with a round square and two branches.
  const road=(x,y)=>{
    const dx=x-mid,dy=y-center;
    const square=hypot(dx,dy*1.54)-min(47,reach*.72);
    const side=abs(dy-clamp(dx/reach,0,1)*(spawn-center))-12;
    const avenue=abs(dx)-min(17,reach*.26);
    const flowerPath=max(abs(y-bottom+4)-9,flowers[2].x-x-6,dx);
    return min(square,side,avenue,flowerPath);
  };
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const distance=road(x,y)+1.5*sin(x*.6+y*.08)+sin(y*.42+x*.04);
    if(distance<3){
      const color=distance<0?'#bc845f':distance<1?'#e3af73':distance<2?'#a09d5e':'#487d59';
      box(x,y,1,1,color);
    }
  }
  for(let y=-3;y<h;y+=5){
    for(let x=-3+floor(random()*5);x<w;x+=9){
      if(road(x+4,y+2)>-.3)continue;
      const tile=['#efbc80','#e9aa74','#f4cb91','#ebb57a','#f1c089'][floor(random()*5)];
      box(x+1,y,6,5,tile);box(x,y+1,8,3,tile);
      box(x+1,y,4,1,'#ffdaa0');box(x+1,y+4,4,1,'#da996a');
      if(random()<.35)box(x+5,y+2,2,1,'#dda26f');
    }
  }
  for(let x=0;x<w;x++){
    const y=bank(x);
    box(x,y-size-4,1,2*size+8,'#2c5862');
    box(x,y-size-4,1,2,'#aac976');
    box(x,y-size-2,1,4,'#547f6d');
    box(x,y-size+2,1,2*size-1,'#2586a2');
    box(x,y-size+3,1,2*size-5,'#32a6b1');
    box(x,y+size-1,1,2,'#8ee1c5');
    box(x,y+size+1,1,1,'#346775');
    box(x,y+size+2,1,2,'#bbd975');
    if(x%6===1){
      const r=2+round(random()*2);
      for(const dy of [-size-1,size+1]){
        oval(x,y+dy,r,2,'#426572');oval(x,y+dy-1,r,1,'#8c9992');box(x-2,y+dy-2,2,1,'#bed2aa');
      }
    }
  }
  for(let i=0;i<w/6;i++){
    const x=round(random()*w),y=round(bank(x)+(random()-.5)*size);
    box(x,y,4+random()*7,1,i%2?'#5ec8bf':'#248dae');
    if(i%5===0){
      oval(x,y,4,2,'#215c71');oval(x,y-1,4,2,'#85b850');box(x,y-2,3,1,'#bfd467');
      if(i%3===0){box(x,y-5,2,3,'#ffccd1');box(x-1,y-4,4,2,'#ef869f');}
    }
  }
  // Bridge planks
  const timber=['#4a3241','#78413e','#a25445','#ca7351','#ecaa66','#ffd885'];
  const brTop=river-size-6,brEnd=river+size+6;
  box(mid-22,brTop+4,46,brEnd-brTop+6,'#25435b90');
  box(mid-21,brTop,43,brEnd-brTop+1,timber[0]);
  for(let i=brTop;i<brEnd;i+=5){
    const inset=round(random()*2);
    box(mid-20+inset,i,41-inset,4,timber[3]);box(mid-20+inset,i,40-inset,1,timber[4]);
    for(let j=0;j<4;j++)box(mid-17+random()*27,i+1+random()*2,6,1,timber[2+j%3]);
    for(const x of [mid-12,mid+12])box(x,i+2,1,1,timber[1]);
  }
  for(const d of [-1,1]){
    const x=mid+d*18;
    box(x-2,brTop-6,5,brEnd-brTop+3,timber[0]);
    box(x-1,brTop-6,3,brEnd-brTop+3,timber[3]);
    box(x-1,brTop-6,1,brEnd-brTop+3,timber[5]);
    for(const y of [brTop,brEnd]){
      box(x-3,y-13,7,15,timber[0]);box(x-2,y-11,5,11,timber[1]);box(x-2,y-11,2,11,timber[3]);
      oval(x,y-12,4,2,timber[0]);oval(x,y-13,3,1,timber[5]);box(x+1,y-13,1,1,timber[3]);
    }
  }
  // Trees overlap into a continuous forest. The trunks have smaller colliders than the crowns.
  function plant(x,y,n,scale=1){
    const sprite=art.trees[n%art.trees.length];
    oval(x+4,y-1,round(24*scale),round(7*scale),'#21374a77');
    oval(x,y,round(13*scale),round(3*scale),'#17234066');
    add(sprite,x,y,93,round(9*scale),round(4*scale),scale);
  }
  for(let i=0;i<w/30+1;i++)plant(i*30,top-25+round(random()*12),i%3,.88);
  for(let i=0;i<w/46+1;i++){
    const tx=i*46-18;
    if(abs(tx-mid)>31)plant(tx,top-3+round(random()*10),i%4,1.07);
  }
  for(const dir of [-1,1]){
    const end=dir===1?w:0;
    for(let i=0;i<height/78;i++)plant(end-dir*(8+random()*7),top+26+76*i,i%3===0?2:0,.92);
    const inner=mid+dir*(reach+min(33,mid-reach-7));
    plant(inner,center+20,dir<0?1:3,min(.89,(mid-reach)/57));
    plant(inner,river-size-7,dir<0?0:2,min(.80,(mid-reach)/56));
    plant(inner,bottom+16,dir<0?3:1,1.05);
    for(let x=reach+69;x<mid-10;x+=46){
      plant(mid+dir*x,center+4,x%4,.88);
      plant(mid+dir*x,river-size-8,1,.95);
      plant(mid+dir*x,bottom+17,0,1.1);
    }
    for(const sy of [top+7,river-size-8]){
      const x=mid+dir*(sy===top+7?min(43,reach*.62):26);
      glow(x,sy,22,'#ffca5740');
      oval(x,sy,8,2,'#22304382');add(art.lamp,x,sy,55,5,3);
    }
  }
  for(let n=0;n<w/24+1;n++){
    const x=round(n*24+random()*7);
    const y=max(h+25,bottom+67)+round(random()*14);
    plant(x,y,n%3===2?1:0,.84);
  }
  function bed(x,y,width,seed){
    const tile=sheet(width+14,23),bp=pen(tile),{box,oval}=bp;
    for(let i=0;i<width;i+=5){
      oval(i+6,16,5,4,'#326254');oval(i+6,14,5,3,'#477e58');
      shrub(bp,i+6,12,4,4,colors.mint,random);
    }
    for(let i=0;i<width;i+=4){
      const cx=i+6,cy=round(6+random()*6);
      const petals=['#fb8594','#ffc679','#fee5dd','#dfabe7'][(i+seed+round(random()*2))%4];
      box(cx,cy+1,1,4,'#4b8050');box(cx-2,cy-1,5,3,petals);box(cx-1,cy-2,3,5,petals);
      box(cx,cy,2,1,'#ffdc55');box(cx-1,cy-2,2,1,'#fffdc8');
    }
    add(tile,x,y,20,width/2,4);
  }
  for(const d of [-1,1]){
    bed(mid+d*(reach*.7),top+22,round(reach*.49),d+1);
    if(height>138)bed(mid+d*(reach*.78),river-size-7,round(reach*.48),d+2);
    bed(mid+d*(reach*.75),bottom+18,round(reach*.58),d+3);
  }
  oval(mid+3,center+3,35,13,'#753e5766');
  add(art.fountain,mid,center,63,32,13);
  objects.sort((a,b)=>a.y-b.y);
  const vignette=c.createLinearGradient(0,0,0,h);
  vignette.addColorStop(0,'#1b153ec2');vignette.addColorStop(.23,'#34295226');
  vignette.addColorStop(.7,'#53337300');vignette.addColorStop(1,'#23113ad1');
  const unit=3;
  function blocked(x,y){
    if(x<max(10,mid-reach-35)||x>min(w-10,mid+reach+35)||y<top||y>bottom)return true;
    if(abs(x-mid)>14&&abs(y-bank(x))<=size+3)return true;
    return solids.some(o=>((x-o.x)/o.rx)**2+((y-o.y)/o.ry)**2<=1);
  }
  const cols=ceil(w/unit),rows=ceil(h/unit);
  const grid=new Uint8Array(cols*rows);
  for(let n=0;n<grid.length;n++)grid[n]=blocked((n%cols)*unit,floor(n/cols)*unit)?0:1;
  return {w,h,map,mid,bank,river,size,vignette,flowers,objects,spawn,center,blocked,unit,cols,grid};
}

// Breadth-first routing also returns the nearest reachable spot when a child
// taps the water or a tree. Reject corner cutting on diagonals.
function route(map,from,x,y){
  const {grid,cols,unit}=map;
  const cells=new Int32Array(grid.length),prev=new Int32Array(grid.length).fill(-1);
  const start=round(from.y/unit)*cols+round(from.x/unit);
  let first=0,last=1,goal=start,distance=Infinity;
  cells[0]=start;prev[start]=start;
  while(first<last){
    const i=cells[first++];
    const d=(i%cols*unit-x)**2+(floor(i/cols)*unit-y)**2;
    if(d<distance){
      distance=d;goal=i;
      if(d<=unit*unit*.5)break;
    }
    for(const step of [1,-1,cols,-cols,cols-1,cols+1,1-cols,-1-cols]){
      const n=i+step;
      if(!grid[n]||prev[n]!==-1)continue;
      const dx=n%cols-i%cols;
      if(dx&&abs(step)>1&&(!grid[i+dx]||!grid[n-dx]))continue;
      prev[n]=i;cells[last++]=n;
    }
  }
  const points=[];
  let previousStep=0;
  for(let n=goal;n!==start;n=prev[n]){
    const step=n-prev[n];
    if(step!==previousStep)points.push({x:n%cols*unit,y:floor(n/cols)*unit});
    previousStep=step;
  }
  return points;
}

function createArt(){
  return {
    trees:['pine','cherry','mint','lilac'].map((type,i)=>tree(type,i*89+65)),
    lamp:lamp(),fountain:fountain(),flowers:[0,1,2].map(flower),butterflies:petals.map(butterflyFrames)
  };
}
const moves={
  ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowRight:[1,0],
  KeyW:[0,-1],KeyA:[-1,0],KeyS:[0,1],KeyD:[1,0]
};
let artwork;

export function openWalk({who,variant,draw,onClose}){
  if(document.querySelector('dialog.px-walk'))return;
  const returnFocus=document.activeElement;
  const dialog=document.createElement('dialog');
  dialog.className='px-walk';
  dialog.setAttribute('aria-labelledby','walk-heading');
  dialog.innerHTML=`<canvas class="walk-canvas" tabindex="0" role="application" aria-label="화면을 누르거나 방향키로 걸어요. 스페이스 키로 다음 꽃을 찾아가요." autofocus></canvas>
    <div class="walk-header">
      <button type="button" class="walk-frame walk-back">돌아가기</button>
      <h2 id="walk-heading" class="walk-heading">${who==='se'?'세희':'태희'}의 꽃길 산책</h2>
      <div class="walk-frame walk-score"><canvas width="25" height="28" aria-hidden="true"></canvas><span>0 / 3</span></div>
    </div>
    <div class="walk-footer">
      <p class="walk-frame" role="status" aria-live="polite"></p>
      <button type="button" class="walk-frame walk-reset" hidden>한 번 더</button>
    </div>`;
  document.body.append(dialog);
  dialog.showModal();
  const canvas=dialog.querySelector('.walk-canvas');
  const header=dialog.querySelector('.walk-header');
  const footer=dialog.querySelector('.walk-footer');
  const label=footer.querySelector('p');
  const reset=footer.querySelector('button');
  const counter=header.querySelector('.walk-score span');
  const emblem=header.querySelector('canvas');
  const art=artwork??=createArt();
  const p=pen(canvas),{c,box,oval,spark,glow}=p;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const player={x:0,y:0,facing:'front',walking:false};
  const held=new Set(),found=new Set(),particles=[];
  let map,wings,points=[],frame=0,lastTime=0,elapsed=0,pickupAt=-Infinity;
  function score(){
    const n=found.size;
    label.textContent=['빛나는 꽃 세 송이를 찾아봐!','나비가 분수로 갔어! 두 송이 더!','이제 한 송이 남았어!','나비 세 마리가 모였어!'][n];
    reset.hidden=n!==3;
    counter.textContent=n+' / 3';
    const icon=emblem.getContext('2d');
    icon.clearRect(0,0,25,28);
    icon.drawImage(art.flowers[[...found].at(-1)??0],0,0);
  }
  function start(){
    points=[];held.clear();particles.length=0;pickupAt=-Infinity;
    wings=map.flowers.map((f,i)=>butterflyFlight(f,i,map,found.has(i)));
    Object.assign(player,{x:map.mid,y:map.spawn,facing:'front',walking:false});
    canvas.focus({preventScroll:true});
  }
  function resize(){
    const w=dialog.clientWidth,h=dialog.clientHeight;
    if(!w||!h)return;
    const raw=min(w/185,h/223,4.5);
    const scale=max(.75,floor(raw*4)/4);
    // Keep pixel-sized world coordinates but retain facial details in tall source sprites.
    const factor=3,vw=round(w/scale),vh=round(h/scale);
    canvas.width=vw*factor;
    canvas.height=vh*factor;
    c.setTransform(factor,0,0,factor,0,0);
    c.imageSmoothingEnabled=false;
    const top=ceil(header.getBoundingClientRect().bottom/scale)+35;
    const bottom=max(top+84,floor(footer.getBoundingClientRect().top/scale)-8);
    map=garden(vw,vh,top,bottom,art);
    start();
    paint();
  }
  function goTo(x,y){
    held.clear();
    points=route(map,player,x,y);
  }
  function pick(event){
    if(!map)return;
    const rect=canvas.getBoundingClientRect();
    const x=(event.clientX-rect.left)*map.w/rect.width;
    const y=(event.clientY-rect.top)*map.h/rect.height;
    const goal=map.flowers.find((f,i)=>!found.has(i)&&(hypot(f.x-x,f.y-15-y)<23||hypot(wings[i].x-x,wings[i].y-y)<13));
    goTo(goal?.x??x,goal?.y??y);
    canvas.focus({preventScroll:true});
    event.preventDefault();
  }
  function keydown(e){
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(Object.hasOwn(moves,e.code)){
      points=[];held.add(e.code);
      canvas.focus({preventScroll:true});
      e.preventDefault();e.stopPropagation();
    }else if(e.code==='Space'&&e.target===canvas){
      const goal=map.flowers.find((_,i)=>!found.has(i));
      if(goal)goTo(goal.x,goal.y);
      e.preventDefault();e.stopPropagation();
    }
  }
  function release(){held.clear();lastTime=0;}
  function walk(dt){
    const budget=dt*.096;
    const previous={x:player.x,y:player.y};
    if(held.size){
      let dx=0,dy=0;
      for(const code of held){dx+=moves[code][0];dy+=moves[code][1];}
      const speed=budget/max(1,hypot(dx,dy));
      const steps=max(1,ceil(budget));
      for(let i=0;i<steps;i++){
        const x=player.x+dx*speed/steps,y=player.y+dy*speed/steps;
        if(!map.blocked(x,player.y))player.x=x;
        if(!map.blocked(player.x,y))player.y=y;
      }
    }else{
      let left=budget;
      while(left>0&&points.length){
        const next=points.at(-1),dx=next.x-player.x,dy=next.y-player.y;
        const dist=hypot(dx,dy);
        if(dist<=left){Object.assign(player,points.pop());left-=dist;}
        else{player.x+=dx*left/dist;player.y+=dy*left/dist;break;}
      }
    }
    const dx=player.x-previous.x,dy=player.y-previous.y;
    player.walking=abs(dx)+abs(dy)>.001;
    if(player.walking)player.facing=abs(dx)>abs(dy)?dx<0?'left':'right':dy<0?'back':'front';
    map.flowers.forEach((f,i)=>{
      if(!found.has(i)&&hypot(player.x-f.x,player.y-f.y)<11){
        found.add(i);pickupAt=elapsed;wings[i].fly(elapsed);score();
        const count=found.size===3?32:14;
        if(!reduced.matches)for(let n=0;n<count;n++){
          const a=n*2*PI/count;
          particles.push({x:f.x,y:f.y-11,t:elapsed,dx:cos(a)*(1+n%5*.3),dy:sin(a)*1.2-1});
        }
      }
    });
  }
  function paint(){
    const {mid,center,w,h,objects,flowers,bank,vignette}=map;
    const time=reduced.matches?0:elapsed;
    c.drawImage(map.map,0,0);
    for(let i=0;i<w/16;i++){
      const x=round((i*37+time*.01)%w);
      box(x,bank(x)+sin(i*127)*4,4+sin(time/450+i)*3,1,'#c6f7da');
    }
    const ax=round(player.x),ay=round(player.y);
    const occluders=[];
    for(const s of objects){
      const overlaps=ay<s.y&&ay>s.sy&&ax>=s.sx-8&&ax<=s.sx+s.sw+8;
      if(overlaps){occluders.push(s);continue;}
      c.drawImage(s.image,s.sx,s.sy,s.sw,s.sh);
      if(s.image===art.fountain){
        glow(mid,center-46,17+3*sin(time/550),'#fff3a971');
        spark(mid+3,center-48,round(2+sin(time/170)));
        for(let i=0;i<4;i++){
          const fall=(time/30+i*5)%19;
          for(const dir of [-1,1])box(mid+2+dir*(9+8*Math.sqrt(fall/18)),center-25+fall,2,2,'#d0ffff');
        }
      }
      c.globalAlpha=1;
    }
    c.fillStyle=vignette;c.fillRect(0,0,w,h);
    flowers.forEach((f,i)=>{
      if(found.has(i))return;
      const y=f.y+round(1.5*sin(time/330+i*2));
      oval(f.x,f.y,10,3,'#2823396e');
      glow(f.x,y-17,21,'#fff2a0c2');
      c.drawImage(art.flowers[i],f.x-12,y-24);
      spark(f.x,y-29,round(2+sin(time/230+i)));
      spark(f.x+10,y-22,1);
    });
    for(let i=0;i<wings.length;i++)wings[i].paint(c,art.butterflies[i],elapsed,reduced.matches);
    if(points.length){
      const target=points[0];
      oval(target.x,target.y,6,3,'#e9964b');oval(target.x,target.y,4,2,'#fff9ac');
    }
    oval(ax+1,ay,11,3,'#28213f66');oval(ax,ay,7,2,'#28213f55');
    c.save();
    // Keep the stepping cycle active when ambient motion is disabled.
    const celebrate=reduced.matches?Infinity:elapsed-pickupAt;
    draw(c,ax,ay,34,player.facing,player.walking,elapsed,celebrate);
    c.restore();
    for(const s of occluders){
      c.globalAlpha=abs(ax-s.x)<s.sw*.43 ? .46 : 1;
      c.drawImage(s.image,s.sx,s.sy,s.sw,s.sh);
    }
    c.globalAlpha=1;
    for(let i=particles.length-1;i>=0;i--){
      const dot=particles[i],life=(elapsed-dot.t)/760;
      if(life>1){particles.splice(i,1);continue;}
      c.globalAlpha=1-life;
      spark(dot.x+16*dot.dx*life,dot.y+22*life*dot.dy+14*life*life,i%4===1?2:1,i%2?'#ffef72':'#fffed6');
    }
    c.globalAlpha=1;
    for(let j=0;j<20&&!reduced.matches;j++){
      const light=sin(j*11+time*.003);
      if(light<0)continue;
      const x=w*(j*19%31)/31+7*cos(time*.001+j*17),y=h*(j*13%29)/29+5*sin(time*.001+j);
      glow(x,y,5,'#ffdf7044');box(x,y,light>.7?2:1,1,'#fff3a7');
    }
  }
  function tick(now){
    frame=requestAnimationFrame(tick);
    if(document.hidden||!map)return;
    const dt=lastTime?min(64,now-lastTime):16;
    if(lastTime&&dt<32&&!held.size&&!points.length&&!particles.length)return;
    elapsed+=dt;lastTime=now;walk(dt);paint();
  }
  reset.addEventListener('click',()=>{found.clear();score();start();});
  header.querySelector('.walk-back').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('keydown',keydown);
  dialog.addEventListener('keyup',e=>held.delete(e.code));
  canvas.addEventListener('pointerdown',pick);
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',release);
  let previousSize='';
  const observer=new ResizeObserver(()=>{
    const key=dialog.clientWidth+':'+dialog.clientHeight;
    if(key!==previousSize&&dialog.open){previousSize=key;resize();}
  });
  dialog.addEventListener('close',()=>{
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('blur',release);
    document.removeEventListener('visibilitychange',release);
    dialog.remove();
    if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
    onClose?.();
  },{once:true});
  score();
  previousSize=dialog.clientWidth+':'+dialog.clientHeight;
  resize();
  observer.observe(dialog);
  frame=requestAnimationFrame(tick);
  return dialog;
}
