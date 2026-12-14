// The postal counter and its props share the village's integer pixel grid.
function page(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');
  c.imageSmoothingEnabled=false;
  function rect(x,y,a,b,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))}
  function dot(x,y,color){rect(x,y,1,1,color)}
  function oval(x,y,a,b,color){
    for(let r=-b;r<=b;r++){
      const m=Math.round(a*Math.sqrt(1-r*r/((b+.3)**2)));
      rect(x-m,y+r,m*2+1,1,color);
    }
  }
  function line(x,y,u,v,color,width=1){
    const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
    for(let i=0;i<=n;i++)rect(x+(u-x)*i/n,y+(v-y)*i/n,width,width,color);
  }
  function glint(x,y,color){rect(x-1,y,3,1,color);rect(x,y-2,1,5,color)}
  return {canvas,c,rect,dot,oval,line,glint};
}
const ink='#402345',cream='#fff6da',gold='#ffcf60',amber='#da7841';
function pet(id){
  const {canvas,rect:r,dot:d,oval:o,line:l}=page(45,52);
  const cat=id==='npc_cat', bunny=id==='npc_bunny', squirrel=!cat&&!bunny;
  const coat=bunny?'#fff5ed':cat?'#ffd68b':'#d88146';
  const side=bunny?'#dec6e2':cat?'#dd8b52':'#a84a3d',face=bunny?'#fffffb':cat?'#fff5da':'#ffdb99';
  const inner=bunny?'#ff98ae':cat?'#e77871':'#753644';
  const sc=bunny?'#db3766':cat?'#257e9f':'#257960',light=bunny?'#ff8598':cat?'#65dbdf':'#a5ea90';
  o(22,49,15,2,'#1c142678');
  if(squirrel){
    o(36,32,8,11,ink);o(36,31,7,9,side);o(36,30,6,8,coat);
    o(37,28,4,5,'#ffcb79');o(37,29,3,4,side);o(36,29,2,2,coat);d(36,29,inner);
  }
  const y=bunny?25:23;
  for(const s of [-1,1]){
    const x=22+s*10;
    if(bunny){
      o(x,13,5,12,ink);o(x,13,4,11,side);o(x,12,4,10,coat);
      o(x,13,2,8,inner);r(x,7,1,9,'#ffbdc2');
    }else if(cat){
      for(let i=0;i<12;i++){
        const corner=22+s*14;
        r(s>0?corner-i:corner-1,6+i,i+2,1,ink);
        if(i>1)r(s>0?corner-i+1:corner,6+i,i,1,coat);
        if(i>4)r(s>0?corner-i+3:corner+1,6+i,i-3,1,inner);
      }
    }else{
      o(x,13,6,6,ink);o(x,13,5,5,coat);o(x,13,3,4,inner);o(x,14,2,2,'#f69578');
    }
    o(22+s*6,46,5,3,ink);o(22+s*6,46,4,2,face);r(21+s*6,48,3,1,side);
  }
  o(22,40,11,8,ink);o(22,39,10,8,side);o(22,39,9,7,coat);
  o(22,41,6,5,face);
  for(const s of [-1,1]){
    o(22+s*10,39,3,4,ink);o(22+s*10,39,2,3,coat);o(22+s*10,38,2,2,face);
  }
  o(22,34,11,4,ink);o(22,34,10,3,sc);
  r(14,35,15,1,light);r(25,36,5,6,ink);r(26,36,3,5,sc);r(26,39,3,1,light);
  o(22,37,2,2,ink);o(22,37,1,1,gold);d(22,36,cream);
  o(22,y,16,12,ink);o(22,y,15,11,side);o(22,y-1,15,10,coat);
  o(22,y-5,11,6,coat);r(17,y-11,9,1,coat);
  l(11,y-6,15,y-9,face);r(16,y-9,3,1,face);
  if(squirrel||cat){
    for(const s of [-1,1]){o(22+s*6,y+3,7,6,face)}
    o(22,y+5,9,4,face);
    if(cat){for(let i=-1;i<=1;i++)r(21+i*4,y-10,2,4-(i*i),side)}
    else{r(20,y-10,4,9,face);r(21,y-10,2,7,cream)}
  }
  for(const s of [-1,1]){
    const x=22+s*7;
    o(x,y+1,2,3,ink);r(x-1,y-1,2,2,'#fff');d(x+1,y+3,'#ad7178');
    o(22+s*11,y+4,2,1,'#ff8c99');
    if(cat){r(21+s*15,y+2,4,1,ink);r(21+s*15,y+5,3,1,ink)}
  }
  r(21,y+3,3,1,ink);r(22,y+4,1,2,ink);r(20,y+6,2,1,ink);r(23,y+6,2,1,ink);
  d(19,y+5,ink);d(25,y+5,ink);d(22,y+3,inner);
  // A different accessory identifies each courier even in a small view.
  if(bunny){
    for(const s of [-1,1]){
      o(33+s*3,16,3,3,ink);o(33+s*3,16,2,2,sc);r(32+s*3,15,2,1,light);
    }
    o(33,16,1,2,ink);d(33,16,gold);
  }else if(squirrel){
    o(23,9,10,5,ink);o(23,9,9,4,sc);r(19,5,6,1,light);
    r(15,11,17,2,ink);r(17,11,11,1,light);r(21,2,3,3,ink);d(22,2,gold);
  }else{
    for(const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2]])o(34+dx,14+dy,1,1,'#f05b73');
    o(34,14,1,1,cream);d(34,14,gold);
  }
  return canvas;
}

