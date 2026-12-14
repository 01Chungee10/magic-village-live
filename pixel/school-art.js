// Small authored sprites on a 24-pixel grid. Navigation and decorations only.
// The cache is shared by all cards. No text, item numbering or answers are painted.
const cache=new Map();
const aliases={
  hourglass:'clock',time:'clock',math:'abacus',growth:'sprout',english:'globe',hanja:'scroll',korean:'book',
  rabbit:'bunny',badge_book:'book',badge_crown:'crown',badge_leaf:'sprout',bud:'flower',bloom:'flower',
  magic_dust:'crystal',gift:'chest',star_yellow:'star',star_rainbow:'star',brush:'scroll',watering:'sprout'
};
export function schoolArt(id) {
  let key=id.replace(/^npc_/,'');
  key=Object.hasOwn(aliases,key)?aliases[key]:key;
  if(cache.has(key))return cache.get(key);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=24;
  const c=canvas.getContext('2d');
  if(!c)return new URL('./assets/star.svg',import.meta.url).href;
  const ink='#412844', cream='#fff1bc',white='#fffaf1', rose='#ed7887', red='#ac405d';
  const gold='#ffca50', copper='#cd733c',mint='#6ce1a1',green='#388666',blue='#8cdaf5',lilac='#bf96e9',plum='#8155ad';
  function r(x,y,w,h,t=ink){c.fillStyle=t;c.fillRect(x,y,w,h)}
  function bead(x,y,w,h,t,a=1){
    r(x+a,y,w-2*a,h,t);r(x,y+a,w,h-2*a,t)
  }
  function fruit(x,y,t){bead(x-2,y-2,5,5,ink);bead(x-1,y-1,3,3,t);r(x-1,y-1,1,1,white)}
  function leaf(x,y,d){r(x,y,4*d,4,green);r(x+2*d,y-2,4*d,3,mint);r(x+d,y,3*d,2,mint)}
  if(['owl','fox','cat','bunny','squirrel'].includes(key)){
    const owl=key==='owl',cat=key==='cat',bunny=key==='bunny';
    const main=owl?'#a26c61':cat?'#b79dee':bunny?'#fff8eb':'#ffae63';
    const under=owl?'#703d51':cat?'#8c69af':bunny?'#edc8c8':'#cc6945';
    for(const s of [0,1]){
      const x=s?14:4;
      if(bunny){bead(x,1,6,13,ink);bead(x+1,2,4,12,main);r(x+2,4,2,7,rose)}
      else{r(s?18:3,3,3,9);r(x-1,5,8,7);r(x,5,6,7,main);r(s?17:5,6,2,4,rose)}
    }
    bead(2,8,20,13,ink,3);bead(1,10,22,9,ink,2);r(8,20,8,2);
    bead(3,8,18,12,under,3);bead(2,10,20,8,main,2);r(4,7,16,7,main);r(8,18,8,3,white);
    for (const x of [7,16]){
      bead(x-4,11,9,8,owl?cream:white,2);r(x-1,12,3,4);r(x-1,12,1,1,white);
      r(x===7?3:18,16,3,1,rose);
      if(!bunny)r(x,9,2,1,under);
    }
    if(owl){r(10,15,4,2,copper);r(11,16,2,2,gold);r(11,8,2,2,cream)}
    else{r(11,16,2,1,ink);r(10,17,1,1);r(13,17,1,1)}
  }else if(key==='letter'||key==='book'){
    if(key==='book'){
      bead(1,6,22,15,ink);r(2,7,20,13,plum);r(3,5,7,2);r(14,5,7,2);
      r(10,19,4,3);
      for (const x of [3,13]){
        r(x,7,8,12,'#f0b574');r(x,6,8,11,cream);r(x+1,6,6,9,white);
        for(const i of [0,3,6])r(x+1,8+i,i===6?4:6,1,'#c68063');
      }
      r(11,6,2,13);r(15,13,2,8,red);r(15,13,1,6,rose)
    }else{
      bead(1,5,22,15,ink);r(2,6,20,13,'#edac65');r(2,6,20,10,cream);
      for(let y=0;y<6;y++){r(2+2*y,6+y,20-4*y,1,white);r(2+2*y,7+y,2,1,copper);r(20-2*y,7+y,2,1,copper)}
      bead(9,10,6,6,red);bead(10,11,4,4,rose);r(11,12,2,2,gold);
    }
  }else if(key==='abacus'){
    bead(2,3,20,19,ink);r(3,4,18,17,copper);r(4,5,16,15,ink);r(4,4,15,1,gold);
    [6,10,14,18].forEach((x,i)=>{r(x,6,1,13,cream);for(let j=0;j<=i;j++){r(x-1,17-3*j,3,2,[mint,rose,blue,gold][i]);r(x-1,17-3*j,1,1,white)}})
  }else if(key==='scroll'){
    bead(4,2,16,19,ink);r(5,3,14,17,cream);r(7,4,10,15,white);
    for(const y of [2,17]){bead(2,y,20,5,ink);r(3,y+1,18,3,copper);r(4,y+1,15,2,gold)}
    r(8,9,8,1,ink);r(9,11,6,1,ink);r(7,13,10,1,ink);r(11,8,2,8,ink)
  }else if(key==='lantern'||key==='clock'){
    bead(5,4,14,16,ink);r(7,5,10,14,copper);
    r(9,1,6,3);r(10,2,4,1,cream);
    for(const y of [3,18]){bead(3,y,18,4,ink);r(5,y+1,14,2,plum);r(6,y+1,12,1,lilac)}
    if(key==='clock'){
      r(7,7,10,11,cream);
      for(let i=0;i<5;i++){r(7+i,7+i,10-2*i,1,blue);r(7+i,17-i,10-2*i,1,gold)}r(11,12,2,2,copper)
    }else{r(8,7,8,11,gold);r(10,7,4,10,cream);r(9,11,6,3,white);r(11,9,2,7,white)}
  }else if(key==='sprout'||key==='flower'||key==='seed'||key==='tree'){
    bead(5,14,14,4,ink);r(6,15,12,2,gold);r(6,17,12,5);r(7,18,10,3,copper);r(7,18,2,2,cream);
    r(11,9,2,6,green);leaf(10,10,-1);leaf(14,9,1);
    if(key==='flower'||key==='tree'){for(const [x,y] of [[9,5],[15,5],[12,3],[12,8]])fruit(x,y,key==='tree'?mint:rose);fruit(12,6,gold)}
    if(key==='seed')fruit(12,11,gold)
  }else if(key==='strawberry'){
    bead(4,6,16,13,ink,2);bead(6,11,12,10,ink,2);r(9,19,6,3,ink);bead(5,7,14,11,red,2);
    bead(7,12,10,8,red,2);r(9,17,6,4,red);bead(5,8,12,9,'#f65362',2);r(8,16,7,3,'#f65362');
    for(let j=0;j<3;j++)for(let i=j;i<5-j;i++)r(7+2*i+(j%2),10+j*3,1,2,cream);
    leaf(11,5,-1);leaf(13,5,1);r(11,2,2,7,green);r(7,9,2,2,white)
  }else if(key==='balance'){
    r(11,3,2,18);r(11,4,1,15,gold);r(5,20,14,2);r(7,19,10,2,copper);r(3,6,18,2);r(4,6,16,1,gold);
    for(const x of [5,19]){for(let i=0;i<6;i++){const a=Math.floor(i/2);r(x-a,8+i,1,1,copper);r(x+a,8+i,1,1,copper)}
    bead(x-4,13,9,5,ink);r(x-3,14,7,2,gold);r(x-3,14,5,1,cream)}
    fruit(12,6,rose)
  }else if(key==='chest'||key==='crown'){
    bead(2,5,20,16,ink,2);bead(3,6,18,14,copper);r(4,7,16,12,red);r(4,7,16,3,rose);r(3,11,18,2,ink);
    for(const x of [5,17])r(x,6,2,14,gold);
    r(3,12,18,1,gold);fruit(12,12,gold);r(12,12,1,2);
    if(key==='crown')for(const x of [6,12,18])fruit(x,5,gold)
  }else if(key==='globe'){
    bead(3,1,18,18,ink,4);bead(4,2,16,16,'#527bc3',4);bead(4,2,14,14,blue,4);
    r(7,4,5,3,mint);r(4,7,6,4,mint);r(8,9,5,3,green);r(9,11,2,5,green);r(15,5,3,6,green);r(14,8,6,3,mint);
    r(12,19,2,3);r(6,21,13,2);r(7,21,10,1,gold);r(7,5,3,2,white)
  }else if(key==='listen'){
    bead(3,6,18,12,ink,4);r(6,5,12,3,plum);r(8,4,8,2,gold);r(6,8,12,10,cream);
    for (const x of [2,16]){bead(x,12,6,9,ink);r(x+1,13,4,7,plum);r(x+1,13,2,6,lilac)}
    r(12,9,1,6,plum);r(13,9,3,2,plum);r(10,14,3,2,plum)
  }else if(key==='crystal'){
    for(let y=0;y<20;y++){
      const w=Math.min(7,1+Math.min(y,19-y));
      r(12-w,2+y,w*2,1,ink);
      if(w>=2){r(13-w,2+y,w-1,1,blue);r(12,2+y,w-1,1,plum)}
    }
    r(10,6,3,10,mint);r(8,8,3,4,white);r(12,5,1,12,cream)
  }else{
    const accent=key==='star_blue'?blue:key==='star_purple'?lilac:key==='heart'?rose:gold;
    const lines=key==='heart'?[0,0,0,0,0,8,10,11,11,11,11,10,10,9,8,7,6,5,4,3,2,1]:[0,1,2,2,3,3,4,4,11,11,10,9,8,7,7,7,8,8,8,9,9];
    for(let y=1;y<lines.length;y++){
       const w=lines[y]; if(w<=0)continue;
       const hole=key==='heart'?Math.max(0,8-y):Math.max(0,(y-16)*2);
       for(const s of [-1,1]){
         r(12+s*hole,y,s*(w-hole),1,ink);
         if(w>hole+1)r(12+s*(hole+(hole?1:0)),y,s*(w-hole-(hole?2:1)),1,y>16?copper:accent);
       }
    }
    r(7,9,4,2,white);r(10,7,2,3,cream)
  }
  const uri=canvas.toDataURL();
  cache.set(key,uri);return uri;
}
