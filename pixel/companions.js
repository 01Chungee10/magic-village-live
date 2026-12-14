// Each rune is one pixel. Mirror paired animal features across the muzzle.
const ink={
  k:'#301c42', w:'#fff8e6', s:'#f8d9cc', d:'#cd97b1', p:'#ff96a0', r:'#e64a72',
  b:'#8f4c57', o:'#f48a4a', h:'#ffd183', t:'#c97359', f:'#fff9a4', y:'#ffc54f',
  a:'#203567', n:'#495a99', u:'#3186be', c:'#6fd8ed', i:'#d2fffc', m:'#42d4a3',
  l:'#c4f488', g:'#248278', v:'#7650af', x:'#d193ff', j:'#692856', e:'#b92d60'
};
const animals={
  rabbit:[
    '..kk','..kwk','.kwpwk','.kwpwk','.kwpsk','.kwsskkk','..kwwwww',
    '.kwwwwww','.kwwwwww','kwwwkkww','kwwwkkws','kwppwwwb','.kswwwww',
    '..kdssss','...kkrhy','...ksskk'
  ],
  cat:[
    '.kk','.kok','.khokkkk','.khpohhh','.khoohth','.khhhhth','khohhhhh',
    'khhhkkhh','kohhkkww','koppwwwb','.ktwwwww','..ktssss','...kkmgm','...khhkk'
  ],
  bear:[
    '..kkk','.khhtkkk','khbtthhh','ktbtohhh','.ktohhhh','.khhhhhh',
    'khhhkkhh','kthhkkws','ktppwwbk','kttowwww','.ktttsss','..kbbttt',
    '...kkrhy','...kttkk'
  ],
  fox:[
    '.kk','.kok','.khokk','.khpookk','.khbrooo','.koooooo','khooohoo',
    'kwookkoh','kswwkkwh','.kswwwwk','..ksswww','...ktsss','...kkmgm','...kookk'
  ],
  owl:[
    'kk','kokkk','.ktohkkk','.kooohtt','khowwwwh','kowwwwww',
    'ktwwkkww','ktwwkkwy','ktppwwwo','kbtttwhh','.kbothwo','.kbothhh','..kbbttt','...kyykk'
  ],
  butterfly:[
    '.......k','.kkk..k','kxxvk..k','kxixvk.k','kvxxcvkk','kvcicxvk','.kvvxxky',
    '..kkvvky','.kvxxvko','kvccxxvk','kvcixvk','.kvxvk','..kvk','...k'
  ],
  penguin:[
    '.....kkk','...kknnn','..knnnnn','.knnnnnn','.knwwwwn','.kwwwkkw',
    '.knwwkky','.kappwwo','.kaawwww','knaarkyy','kanwwwww','kakwwwww',
    '.kknwsss','...kaaak','...koyyk','....kkk'
  ]
};
const icons={
  whale:[
    '....c...c','.....c.c','......c','....kkkkk','..kkcccuukk....k','.kciiccccuuk..kc',
    '.kcccccccuuukkuk','kcccccccccuuuuk.','kcccckkcccuuuk..','kcccppcccnuuk...',
    'kwwwwwwwcuuk....','.ksswwwwwwk.....','..kkkkkkkk......'
  ],
  flower:['...jjj','..jwfpj','.jjffpjj','jwfhyyfpj','jffywhppj','jppohoppj','.jjpfpjj','..jpppj','...jjj'],
  leaf:['......gggg','ggg..glmlg','glmg.glmmg','gmmmgmmgg','.ggmmlg','...gglg','....glg','....gmg','....ggg'],
  ribbon:['.jj....jj','jppj..jppj','jpprjjrppj','jrrrhhrrrj','jeejyyjeej','.jjrjjrjj','..jpj.jpj','.jrrj.jrrj','.jjj...jjj'],
  heart:['.jjj..jjj','jpppjjpppj','jpwpppprrj','jppppprrrj','jrpprrrrej','.jrrrrrej','..jrreej','...jeej','....jj'],
  clover:['.ggg.ggg','glmlglmgg','gmmmglmmg','.ggmlmgg','gmmmlmmmg','glmmgmmmg','.ggggggg','....gm','.....gg'],
  cherry:['...gggg','..glggmg','.gg.g.g','..g...g','.jjj..jjj','jpprjjpprj','jwrrjjwrrj','jrrejjrrej','.jjj..jjj'],
  moon:['...jjjj','..jffj','.jfhj','jffyj...f','jfhyj..fff','jhyyoj..f','.jhyyojjj','..jyyyyyj','...jjjjj'],
  palette:['..kkkkk','.khrryhk','khhppylhk','kwwhhhmlhk','khoohhhcck','khhbhkhhuk','.khxhk..k','..kvhhkk','...kkk']
};
function bake(rows,mirror){
  const size=mirror?16:Math.max(...rows.map(row=>row.length));
  const points=[];
  rows.forEach((text,i)=>{
    const row=mirror?text.padEnd(8,'.')+Array.from(text.padEnd(8,'.')).reverse().join(''):text;
    let x=0;
    while(x<row.length){
      const tone=row[x],start=x++;
      while(row[x]===tone)x++;
      if(ink[tone])points.push([start-(size>>1),i-(rows.length>>1),x-start,ink[tone]]);
    }
  });
  return points;
}
const pictures=new Map();
for(const [id,rows] of Object.entries(animals))pictures.set('friend-'+id,bake(rows,true));
for(const [id,rows] of Object.entries(icons))pictures.set(id==='whale'?'friend-whale':'mark-'+id,bake(rows,false));

export function drawCompanion(ctx,id,x,y,t=0){
  const pixels=pictures.get(id);
  if(!pixels)return;
  const xx=Math.round(x),yy=Math.round(y)-(t>0&&Math.sin(t*3.6)>.25?1:0);
  ctx.save();
  for(const [dx,dy,w,c] of pixels){
    ctx.fillStyle=c;
    ctx.fillRect(xx+dx,yy+dy,w,1);
  }
  ctx.restore();
}
