import {drawPet} from './treat-art.js';
import {stamp,frame} from './sprites.js';
// Draw a low stone terrace on the same grid as the character.
const decks=new Map();
function terrace(bright){
  if(decks.has(bright))return decks.get(bright);
  const canvas=document.createElement('canvas');
  canvas.width=112;canvas.height=131;
  const c=canvas.getContext('2d');
  const dot=(x,y,w,h,ink)=>{c.fillStyle=ink;c.fillRect(x,y,w,h)};
  const disk=(cx,cy,rx,ry,ink)=>{
    for(let dy=-ry;dy<=ry;dy++){
      const dx=Math.round(Math.sqrt(1-(dy/(ry+.22))**2)*rx);
      dot(cx-dx,cy+dy,2*dx+1,1,ink);
    }
  };
  const line=bright?'#ffdf80':'#96b8cd';
  const edge=bright?'#ba764f':'#686692';
  disk(56,119,48,10,'#1614366b');
  disk(56,116,46,10,'#261d40');
  disk(56,115,45,10,edge);disk(56,114,45,10,'#594962');
  disk(56,113,46,10,'#2b203e');disk(56,112,45,10,'#8e7194');
  for(let x=16;x<104;x+=10){
    const y=110+Math.floor(10*Math.sqrt(1-((x-56)/48)**2));
    dot(x,y-2,1,4,'#4c3a61');dot(x+1,y-1,1,3,'#b298a3');
  }
  disk(56,109,47,10,'#3b284f');disk(56,108,47,10,edge);disk(56,107,47,10,line);
  disk(56,107,44,9,bright?'#ec9d63':'#615380');
  disk(56,107,43,8,bright?'#ffdd99':'#c2add1');
  disk(56,107,39,7,bright?'#e4965a':'#9a83ae');disk(56,107,38,6,bright?'#ffe8ae':'#c9b9d3');
  disk(56,107,23,5,'#5c385b45');disk(56,107,15,3,'#34214750');
  for(const flip of [false,true]){
    c.save();if(flip){c.translate(113,0);c.scale(-1,1)}
    for(let x=7;x<27;x+=3){
      const y=x>18?118:114;
      dot(x,y-3,3,6,'#29264c');dot(x,y-5-(x%5),2,6,'#2c6062');
      dot(x-1,y-5,2,3,'#5ea47d');dot(x+1,y-4,2,2,'#a8d884');
      dot(x+1,y+1,2,x%4+2,'#266062');
      dot(x+2,y+1,1,x%3+1,'#58ad84');
    }
    for(const [x,y,k] of [[8,111,0],[14,108,1],[17,114,0],[23,115,1]]){
      dot(x-2,y-1,5,2,'#442e56');dot(x-1,y-2,3,4,k?'#ff99ad':'#b4acf8');
      dot(x-2,y-1,5,2,k?'#f87999':'#9181e9');dot(x,y-1,1,1,'#fff6a5');dot(x-1,y-2,1,1,'#fff3ea');
    }
    c.restore();
  }
  decks.set(bright,canvas);
  return canvas;
}
function sparkle(c,x,y,size){
  x=Math.round(x);y=Math.round(y);
  c.fillStyle='#ffe385';c.fillRect(x-1,y-size,2,2*size);c.fillRect(x-size+1,y-1,2*size-2,2);
  c.fillStyle='#ffffda';c.fillRect(x-1,y-1,2,2);
}
export function paint(canvas,images,who,variant,{selected=false,face='front',act='',elapsed=0,time=0,thumb=false,outfit=null}={}){
  const c=canvas.getContext('2d');
  c.imageSmoothingEnabled=false;c.clearRect(0,0,224,262);
  const jump=act==='jump',greet=act==='wave';
  const lift=jump?Math.round(Math.max(0,1-(elapsed/330-1)**2)*28):0;
  const pose=jump?frame.jump:greet?frame.wave:frame[face];
  if(!thumb){
    if(selected){
      const g=c.createRadialGradient(112,144,13,112,144,109);
      g.addColorStop(0,'#fff1ad99');g.addColorStop(1,'#ffdc6400');c.fillStyle=g;c.fillRect(0,0,224,254);
    }
    c.drawImage(terrace(selected),0,0,224,262);
    if(selected){
      for(let i=0;i<9;i++){
        const n=(i*573+time)%2400;
        if(n>2080)continue;
        const x=i%2?19+((i*19)%29):205-((i*17)%29);
        sparkle(c,x,196-(n/2080)*146,Math.round(2+2*Math.sin(n/693)));
      }
    }
  }
  const h=thumb?230:selected?177:156;
  stamp(c,images,who,variant,112,(thumb?247:216)-lift,h,pose,face==='left'&&!act,outfit);
  if(outfit?.friend&&!thumb){
    c.save();c.translate(177,198);c.scale(3,3);
    drawPet(c,outfit.friend.id,0,0,time/1000);
    c.restore();
  }
  if(selected&&!jump&&!thumb){
    const y=11+Math.round(2*Math.sin(time/310));
    for(let i=0;i<5;i++){
      c.fillStyle='#49264b';c.fillRect(98+i*2,y+i*3,28-i*4,6);
      c.fillStyle=i===0?'#fff6b0':'#ffca46';c.fillRect(100+i*2,y+i*3,24-i*4,3);
    }
  }
  if(greet||jump){
    for(let i=0;i<10;i++){
      const angle=(i/10)*Math.PI*2;
      const radius=61+Math.min(42,elapsed*.09);
      sparkle(c,112+Math.cos(angle)*radius,126+Math.sin(angle)*radius,Math.max(1,6-Math.floor(elapsed/150)));
    }
  }
}