function emblem(id){
  const {canvas,rect:r,dot:d,oval:o,line:l,glint}=page(32,32);
  function path(points,pal){
    const from=points[0];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];l(...a,...b,pal);
    }
    l(...points[points.length-1],...from,pal);
  }
  function polygon(points,color){
    for(let y=0;y<32;y++){
      const xs=[];
      for(let i=0;i<points.length;i++){
        const [x1,y1]=points[i],[x2,y2]=points[(i+1)%points.length];
        if((y1>y)!==(y2>y))xs.push(x1+(y-y1)*(x2-x1)/(y2-y1));
      }
      xs.sort((a,b)=>a-b);
      for(let n=0;n+1<xs.length;n+=2)r(Math.round(xs[n]),y,Math.round(xs[n+1])-Math.round(xs[n])+1,1,color);
    }
    path(points,color);
  }
  if(id==='crystal'){
    const P=[[16,1],[27,11],[23,25],[16,30],[8,25],[4,11]];
    polygon(P,'#6f41ca');polygon([[16,3],[9,13],[16,26],[22,13]],'#e5c2ff');
    polygon([[16,3],[25,11],[22,13]],'#9d7bff');polygon([[16,3],[6,11],[9,13]],'#fff');
    polygon([[16,26],[22,13],[16,14]],'#b587ec');path(P,ink);
    glint(9,11,'#fff');
  }else if(id==='star'){
    const P=[[16,1],[20,10],[30,11],[23,18],[25,28],[16,24],[6,28],[8,18],[1,11],[12,10]];
    polygon(P,amber);polygon([[16,2],[20,11],[29,12],[21,18],[24,25],[16,21],[8,25],[10,17],[3,12],[12,11]],gold);
    polygon([[16,4],[14,14],[5,12],[12,11]],'#fffba3');path(P,ink);
    glint(14,11,cream);
  }else if(id==='strawberry'){
    o(16,14,12,9,ink);o(16,15,11,9,'#c63a60');
    for(let j=0;j<12;j++){r(5+j,18+j,23-2*j,1,ink);r(6+j,18+j,21-2*j,1,'#c82d5b')}
    o(15,15,10,8,'#f95368');o(12,14,5,5,'#ff8591');
    for(const [x,y] of [[8,15],[13,13],[19,14],[23,16],[12,19],[18,19],[16,23]])r(x,y,1,2,cream);
    polygon([[15,6],[20,2],[19,6],[25,5],[20,10],[16,8],[12,11],[6,8],[11,7],[9,2]],'#33774c');
    l(9,7,15,7,'#a2da66',2);l(15,8,21,5,'#91c858');
  }else if(id==='light'){
    o(16,8,5,6,gold);o(16,8,3,4,ink);
    r(8,10,17,18,ink);r(10,12,13,13,amber);r(12,13,9,10,gold);r(15,13,3,10,cream);
    r(6,8,21,4,ink);r(7,9,19,2,gold);r(6,25,21,4,ink);r(7,26,19,2,gold);r(15,29,3,2,amber);
  }else if(id==='listen'){
    const points=[[3,10],[9,10],[16,4],[16,27],[9,21],[3,21]];
    polygon(points,gold);path(points,ink);r(4,12,3,7,cream);
    for(let i=0;i<2;i++){const x=20+i*5,y=10-i*4;l(x,y,x+3,y+4,gold,2);r(x+3,y+3,2,6+i*8,gold);l(x,20+i*4,x+3,17+i*4,gold,2)}
  }else if(id==='map'){
    polygon([[1,6],[10,3],[20,7],[30,3],[30,25],[20,29],[10,25],[1,28]],ink);
    for(let i=0;i<26;i++)r(i+3,Math.round(6+2*Math.sin((i+7)*.32)),1,18,i<8?gold:i<17?cream:'#efb36b');
    for(let i=0;i<10;i++)o(6+i*2,17+Math.round(3*Math.sin(i*.75)),1,1,'#ad603c');
    o(23,11,4,4,ink);o(23,11,3,3,'#dc425c');r(22,9,2,2,cream);l(21,13,23,17,ink);l(25,13,23,17,ink);
  }
  return canvas;
}
function road(id){
  const {canvas,rect:r,oval:o,line:l,glint}=page(56,34);
  const night=['lantern','shade'].includes(id);
  const water=['globe','bridge'].includes(id);
  r(0,2,56,30,ink);r(2,0,52,34,ink);
  r(2,2,52,29,night?'#302657':'#9086d9');
  r(2,9,52,11,night?'#574679':'#ffc381');
  o(39,7,3,3,cream);
  if(night){o(41,6,3,3,'#302657');glint(22,6,cream)}
  for(let i=0;i<52;i++){
    const y=Math.round(13-3*Math.cos(i*.17));
    r(i+2,y,1,19-y,night?'#271c4b':'#5e578d');
  }
  r(2,18,52,13,night?'#1a354d':'#4c9f74');
  for(const [x,y,w] of [[7,22,6],[14,18,4],[47,22,6],[42,17,3]]){
    r(x-1,y-7,3,8,ink);
    for(let i=0;i<3;i++){
      for(let f=0;f<5;f++)r(x-f,y-15+f+i*3,1+2*f,1,night?'#152238':'#1a4757');
      l(x,y-15+i*3,x-3,y-12+i*3,night?'#2b5864':'#42a67c');
    }
  }
  if(water){
    r(2,22,52,9,'#2c75a6');r(2,22,52,1,'#92e1e9');r(6,28,8,1,'#7ad4d4');r(38,26,11,1,'#7ad4d4');
  }else for(let i=0;i<13;i++)r(27-i,18+i,4+i*2,1,night?'#796582':'#f4c482');
  if(id==='bridge'){
    for(let i=0;i<14;i++){
      const x=3+i*4,y=19+Math.round(Math.cos(i*.44)*3);
      r(x,y,3,4,ink);r(x,y-1,3,3,'#cf784c');r(x,y-1,3,1,'#ffdc92');
      if(i%3===0)r(x,y-7,2,7,ink);
      r(x,y-7,4,1,'#874c45');
    }
    for(const x of [5,14,26,43,49])l(x,3,x-2,8,'#a4e3ff');
  }else if(id==='academy'){
    r(14,13,28,13,ink);r(16,14,24,11,'#eab069');
    o(28,21,8,8,ink);r(20,20,17,6,ink);r(24,19,10,7,'#76556a');
    for(let i=0;i<10;i++){r(28-2*i,4+i,4*i+1,1,ink);r(30-2*i,4+i,Math.max(0,4*i-3),1,'#ad4662')}
    r(11,13,35,1,gold);r(13,14,31,1,ink);
    for(const x of [6,18,38,50])l(x,3,x-2,8,'#a4e3ff');
  }else if(id==='lantern'){
    r(14,13,18,13,'#f6ac4b40');r(12,11,2,17,ink);r(11,10,13,2,ink);r(19,11,6,10,ink);
    r(20,13,4,6,gold);r(21,14,2,4,cream);r(13,26,22,1,gold);
  }else if(id==='globe'){
    for(const [x,y] of [[12,25],[32,27],[41,24]]){o(x,y,3,1,'#89d77c');o(x+1,y-1,1,1,'#ffc6e4')}
  }
  return canvas;
}
function envelope(){
  const {canvas,rect:r,dot:d,oval:o,line:l,glint}=page(65,43);
  for(const sign of [-1,1]){
    for(let k=0;k<4;k++){
      const x=32+sign*(27-k*2);
      o(x,8+k*4,5,4,ink);o(x,8+k*4,4,3,'#d79dcc');o(x,7+k*4,4,2,cream);
    }
    for(let k=0;k<12;k++)r(32+sign*(29-k),5+k,1,5,cream);
  }
  r(10,7,45,30,ink);r(12,5,41,34,ink);r(12,8,41,29,amber);
  r(12,7,41,28,'#ffd595');r(14,8,37,26,cream);
  l(12,32,29,19,'#e4a56f',2);l(51,32,34,19,'#e4a56f',2);
  for(let i=0;i<16;i++){r(13+i,9+i,39-2*i,1,'#e99776');r(13+i,8+i,39-2*i,1,'#ffe6a0');r(14+i,7+i,37-2*i,1,cream)}
  o(32,22,7,7,'#80324c');o(32,21,6,6,'#ef4a6a');o(32,21,4,4,'#ac2852');
  glint(32,21,gold);r(28,17,3,1,'#ffb49b');d(9,2,cream);glint(4,27,gold);glint(59,33,cream);
  return canvas;
}
const cache=new Map();
export function icon(id,cls=''){
  if(!cache.has(id)){
    const canvas=id.startsWith('npc_')?pet(id):id==='letter'?envelope():
      ['bridge','academy','lantern','growth','shade','globe'].includes(id)?road(id):emblem(id);
    cache.set(id,canvas.toDataURL());
  }
  return '<img class="'+cls+'" src="'+cache.get(id)+'" alt="" draggable="false">';
}
export function setUpRoom(){
  document.querySelector('#speak').insertAdjacentHTML('afterbegin',icon('listen'));
  document.querySelector('#hint').insertAdjacentHTML('afterbegin',icon('light'));
  const canvas=document.getElementById('office');
  let last='';
  const resize=()=>{
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const scale=Math.max(2,Math.min(width,height)/205),w=Math.round(width/scale),h=Math.round(height/scale);
    const tag=w+'x'+h;if(!width||!height||tag===last)return;
    last=tag;
    canvas.width=w;canvas.height=h;
    canvas.getContext('2d').drawImage(room(w,h),0,0);
  };
  resize();new ResizeObserver(resize).observe(canvas);
}

