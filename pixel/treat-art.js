import {drawCompanion} from './companions.js';
import {handAnchors} from './wear-art.js';

// Companions occupy the same 16-pixel grid as the other village animals.
const palette={
  k:'#382040', w:'#fff6db', s:'#efd2b3', p:'#ff98a0', r:'#e13963',
  o:'#f59a46', h:'#ffcd73', t:'#b96347', b:'#87404c', f:'#fff9bb', y:'#ffc64b',
  a:'#13716b', m:'#40c49a', l:'#aff16c', g:'#62ba53', i:'#82e8bf'
};
const mirror=rows=>rows.map(r=>r+[...r].reverse().join(''));
const pets=new Map([
  ['friend-puppy',mirror([
    '.....kkk','..kkkhhw','.kttkhhw','kotbkhww','kotkhhww','kotkhhhw',
    'ktbkkkhw','kbkkkksw','.khppwwk','.kohwwww','..kossws','...kkrhh',
    '...korky','...kwhsk','...kkkkk'
  ])],
  ['friend-hamster',mirror([
    '..kkk...','.khhhkkk','.khpohhw','.kohhhhw','..khhhhw','.kohhhhw',
    '.khkkhww','kwhkkwwb','kwppwwww','kswwwwww','.kswwyyy','..kppktk',
    '..kswyoy','...kppkk','....kk..'
  ])],
  ['friend-turtle',[
    '.........kkk....','........klgk....','.......klgk.....','........kk......',
    '...kkkkkkkkkk...','..klilgagmggak..','.klggggmaimmmak.','.kgkkglkammagak.',
    'klgkkglkggmaagak','kgppgglkmmaagmkk','klllllgkffhhykk.','.kkkkkyyyyhhk...',
    '....kggkkkgglk..','....kkk...kkk...'
  ]]
]);
export function drawPet(ctx,id,x,y,t=0){
  const rows=pets.get(id);
  if(!rows)return drawCompanion(ctx,id,x,y,t);
  const left=Math.round(x)-8,top=Math.round(y)-(rows.length>>1)-(t>0&&Math.sin(t*3.6)>.25?1:0);
  ctx.save();
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;){
      const start=i,tone=row[i++];
      while(row[i]===tone)i++;
      if(tone==='.')continue;
      ctx.fillStyle=palette[tone];
      ctx.fillRect(left+start,top+j,i-start,1);
    }
  });
  ctx.restore();
}