// The office is painted once per viewport. Only Pixelcore animates lights and motion.
function room(w,h){
  const {canvas,c,rect:r,dot:d,oval:o,line:l,glint}=page(w,h);
  let seed=24811;
  const rand=n=>{seed=Math.imul(seed,1664525)+1013904223>>>0;return Math.floor(seed/4294967296*n)};
  const wood=['#321d39','#532942','#814155','#ad5c57','#db8959','#ffd18a'];
  const horizon=Math.round(h*.72), cx=Math.round(w/2), floor=Math.round(h*.8);
  const side=w<h, rad=Math.min(Math.round(w*(side?.33:.19)),Math.round(h*.315));
  function beam(x,y,a,b){
    r(x,y,a,b,wood[0]);r(x+1,y+1,a-2,b-2,wood[2]);
    r(x+1,y+1,a-2,1,wood[4]);r(x+1,y+b-3,a-2,2,wood[1]);r(x+1,y+3,2,b-6,wood[3]);
  }
  function plant(x,y){
    const leaves=['#235060','#356167','#439172','#8caf74','#fda2a5'];
    for(let i=0;i<9;i++)o(x+rand(15)-7,y+rand(7)-9,2,3,leaves[rand(5)]);
    r(x-5,y-5,11,6,wood[0]);r(x-4,y-5,9,5,'#c46154');r(x-5,y-5,11,2,'#ffb472');
  }
  // Mortar, wall blocks and hardwood trim.
  r(0,0,w,h,wood[0]);
  for(let j=0;j<horizon+20;j+=10)for(let x=j%20?-12:0;x<w;x+=24){
    r(x,j,23,9,['#512945','#66334e','#743748','#87465a'][rand(4)]);
    r(x,j,23,1,'#8b4d60');r(x+rand(18),j+rand(6)+1,3,1,'#743748');
  }
  // Rounded window, with a broad sunset, moonlit mountains and distant towers.
  const spring=Math.round(h*.12)+rad;
  o(cx,spring,rad+6,rad+6,wood[0]);r(cx-rad-6,spring,2*rad+13,horizon-spring+6,wood[0]);
  o(cx,spring,rad+4,rad+4,wood[3]);r(cx-rad-4,spring,2*rad+9,horizon-spring+4,wood[3]);
  o(cx,spring,rad+2,rad+2,wood[1]);
  c.save();c.beginPath();
  for(let y=-rad;y<0;y++){
    const b=Math.round(Math.sqrt(rad*rad-y*y));
    c.rect(cx-b,spring+y,b*2+1,1);
  }
  c.rect(cx-rad,spring,rad*2+1,horizon-spring);c.clip();
  const sky=['#25245e','#3b388a','#64448e','#8965b6','#ce719f','#ff968d','#ffb686','#ffd6a1'];
  const top=spring-rad;
  for(let y=top;y<horizon;y++){
    r(cx-rad,y,rad*2+1,1,sky[Math.min(7,Math.floor((y-top)/(horizon-top)*10))]);
  }
  for(let i=0;i<30;i++){const x=cx-rad+rand(2*rad),y=top+rand(rad);if(i%9===0)glint(x,y,cream);else d(x,y,cream)}
  o(cx+Math.floor(rad*.33),spring-Math.floor(rad*.56),7,7,'#ffedaa');
  o(cx+Math.floor(rad*.33)+3,spring-Math.floor(rad*.56)-2,6,6,'#584191');
  for(let j=0;j<3;j++)for(let x=-rad;x<=rad;x++){
    const y=horizon-29+Math.round(Math.sin(x/11+j)*6+Math.sin(x/3.2+j)*2)+j*9;
    r(cx+x,y,1,horizon-y,['#825693','#513c83','#2a305d'][j]);
  }
  for(let x=cx-rad;x<cx+rad;x+=8){
    const y=horizon-rand(16)-11;
    r(x,y,9,horizon-y,'#38305d');
    for(let i=0;i<7;i++)r(x+4-Math.floor(i*.75),y+i-6,1+2*Math.floor(i*.75),1,'#372856');
    r(x+rand(5)+1,y+2,2,3,gold);
  }
  c.restore();
  r(cx-2,top,5,horizon-top,wood[0]);r(cx,top,1,horizon-top,wood[3]);
  r(cx-rad,spring,2*rad+1,4,wood[0]);r(cx-rad,spring+1,2*rad+1,1,wood[4]);
  beam(cx-rad-9,horizon,rad*2+19,7);
  plant(cx-rad+8,horizon-1);plant(cx+rad-6,horizon-1);
  // A wall of pigeonholes, letters, books and copper handles.
  const rack=Math.max(15,cx-rad-13);
  for(const x0 of [0,w-rack]){
    r(x0,0,rack,floor,wood[1]);
    for(let y=18;y<floor;y+=25){
      for(let x=x0+3;x<x0+rack-16;x+=19){
        r(x,y-17,18,22,wood[0]);r(x+1,y-16,16,1,wood[2]);
        const style=rand(4);
        if(style===0){
          for(let i=0;i<3;i++){
            const a=rand(6)+8,b=x+2+i*5;
            r(b,y+3-a,4,a,['#a6435a','#617d91','#964390','#507d70'][rand(4)]);
            r(b,y+5-a,4,1,gold);r(b,y,4,1,wood[4]);
          }
        }else if(style===1){
          r(x+2,y-7,14,10,'#faac68');r(x+2,y-6,14,7,'#ffe5ad');
          l(x+2,y-6,x+9,y-1,wood[3]);l(x+15,y-6,x+9,y-1,wood[3]);o(x+9,y-1,2,2,'#ca4057');
        }else{
          for(let j=0;j<2;j++){
            beam(x,y-15+j*10,18,10);r(x+6,y-12+j*10,6,3,wood[0]);r(x+7,y-12+j*10,4,2,gold);
          }
        }
      }
      beam(x0,y+4,rack,6);
    }
    beam(x0===0?rack-4:x0-3,0,8,floor);
    if(rack>40)plant(x0+rack-15,72);
  }
  // Wooden counter in the foreground.
  r(0,floor,w,h-floor,wood[2]);
  for(let y=floor;y<h;y+=10){
    r(0,y,w,1,wood[0]);r(0,y+1,w,1,wood[3]);
    for(let i=0;i<w/12;i++)r(rand(w),y+rand(6)+2,rand(12)+4,1,rand(2)?wood[1]:wood[3]);
  }
  beam(0,floor-5,w,8);
  for(const x of [12,w-21]){
    for(let i=0;i<3;i++){
      r(x,floor-10-i*4,14,4,wood[0]);r(x+1,floor-9-i*4,12,3,rand(2)?'#b64253':'#87679e');
      r(x+4,floor-9-i*4,9,2,'#ffca88');
    }
  }
  beam(0,5,w,8);
  for(let i=0;i<Math.floor(w/4);i++){
    const x=rand(w),y=rand(13);
    o(x,y,3,rand(3)+1,['#372452','#5d3876','#925197','#42625c'][rand(4)]);
    if(rand(4)===0)for(let j=0;j<4;j++)o(x+rand(3),y+j*3,2,2,['#8d58a0','#b479c0','#eaa0c2','#ffcebf'][j]);
  }
  // Dim the scenery behind the play area and leave a warm pool under each lantern.
  r(0,0,w,h,'#1b133779');
  for(const x of [Math.round(w*.047),Math.round(w*.935)]){
    const y=h*(side?.205:.2);
    for(let j=35;j>0;j-=2)o(x,y,j,j,'#ffa94c0d');
  }
  return canvas;
}