// Paint each icon once at native resolution. Rendering a complete bitmap keeps
// the single-pixel highlights intact when the walker is reduced to map size.
const icons=new Map();
const ink='#422039',cream='#fff3c2',white='#fffdf4',rose='#fc5077',red='#be2859';
const gold='#ffc24c',shell='#f97c3d',toast='#b85232',cocoa='#803c3c',sky='#97dfee';
const drinks=new Map([
  ['drink-americano',['#683336','#9b4729','#c76a35','#fbb361']],
  ['drink-milk',['#cb3b6b','#f85b82','#ff95a4','#ffced3']],
  ['drink-lemon',['#da6825','#ff9728','#ffcf36','#ffef79']]
]);
function paint(ctx,id){
  function box(x,y,w,h,c=ink){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function rim(x,y,w,h,c=ink){box(x,y+1,w,h-2,c);box(x+1,y,w-2,h,c)}
  function disk(x,y,rx,ry,c=ink){
    for(let i=-ry;i<=ry;i++){
      const dx=Math.round(rx*Math.sqrt(1-(i/(ry+.2))**2));
      box(x-dx,y+i,2*dx+1,1,c);
    }
  }
  if(id.startsWith('friend-')){
    ctx.save();ctx.scale(2,2);drawPet(ctx,id,8,8);ctx.restore();
  }else if(drinks.has(id)){
    const [shade,dark,light,shine]=drinks.get(id);
    // Bent stripy straw, clear lid and tapered glass.
    box(11,2,5,8);rim(6,1,10,5);box(7,2,7,3,rose);box(12,3,3,6,rose);
    box(7,2,3,2,white);box(12,5,3,2,white);
    for(let row=0;row<18;row++){
      const x=6+Math.floor((row+2)/6),w=32-2*x,y=11+row;
      box(x,y,w,1);box(x+1,y,w-2,1,shade);
      box(x+1,y,w-4,1,row<6?shine:row<11?light:dark);
      box(x+1,y,1,1,cream);box(x+2,y,1,1,shine);
    }
    box(10,29,12,1);box(10,27,12,2,'#aaabab');box(11,27,9,1,white);
    rim(4,8,24,5);rim(6,7,20,4);box(7,8,18,3,sky);box(5,9,22,3,'#658eae');
    box(5,9,21,2,'#bbf5f8');box(6,9,9,1,white);
    if(id==='drink-americano'){
      for(const [x,y] of [[8,13],[17,14],[12,18]]){
        rim(x,y,6,5,'#9a5847');rim(x,y,5,4,'#ffcd8a');
        box(x+1,y,3,1,white);box(x+1,y+1,1,2,white);box(x+3,y+2,2,2,'#de9252');
      }
      box(20,20,1,1,cream);box(14,24,2,1,shell);
    }else if(id==='drink-milk'){
      disk(16,20,5,5,cream);rim(13,18,7,4,red);rim(14,20,5,3,red);
      box(15,22,3,1,red);box(15,17,3,2,'#229262');box(14,19,2,1,white);
      box(17,20,1,1,gold);box(15,21,1,1,gold);
    }else{
      disk(23,9,6,6);disk(23,9,5,5,gold);disk(23,9,4,4,cream);
      for(const x of [20,24])for(const y of [6,10])rim(x,y,3,3,'#ffb21a');
      box(19,6,1,2,white);box(14,17,2,2,white);box(19,21,1,2,cream);
      box(13,23,1,1,white);
    }
    box(9,14,1,5,white);box(10,21,1,2,white);
  }else if(id==='snack-bread'){
    // Salt roll with folded ends and rock-salt crystals.
    for(const [x,y,w,h] of [[7,18,5,6],[25,18,5,6],[11,16,6,7],[21,16,6,7],[16,15,7,9]]){
      disk(x,y,w,h);disk(x,y,w-1,h-1,toast);disk(x,y-1,w-1,h-2,'#f28b31');
      disk(x-1,y-2,w-2,h-3,gold);disk(x-1,y-3,w-3,h-5,'#ffe99f');
    }
    for(const [x,y] of [[6,17],[11,10],[13,14],[18,11],[19,17],[9,20],[24,14],[26,19],[15,18]]){
      box(x,y+1,2,1,toast);box(x,y,2,1,white);
    }
  }else if(id==='snack-chocolate'){
    rim(6,3,20,22);
    for(const x of [7,13,19])for(const y of [4,10,16]){
      box(x,y,5,5,cocoa);box(x,y,5,1,'#f0a775');box(x,y+1,1,3,'#db7955');
      box(x+1,y+1,3,3,'#aa5744');box(x+1,y+1,2,1,'#c46d4f');
    }
    rim(5,16,22,14);box(6,17,20,12,red);box(6,19,17,8,rose);
    for(let i=0;i<10;i++){
      const y=15+[0,-1,0,1,3,2,1,0,-1,0][i];
      box(6+2*i,y,2,4);box(6+2*i,y+1,2,2,i%2?white:sky);
      box(6+2*i,28,1,1,'#ff94a5');
    }
    box(7,20,2,6,'#ffb4b7');box(11,22,10,2,cream);box(14,20,4,6,cream);
    box(15,21,2,4,gold);box(13,22,6,2,gold);
  }else if(id==='snack-candy'){
    rim(14,16,5,15);box(15,18,3,12,'#be9ec8');box(15,19,1,11,white);
    disk(16,12,11,11);disk(16,12,10,10,red);disk(16,11,10,9,cream);
    const colors=[rose,cream,'#a962df',white,'#31c8c5',cream,rose,white];
    for(let y=-9;y<=9;y++)for(let x=-9;x<=9;x++){
      const r=Math.hypot(x,y);if(r>9.4)continue;
      const spin=Math.atan2(y,x)+r*.54+Math.PI*2;
      box(16+x,11+y,1,1,colors[Math.floor(spin*4/Math.PI)%8]);
    }
    box(11,5,4,1,white);box(9,6,2,2,white);box(8,8,1,2,white);
  }else if(id==='snack-jelly'){
    const parts=[[9,6,4,4],[23,6,4,4],[9,19,5,4],[23,19,5,4],[16,21,8,7],
      [11,26,5,4],[21,26,5,4],[16,11,10,7]];
    for(const [x,y,w,h] of parts)disk(x,y,w,h,'#802153');
    for(const [x,y,w,h] of parts){
      disk(x,y,w-1,h-1,'#da2457');disk(x,y-1,w-1,h-2,rose);
      disk(x-1,y-2,w-2,h-3,'#ff8c9f');box(x-w+2,y-2,2,1,white);
    }
    for(const x of [11,20])box(x,10,2,3);
    rim(13,12,6,4,'#ffc2b0');box(15,12,2,2,red);box(14,14,4,1,red);
    box(12,6,4,1,white);box(11,7,2,1,white);
  }else return false;
  return true;
}

export function drawTreatIcon(ctx,id){
  if(typeof document==='undefined'){
    ctx.save();paint(ctx,id);ctx.restore();
    return;
  }
  if(!icons.has(id)){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=32;
    if(!paint(canvas.getContext('2d'),id))return;
    icons.set(id,canvas);
  }
  ctx.drawImage(icons.get(id),0,0);
}

// Offsets from palm to center. The stick rests in the hand, the bread on it.
const grips={
  'snack-candy':[3,17], 'snack-bread':[15,4],
  'snack-chocolate':[12,7], 'snack-jelly':[11,7]
};
export function drawTreats(ctx,who,variant,pose,outfit){
  if(!outfit?.drink&&!outfit?.snack)return;
  const hands=handAnchors(who,variant,pose);
  // The far hand and the visible hand swap sides when the character turns.
  const back=pose===2;
  for(const [i,slot] of (back?['snack','drink']:['drink','snack']).entries()){
    const id=outfit[slot]?.id;
    if(slot==='drink'?!drinks.has(id):!Object.hasOwn(grips,id))continue;
    const [x,y]=hands[i],dir=i?1:-1;
    const [dx,dy]=grips[id]||[12,8];
    const profile=pose===1||pose===4;
    const shift=profile&&i&&id==='snack-candy'?8:dx;
    ctx.save();
    ctx.translate(x+dir*shift,y-dy);
    // Keep the lemon garnish on the outside of the glass, away from the face.
    ctx.scale(slot==='drink'?1.5*dir:1.5,1.5);
    ctx.translate(-16,-16);
    drawTreatIcon(ctx,id);
    ctx.restore();
  }
}
