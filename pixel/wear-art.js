// Poses follow sprites.js (front, stride, back, wave, profile, jump).
// Locations are in original sheet pixels, measured from the boots. "Left"
// means screen left before the renderer mirrors the whole pose.
const hands={
 tae:[
  [[-48,-65,50,-65],[-32,-68,43,-85],[-54,-64,53,-64],[-34,-108,38,-61],[0,-59,22,-61],[-48,-111,45,-111]],
  [[-46,-69,46,-69],[1,-75,43,-92],[-47,-68,35,-84],[-33,-117,40,-70],[3,-68,21,-70],[-45,-112,44,-112]],
  [[-49,-78,47,-78],[-18,-82,50,-102],[-48,-78,47,-78],[-32,-131,43,-77],[4,-75,23,-79],[-48,-115,47,-115]]
 ],
 se:[
  [[-40,-67,42,-67],[-35,-67,39,-80],[-41,-68,39,-68],[-32,-104,39,-59],[0,-55,24,-60],[-50,-108,49,-108]],
  [[-40,-71,41,-71],[17,-82,49,-94],[-37,-72,42,-72],[-38,-122,41,-68],[7,-58,26,-62],[-51,-116,52,-116]],
  [[-46,-73,46,-73],[-24,-73,45,-92],[-45,-74,46,-74],[-36,-126,42,-69],[-7,-66,24,-82],[-48,-119,50,-119]]
 ]
};
export function handAnchors(who,variant,pose){
 const [lx,ly,rx,ry]=hands[who][variant][pose];
 return [[lx,ly],[rx,ry]];
}

// A cut line for each pose keeps the print, folds and stitching of the
// base outfit. All coordinates here are measured UP from the soles.
// Within a region a slash starts a second contour, including cut-outs.
const cut=(hair,top,skirt,boots,pin,jewel,bag)=>({hair,top,bottom:skirt,shoes:boots,pin,jewel,bag});
const pointyBoots='-26 28 -4 28 -4 0 -26 0 / 0 28 24 28 24 0 0 0';
const jumpingBoots='-68 0 -68 32 -43 38 -23 25 -24 0 / 22 0 22 25 43 38 68 32 68 0';
const strideBoots='-67 0 -67 24 -36 35 -17 21 -23 0 / 8 0 9 18 28 34 65 31 65 0';
const witchHair='-69 147 -36 165 -17 162 32 128 43 112 61 125 80 95 73 54 54 44 39 62 29 82 20 104 26 117 24 129 13 133 4 132 -3 137 -13 133 -25 126 -24 116 -17 107 -28 89 -41 67 -53 49 -83 56 -73 102 -44 118 -50 126';
const witchTop='-24 106 -11 102 11 102 28 101 41 80 35 70 20 76 15 69 -20 69 -37 72 -43 82';
const witchSkirt='-38 73 -22 86 -2 80 19 84 33 73 57 38 29 27 19 35 -20 35 -34 29 -56 40';
const witchJump='-80 98 -44 121 -55 137 -20 158 37 121 46 108 67 127 86 80 67 42 42 49 16 82 15 99 25 106 25 119 12 125 -1 124 -7 129 -20 126 -26 118 -24 107 -14 99 -27 86 -50 55 -68 55';
const scoutHair='-66 112 -69 188 -16 201 15 196 53 199 70 151 44 132 50 99 24 107 18 115 23 122 20 140 9 142 5 135 -2 136 -7 143 -19 141 -24 123 -16 111 -38 100';
const longBoots='-28 35 25 35 26 0 -28 0';
const scoutTop='-17 115 19 115 29 100 38 82 23 74 -19 75 -33 78 -39 84 -30 95';
const scoutSkirt='-22 81 22 81 41 62 26 45 -26 45 -42 56';
const fairyBoots='-31 31 30 31 30 0 -31 0';
const fairySkirt='-45 73 -13 95 16 94 48 72 55 57 31 30 18 33 0 49 -19 33 -33 30 -55 55';
const cape='-24 103 -14 105 12 105 27 98 39 76 23 69 -20 70 -36 76';
const moonSkirt='-45 57 -26 75 0 86 27 76 46 55 41 42 0 42 -37 42';
const catBoots='-27 34 25 34 24 0 -27 0';
const catSkirt='-44 68 -25 84 30 84 45 68 42 44 -40 44';
const hydrangeaHair='-79 201 74 206 71 161 49 143 61 120 39 95 21 102 32 119 24 140 17 143 7 138 -7 139 -18 146 -25 139 -25 123 -15 116 -34 98 -57 117 -47 141 -70 153';
const frames={
 tae:[
  [
   cut(witchHair,witchTop,witchSkirt,pointyBoots,[36,137],[0,94],[-32,61]),
   cut('-89 107 -35 127 -8 120 34 149 47 126 33 115 16 114 5 116 10 102 -4 88 -52 59 -85 68','-39 73 1 104 17 105 23 95 38 84 30 72 7 70','-66 61 -22 76 14 83 46 54 29 44 -39 36 -63 47',strideBoots,[-32,111],[20,90],[-26,57]),
   cut('-81 97 -64 127 -33 115 -15 105 0 113 19 108 32 111 34 120 69 131 76 77 60 57 44 66 6 51 -38 61 -55 54 -81 70','-52 72 -44 78 -33 67 -39 62 / 38 72 48 75 53 68 41 63','-55 39 -39 67 0 59 39 69 57 41 43 30 -39 30',pointyBoots,[-39,108],null,[35,65]),
   cut(witchHair,'-43 89 -29 105 -20 104 16 104 40 80 32 75 -18 72 -36 78',witchSkirt,pointyBoots,[36,138],[0,95],[-32,61]),
   cut('-72 104 -34 126 -5 128 33 151 39 129 25 114 7 102 -2 87 -41 44 -63 63','-21 76 -9 103 10 109 24 99 31 70 20 68 -8 64','-39 42 -17 71 22 78 42 53 27 34 -22 32',pointyBoots,[-25,112],[18,91],[-21,56]),
   cut(witchJump,'-37 100 -17 101 14 102 37 101 31 87 16 77 -28 77','-54 62 -15 79 17 80 55 62 36 41 0 33 -43 41',jumpingBoots,[38,129],[0,86],[-37,66])
  ],[
   cut(scoutHair,scoutTop,scoutSkirt,longBoots,[-33,149],[0,92],[-29,70]),
   cut('-88 91 -88 142 -78 201 6 206 58 170 46 131 28 140 17 127 -3 125 4 108 -44 101 -66 95','-13 85 -5 111 17 119 40 95 20 75 -8 76','-47 55 -31 77 11 86 43 65 36 46 -12 42 -45 49',strideBoots,[-27,149],[13,99],[-28,67]),
   cut('-59 139 -38 204 44 210 76 157 42 122 13 119 9 106 -20 110 -33 133','-39 84 -18 110 19 109 38 87 19 72 -26 77','-39 52 -23 81 17 84 44 65 29 43 -32 47',longBoots,[23,151],null,[26,70]),
   cut(scoutHair,'-38 95 -14 115 17 115 39 84 20 75 -20 77',scoutSkirt,longBoots,[-33,147],[0,92],[-29,70]),
   cut('-84 99 -83 145 -57 203 24 203 51 166 44 134 34 146 19 133 -7 132 3 112 -38 109 -69 103','-14 80 -13 109 11 119 29 100 28 82 0 77','-38 58 -16 86 23 84 38 59 17 49 -28 50',longBoots,[-32,157],[17,98],[-21,69]),
   cut('-67 130 -42 184 44 195 65 132 43 116 19 106 23 128 10 135 -7 131 -18 136 -25 118 -20 106 -43 116','-41 104 -17 103 14 103 38 104 23 73 -21 73','-40 54 -20 75 21 74 41 56 27 44 -29 42',jumpingBoots,[-32,143],[0,86],[-29,64])
  ],[
   cut('-76 111 -47 131 -51 158 -18 177 26 174 49 151 40 132 83 103 80 55 45 54 24 103 14 116 23 126 18 146 8 141 -5 140 -19 145 -25 133 -18 118 -33 108 -58 55 -82 57','-33 110 -13 118 16 118 31 107 25 96 6 87 -31 94',fairySkirt,fairyBoots,[-38,151],[0,102],[-30,73]),
   cut('-83 74 -89 108 -51 121 -37 140 -52 168 -5 189 61 185 61 145 36 163 16 147 -10 145 0 123 -14 88 -59 51 -93 73','-23 89 -2 124 13 122 29 105 16 88 -10 80','-58 64 -16 88 13 96 54 71 30 42 -35 39',strideBoots,[-29,142],[14,106],[-20,70]),
   cut('-48 120 -49 180 -24 202 45 190 43 127 24 105 32 85 18 78 22 64 1 52 -18 59 -30 71 -27 79 -34 88 -25 108 / -73 84 -63 98 -43 97 -49 78 -48 63 -64 68 / 48 100 68 99 76 81 59 69 48 72','-28 88 27 88 29 80 -26 80',fairySkirt,fairyBoots,[25,151],null,[30,73]),
   cut('-71 108 -42 142 -48 162 5 175 46 161 42 128 81 109 85 57 44 62 14 119 23 132 20 148 -4 141 -16 148 -25 138 -19 117 -34 107 -54 53 -77 74','-31 111 -19 119 17 117 28 104 13 90 -21 90',fairySkirt,fairyBoots,[37,153],[0,102],[-30,73]),
   cut('-80 107 -62 159 -15 184 49 188 55 146 27 158 15 144 1 135 2 116 -16 90 -59 46 -87 54','-11 104 2 125 18 120 27 95 18 83 -4 86','-51 53 -14 89 17 94 44 73 27 46 -29 39',fairyBoots,[-25,148],[16,106],[-21,71]),
   cut('-79 32 -85 99 -45 126 -47 139 -12 149 37 144 55 118 87 86 80 37 33 42 19 83 24 107 15 127 -13 120 -18 127 -28 108 -20 89 -44 32','-26 91 25 91 23 70 -16 68','-51 47 -19 72 20 76 52 52 19 28 -34 30',jumpingBoots,[-37,136],[0,78],[-35,55])
  ]
 ],
 se:[
  [
   cut('-93 111 -54 133 -53 158 35 133 89 119 90 52 38 45 27 95 17 109 23 125 10 132 -2 131 -16 137 -24 122 -15 108 -42 40 -93 44',cape,moonSkirt,pointyBoots,[-39,132],[0,91],[-29,64]),
   cut('-91 103 -83 132 -43 123 -14 133 25 145 37 134 14 117 9 108 -25 79 -54 58 -91 68','-25 77 -5 106 14 105 37 84 26 70 -10 66','-56 59 -16 80 16 82 45 59 36 42 -30 41',strideBoots,[-30,112],[14,90],[-25,57]),
   cut('-87 88 -60 131 -32 119 40 114 69 125 88 76 54 49 33 71 16 96 -30 91 -55 47 -84 63',cape,moonSkirt,pointyBoots,[37,109],null,[28,63]),
   cut('-83 109 -55 141 -37 156 23 137 55 129 82 86 58 49 42 56 14 109 28 122 15 135 -21 138 -23 120 -17 109 -43 48 -86 65',cape,moonSkirt,pointyBoots,[39,126],[0,92],[-29,67]),
   cut('-74 116 -40 131 5 133 34 142 32 126 14 112 -1 99 -23 70 -51 42 -74 56','-25 79 -6 104 12 108 28 94 29 73 -14 65','-37 55 -14 73 18 77 40 51 23 41 -27 44',pointyBoots,[-26,115],[17,94],[-20,61]),
   cut('-85 91 -64 113 -29 141 24 125 70 121 84 36 41 42 18 98 22 112 0 121 -22 123 -26 105 -19 95 -43 43 -84 39','-40 93 -15 93 16 94 35 97 27 70 -18 72','-49 55 -18 70 16 72 46 56 32 42 -39 38',jumpingBoots,[-37,129],[0,84],[-32,62])
  ],[
   cut('-70 80 -48 119 -37 128 -21 174 15 174 43 132 71 80 51 83 23 111 18 120 23 135 16 145 10 141 -3 143 -15 151 -23 136 -20 122 -27 106 -51 82','-20 118 20 118 43 82 26 71 -25 71 -38 85',catSkirt,catBoots,[36,149],[0,92],[23,66]),
   cut('-76 84 -56 120 -9 122 -44 83 / 13 130 19 165 40 176 65 151 40 154 31 131 39 118 18 114','-31 91 -3 120 22 119 51 100 42 79 15 76 -32 75','-54 63 -19 84 27 84 46 57 25 45 -30 42',strideBoots,[-42,112],[18,100],[-26,66]),
   cut('-66 85 -46 120 -24 119 -49 76 / 33 120 50 119 75 83 54 79','-47 98 -21 122 27 118 50 87 20 71 -39 74',catSkirt,catBoots,[45,116],null,[-30,70]),
   cut('-69 86 -39 125 -21 174 16 174 42 133 72 72 52 78 27 107 15 115 23 135 15 145 -9 142 -18 151 -23 138 -19 119 -34 97 -54 78','-46 111 -31 117 -18 119 17 116 41 80 20 73 -26 76',catSkirt,catBoots,[36,149],[0,94],[23,66]),
   cut('-54 81 -42 117 -11 125 -32 81 / 18 118 4 130 22 171 49 150 26 154 21 139 31 120','-30 84 -9 118 11 119 31 91 25 69 -19 75','-44 60 -18 80 27 79 39 55 21 45 -37 50',catBoots,[-29,116],[16,99],[-26,71]),
   cut('-76 80 -47 121 -18 161 19 158 46 117 74 69 49 71 18 114 22 130 6 135 -9 132 -18 141 -24 120 -18 106 -44 68','-51 107 -41 116 -26 103 25 103 40 115 51 106 24 67 -22 69','-48 60 -24 76 20 77 48 53 23 41 -38 42',jumpingBoots,[36,138],[0,86],[23,63])
  ],[
   cut(hydrangeaHair,'-38 110 -13 116 17 116 38 108 31 86 -30 86',fairySkirt,pointyBoots,[33,156],[0,100],[-30,73]),
   cut('-78 195 33 206 49 150 31 156 20 143 -8 129 0 111 -23 101 -43 131 -47 143','-24 113 -1 120 19 105 27 90 -14 78','-57 62 -27 83 20 89 44 58 16 39 -53 31',strideBoots,[-26,157],[15,97],[-28,68]),
   cut('-81 202 77 208 61 146 40 139 16 113 -15 115 -52 142 -67 151','-10 98 0 95 11 98 9 94 -9 94',fairySkirt,pointyBoots,[-33,159],null,[28,71]),
   cut(hydrangeaHair,'-31 110 -17 117 17 117 32 105 21 88 -23 87',fairySkirt,pointyBoots,[34,157],[0,100],[-31,74]),
   cut('-70 194 25 210 49 150 27 152 14 138 -2 139 -10 113 -26 107 -45 136 -69 160','-16 109 0 118 20 106 26 88 -10 84','-47 59 -25 86 22 92 41 60 27 42 -42 42',pointyBoots,[-21,158],[16,100],[-24,68]),
   cut('-73 172 -39 184 37 184 65 171 54 126 38 105 31 114 20 121 9 130 -7 130 -15 136 -24 123 -23 112 -37 107 -63 135','-28 94 -16 103 18 104 32 91 16 72 -25 75','-58 57 -17 76 18 80 61 53 24 40 -34 38',jumpingBoots,[39,150],[0,84],[-35,62])
  ]
 ]
};

// Dye ramps share colors with the thumbnail patterns. Neutral highlights
// and dark contours come from the original artwork, not the mask.
const dyes={
 mint:['#164756','#138c83','#2bd7aa','#8bf6c7','#d2ffec'],
 berry:['#691635','#b51240','#ed2448','#ff8191','#ffd9c9'],
 night:['#171433','#202657','#344188','#5a73c8','#adb9ff'],
 denim:['#1b274c','#1f457c','#3476b9','#74b6ec','#cbe6ff'],
 peach:['#752e38','#d25c5a','#ff9679','#ffc294','#ffe8c5'],
 violet:['#392055','#6533a3','#9148e0','#c794fb','#eacfff'],
 honey:['#762f29','#bd6025','#f2a02f','#ffda62','#fff1aa'],
 cherry:['#54143d','#9c114e','#e52662','#ff6690','#ffcccb'],
 ocean:['#122b5c','#00548a','#008fc5','#42d4df','#a6fff1'],
 red:['#66112e','#b81638','#ff203c','#ff6476','#ffbda5'],
 sky:['#1d3673','#1e6db3','#3fb8f7','#8debff','#dcfffc'],
 gold:['#7c401e','#c37520','#f6b12c','#ffdf56','#fff2b2'],
 pink:['#761f51','#b52b68','#ed5188','#ff9fba','#ffdee8']
};
function makeRamp(name){
 const values=['#311b36',...dyes[name],'#fffbed'].map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)));
 return Array.from({length:256},(_,i)=>{
  const f=i*6/256,k=Math.floor(f);
  return values[k].map((v,j)=>Math.round(v+(values[k+1][j]-v)*(f-k)));
 });
}
// Draw a lock once per hair style. The left lock mirrors the right one.
// These curves taper into the ends so the new hair keeps the softly inked
// edges of the sprites. All details are cached with the native pose.
const strands=new Map();
function lock(style){
 if(strands.has(style))return strands.get(style);
 const canvas=document.createElement('canvas');canvas.width=62;canvas.height=76;
 const c=canvas.getContext('2d');
 c.translate(12,3);c.lineCap=c.lineJoin='round';
 const [shade,dark,base,light,shine]=dyes[style];
 function line(d,color,width=1){
  c.lineWidth=width;c.strokeStyle=color;c.stroke(new Path2D(d));
 }
 function shape(path,color,border=ink,width=1.6){
  const d=new Path2D(path);
  c.fillStyle=color;c.fill(d);
  c.strokeStyle=border;c.lineWidth=width;c.stroke(d);
 }
 if(style==='honey'){
  // Interleaved, tapering plaits with a loose brush of hair at the end.
  c.rotate(-.42);
  shape('M-3 49 Q-12 62 2 70 Q0 65 6 63 Q10 59 3 49Z',base);
  line('M0 54 Q-6 60 0 65',light,3);
  for(let i=7;i>=0;i--){
   c.save();c.translate(0,6*i);c.scale((i%2?-1:1)*(1-i*.045),1);
   shape('M-6 0 Q4 0 9 8 Q10 13 4 17 Q4 14 -6 11 Q-11 8 -6 0Z',dark,shade);
   shape('M-7 1 Q2 2 7 8 Q8 12 5 13 Q1 10 -4 9 Q-9 8 -7 1Z',base,shade,1);
   line('M-6 4 Q1 5 4 9',light,3);line('M-5 4 L-1 5',shine,1.4);
   c.restore();
  }
  shape('M-5 50 Q-1 53 5 50 L5 54 Q0 57 -5 54Z',shade);
  line('M-3 52 L1 53',light,1.3);
 }else if(style==='cherry'){
  // A curling ribbon of hair. Its shaded undersides sit behind each turn.
  shape('M-4 6 Q4 -2 15 3 Q39 15 20 35 Q9 44 22 49 Q31 52 34 43 Q42 65 18 65 Q-3 62 2 44 Q4 35 12 31 Q23 23 12 18 L-3 14Z',dark);
  shape('M0 4 Q18 -4 26 14 Q31 28 12 39 Q4 44 10 56 Q-6 48 4 35 Q18 22 10 18 Q3 14 0 4Z',base,shade);
  shape('M13 39 Q18 32 23 32 Q33 32 34 44 Q22 40 20 47 Q16 52 25 60 Q9 57 9 50 Q8 43 13 39Z',base,shade);
  line('M9 5 Q28 13 19 27',light,3.5);
  line('M13 8 L18 13 M20 16 L21 18',shine,2);
  line('M15 48 Q15 39 25 37',light,3);line('M17 42 L19 40',shine,2);
  line('M3 48 Q2 42 7 38 M11 33 Q17 28 17 22',dark,1.6);
  line('M31 54 Q26 58 23 56',light,2);
 }else{
  // Long ocean waves, ending in two fine points.
  shape('M-3 4 Q3 -4 16 3 C44 20 11 34 25 44 Q35 52 45 37 Q44 65 24 59 Q7 54 8 38 Q-4 64 21 69 C0 74 -13 51 0 30 Q10 16 -3 4Z',dark);
  shape('M1 4 Q21 -2 26 17 C30 28 8 50 34 52 C20 64 2 49 10 31 Q15 20 1 4Z',base,shade);
  line('M8 5 Q24 10 21 23 Q20 28 17 31',light,4);
  line('M12 7 L18 12 M20 15 L21 18',shine,2);
  line('M5 31 C-2 42 -5 56 6 62 M17 40 Q17 51 24 53',light,2.5);
  line('M16 10 Q24 21 15 28 M8 19 Q10 25 1 40',base,1.4);
  line('M31 55 Q39 56 42 48',light,1.7);
 }
 strands.set(style,canvas);
 return canvas;
}
function hairstyle(c,style,who,v,p){
 const profile=p===1||p===4,wave=p===3,jump=p===5,back=p===2;
 const width=who==='tae'?[35,34,37][v]:[40,36,39][v];
 const height=who==='tae'?[121,143,143][v]:[121,133,144][v];
 const strand=lock(style);
 for(const dir of profile?[-1]:[-1,1]){
  const lifted=jump||(wave&&dir<0);
  const x=profile?width-11:back?width-12:lifted?width+5:width;
  const y=jump?(v===0?height-7:height-14):back?height-4:height;
  const scale=profile ? .83 : v===1 ? .77 : .86;
  c.save();
  // Keep sleeves and fingertips in front of the hair for every gesture.
  const [hx,hy]=handAnchors(who,v,p)[dir<0?0:1];
  const mask=new Path2D();
  mask.rect(-112,-215,224,225);
  mask.moveTo(hx+12,hy);mask.arc(hx,hy,12,0,Math.PI*2);
  c.clip(mask,'evenodd');
  if(lifted){
   const arm=new Path2D();arm.rect(-112,-215,224,225);
   arm.moveTo(hx-dir*6,hy-5);arm.lineTo(hx+dir*9,hy+5);
   arm.lineTo(dir*23,hy+40);arm.lineTo(dir*8,hy+31);arm.closePath();
   c.clip(arm,'evenodd');
  }
  c.translate(dir*x,-y);c.scale(dir*scale,scale);
  c.rotate(profile ? -.19 : lifted ? -.23 : -.12);
  c.drawImage(strand,-12,-3);
  c.restore();
 }
}
function stitch(c,path,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(path));
}
function ornament(c,x,y,style){
 const {disk,box,glint}=brush(c);
 switch(style){
  case 'mint':
   disk(x-2,y-1,2,4,'#165858');disk(x+2,y-1,2,4,'#165858');
   disk(x-2,y-2,1,2,cream);disk(x+2,y-2,1,2,white);
   box(x-1,y+1,2,4,cream);break;
  case 'berry':
   disk(x,y,4,4,plum);disk(x,y-1,3,3,coral);
   box(x-3,y-4,7,2,mint);box(x-2,y-2,2,2,white);box(x+1,y,1,1,cream);break;
  case 'denim':
   disk(x,y,2,2,brown);disk(x,y,1,1,straw);box(x,y-1,1,1,white);break;
  case 'peach':
   for(const [dx,dy] of [[-2,0],[2,0],[0,2],[0,-2]])disk(x+dx,y+dy,2,2,cream);
   disk(x,y,1,1,coral);break;
  default:
   disk(x,y,1,4,straw);disk(x,y,4,1,straw);glint(x,y);
 }
}
function embroidery(c,style,slot,frame,v,p,who){
 const front=p===0||p===3,profile=p===1||p===4,jump=p===5;
 if(slot===1){
  // A pointed leaf collar, scalloped strawberry collar or star piping.
  const [x,y]=frame.jewel||[0,96];
  c.save();c.translate(x,-y);
  const path=style==='berry'?'M-25 -6 Q-23 6 -13 0 Q-8 10 0 3 Q8 10 13 0 Q23 6 25 -6':
   style==='mint'?'M-24 -7 L-13 5 L-5 0 L0 5 L5 0 L13 5 L24 -7':'M-26 -4 Q0 13 26 -4';
  stitch(c,path,dyes[style][0],4);stitch(c,path,style==='night'?straw:cream,2);
  for(const side of profile?[-1]:[-1,1])ornament(c,side*17,2,style);
  c.restore();
 }else if(slot===2){
  const h=(who==='tae'?[42,52,50]:[49,54,52])[v]+(jump?1:0);
  c.save();c.translate(profile?-3:0,-h);
  const arc='M-56 -10 Q-29 3 0 0 Q29 3 56 -10';
  if(style==='denim'){
   // Double stitched seam and brass studs.
   stitch(c,arc,'#19325c',4);c.setLineDash([4,2]);stitch(c,arc,'#ffdb98',1.6);
   c.translate(0,-5);stitch(c,arc,'#f8e9be',1.5);c.setLineDash([]);
   for(const x of [-22,0,22])ornament(c,x,-5,style);
  }else if(style==='peach'){
   const scallops='M-48 -6 Q-43 5 -36 -4 Q-30 7 -24 -2 Q-19 8 -12 0 Q-6 10 0 0 Q6 10 12 0 Q19 8 24 -2 Q30 7 36 -4 Q43 5 48 -6';
   stitch(c,scallops,'#ce6259',5);stitch(c,scallops,cream,3);
   for(const x of [-25,0,25])ornament(c,x,-7,style);
  }else{
   stitch(c,arc,dyes.violet[0],4);stitch(c,arc,straw,2);
   for(const x of [-36,-18,0,18,36])ornament(c,x,-7-Math.floor(x*x/330),style);
  }
  c.restore();
 }else if(slot===3){
  const centers=front||p===2?[-12,10]:profile&&p===4?[0]:jump?[-44,42]:[-39,26];
  for(const x of centers){
   c.save();c.translate(x,front||p===2||p===4?-13:-16);
   if(jump||p===1)c.rotate(x<0 ? .68 : -.68);
   if(style==='red'){
    stitch(c,'M-12 0 Q0 4 12 0',cream,3);
    const {disk}=brush(c);disk(-3,-2,4,3,plum);disk(3,-2,4,3,plum);
    disk(-3,-3,3,2,coral);disk(3,-3,3,2,coral);disk(0,-2,2,2,straw);
   }else if(style==='sky'){
    stitch(c,'M-11 -6 Q0 -2 11 -6 M-11 0 Q0 4 11 0',white,2.5);
    stitch(c,'M-5 -7 L5 2 M5 -7 L-5 2',mint,1.5);
   }else{
    stitch(c,'M-9 -5 L0 3 L9 -5',brass,3);ornament(c,0,0,'gold');
   }
   c.restore();
  }
 }
}

const swatches=new Map();
const dyeSlots=['hair','top','bottom','shoes'];
const priority=[1,2,0,3];
const raisedSleevePriority=[0,1,2,3];
const patches=new Map();
function cloth(who,variant,pose,outfit,source){
 const frame=frames[who][variant][pose];
 const colors=dyeSlots.map(slot=>outfit[slot]?.id?.split('-')[1]);
 if(!colors.some(Boolean))return;
 const key=[who,variant,pose,...colors].join('/');
 if(patches.has(key))return patches.get(key);
 const {image,sx,sy,w,h,origin,foot}=source;
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 c.drawImage(image,sx,sy,w,h,0,0,w,h);
 const patch=c.getImageData(0,0,w,h),pixels=patch.data;
 c.clearRect(0,0,w,h);
 c.save();c.translate(origin-sx,foot-sy);c.scale(1,-1);
 const ramps=[],regions=[];
 const sleevesRaised=who==='se'&&variant===1&&(pose===3||pose===5);
 const drawOrder=sleevesRaised?raisedSleevePriority:priority;
 drawOrder.forEach(k=>{
  const name=colors[k];
  c.fillStyle='rgb('+(32+k*64)+',0,0)';
  regions[k]=new Path2D('M'+frame[dyeSlots[k]].split('/').join('Z M')+'Z');
  c.fill(regions[k]);
  if(!name||!Object.hasOwn(dyes,name))return;
  if(!swatches.has(name))swatches.set(name,makeRamp(name));
  ramps[k]=swatches.get(name);
 });
 c.restore();
 const mask=c.getImageData(0,0,w,h).data;
 // The same shade falls on dark curls, light braids and white lace at
 // different intensities. Offset each costume's midtone into the dye ramp.
 const shift=who==='tae'?
  [[46,-14,-45,20],[18,7,11,41],[-29,-54,-56,0]][variant]:
  [[40,-30,-30,19],[-52,-11,-19,34],[-45,-54,-50,-60]][variant];
 for(let i=0;i<pixels.length;i+=4){
  const k=mask[i]>>6, ramp=ramps[k];
  if(!ramp||mask[i+3]<128||pixels[i+3]<120){pixels[i+3]=0;continue;}
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
  const luminance=(r*3+g*5+b*2)/10;
  const skin=r>204&&g>=132&&r-g<75&&g>b+5&&b>=111;
  const trim=r>203&&g>130&&g-b>53;
  const wing=k===0&&variant===2&&(who==='tae'?g>=r-15:g>=r+5);
  // Leave cheeks, fingertips, brass buckles, fine ink and glints alone.
  if(wing||((k===0||k===3)&&skin)||(who==='se'&&k!==3&&r>b+18)||(k!==3&&trim)||luminance<47||luminance>250){
   pixels[i+3]=0;continue;
  }
  const value=Math.round(luminance+shift[k]);
  const tint=ramp[Math.max(9,Math.min(247,value))];
  pixels[i]=tint[0];pixels[i+1]=tint[1];pixels[i+2]=tint[2];
 }
 c.putImageData(patch,0,0);
 c.save();c.translate(origin-sx,foot-sy);
 // Embroidery only touches already-dyed cloth, never skin or background.
 for(const k of [1,2,3])if(ramps[k]){
  c.save();c.scale(1,-1);c.clip(regions[k]);c.scale(1,-1);
  c.globalCompositeOperation='source-atop';
  embroidery(c,colors[k],k,frame,variant,pose,who);
  c.restore();
 }
 if(ramps[0])hairstyle(c,colors[0],who,variant,pose);
 c.restore();
 // Bound memory when trying on many combinations. No readback from the
 // moving scene and no pixel loop once a pose has been prepared.
 if(patches.size>=32)patches.delete(patches.keys().next().value);
 patches.set(key,canvas);
 return canvas;
}

// Composite the small pieces as bitmaps. Single-pixel lines would vanish
// if each rectangle were transformed independently at walking scale.
const pieces=new Map();
function piece(c,id,x,y,size,angle=0,flip=false){
 const [slot,style]=id.split('-');
 const render=ctx=>{
  if(slot==='necklace')charm(ctx,style);
  else if(slot==='gloves')mitten(ctx,dyes[style]);
  else drawWearIcon(ctx,id);
 };
 c.save();c.translate(x,y);
 if(angle)c.rotate(angle);
 if(flip)c.scale(-1,1);
 if(typeof document==='undefined'){
  c.scale(size/32,size/32);c.translate(-16,-16);render(c);
 }else{
  if(!pieces.has(id)){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
   render(canvas.getContext('2d'));pieces.set(id,canvas);
  }
  c.drawImage(pieces.get(id),-size/2,-size/2,size,size);
 }
 c.restore();
}
function cord(c,x,y,ex,ey){
 const n=Math.max(Math.abs(ex-x),Math.abs(ey-y));
 const {box}=brush(c);
 for(const [w,color] of [[5,ink],[3,brass],[1,cream]]){
  for(let i=0;i<=n;i+=1){
   const px=Math.round(x+(ex-x)*i/n),py=Math.round(y+(ey-y)*i/n);
   box(px-(w>>1),py-(w>>1),w,w,color);
  }
 }
}
export function drawWear(c,who,variant,pose,outfit,source){
 if(!outfit)return;
 if(source&&typeof document!=='undefined'){
  const layer=cloth(who,variant,pose,outfit,source);
  if(layer)c.drawImage(layer,source.sx-source.origin,source.sy-source.foot);
 }
 const {pin,jewel,bag:hip}=frames[who][variant][pose];
 const profile=pose===1||pose===4;
 if(outfit.bag){
  const [x,y]=hip;
  cord(c,x,-y,profile?3:x<0?18:-18,-(jewel?.[1]||92)-10);
  piece(c,outfit.bag.id,x,-y,profile?35:39);
 }
 if(outfit.necklace&&jewel){
  const [x,y]=jewel;
  const {disk}=brush(c);
  for(const dir of profile?[-1]:[-1,1]){
   for(let i=1;i<=5;i++){
    const dx=x+i*dir*3,dy=-y-Math.ceil(i**1.5);
    disk(dx,dy,2,2);disk(dx,dy,1,1,i%2?straw:cream);
   }
  }
  piece(c,outfit.necklace.id,x,-y+2,profile?28:36);
 }
 if(outfit.hairpin){
  const right=pin[0]>0;
  piece(c,outfit.hairpin.id,pin[0],-pin[1],35,right ? .22 : -.22,right);
 }
 if(outfit.gloves){
  handAnchors(who,variant,pose).forEach(([x,y],i)=>{
   if(profile&&i===1&&pose===4)return;
   if(pose===1&&!i&&variant===2)return;
   const dir=i?1:-1;
   const angle=pose===5?dir*.89:pose===3&&!i?-.36:profile?(i?1.37:2.91):dir*2.22;
   piece(c,outfit.gloves.id,x,y,23,angle,i===1);
  });
 }
}

// Small matching pieces are pixel art at 32 px. Shared shapes keep the
// clasp, hair clips, mittens and pendants recognizable at both sizes.
const ink='#422039',white='#fffcef',cream='#fff0c4',straw='#ffcb51',brass='#be642d';
const ruby='#ed255c',coral='#ff7295',plum='#892249',mint='#29bca4',brown='#874039';
function brush(c){
 function box(x,y,w,h,color=ink){
  c.fillStyle=color;c.fillRect(x,y,w,h);
 }
 function disk(x,y,rx,ry,color=ink){
  for(let j=-ry;j<=ry;j++){
   const t=Math.round(Math.sqrt(1-(j/(ry+.15))**2)*rx);
   box(x-t,y+j,t*2+1,1,color);
  }
 }
 function rim(x,y,w,h,color=ink){
  box(x,y+1,w,h-2,color);box(x+1,y,w-2,h,color);
 }
 function gem(x,y,color){
  disk(x,y,3,3);disk(x,y,2,2,straw);disk(x,y,1,1,color);box(x-1,y-1,1,1,white);
 }
 function glint(x,y){
  box(x,y-2,1,5,cream);box(x-2,y,5,1,cream);box(x,y,1,1,white);
 }
 function both(draw){
  draw();c.save();c.translate(32,0);c.scale(-1,1);draw();c.restore();
 }
 return {box,disk,rim,gem,glint,both};
}
function shirt(c,[shadow,dark,base,light,shine]){
 const {box,rim,both,gem}=brush(c);
 both(()=>{
  rim(7,6,8,5);rim(4,8,10,5);rim(3,10,11,6);rim(2,13,11,6);
  rim(4,16,8,5);box(9,8,7,17);rim(8,22,12,6);
  rim(7,7,8,5,base);rim(5,9,10,5,base);rim(4,11,9,6,base);rim(3,14,7,4,dark);
  box(5,11,3,4,light);box(6,10,4,2,light);box(6,11,2,1,shine);
  box(5,17,5,3,cream);box(6,18,3,1,straw);box(10,11,6,14,base);
  box(10,15,2,9,dark);box(11,18,3,3,dark);box(10,19,1,5,shadow);
  box(9,24,7,3,dark);box(10,24,6,2,light);box(10,25,6,1,cream);
  rim(10,4,7,6);rim(11,5,6,5,white);rim(12,6,5,6,cream);
  box(13,7,3,2,dark);box(14,8,3,2,shadow);
 });
 box(15,13,2,13,dark);gem(16,13,ruby);
 for(const y of [18,21])box(15,y,2,2,straw);
}
function skirt(c,[shadow,dark,base,light,shine]){
 const {box,rim,glint}=brush(c);
 for(let y=0;y<17;y++){
  const x=9-Math.floor((y+1)*.4),w=32-2*x;
  box(x,10+y,w,1);box(x+1,10+y,w-2,1,y<3?dark:base);
  for(const k of [1,2,3]){
   const p=x+Math.round(w*k/4);
   box(p,10+y,2,1,dark);box(p+1,10+y,1,1,shadow);
   box(p-1,10+y,1,1,light);
  }
  if(y>2&&y<13)box(x+1,10+y,1,1,light);
  if(y===13||y===14)box(x+1,10+y,w-2,1,y===13?cream:shine);
 }
 rim(8,5,16,7);box(9,6,14,5,dark);box(9,6,14,1,light);
 box(10,8,12,1,straw);rim(13,7,6,4,cream);box(14,8,4,2,brass);
 for(let i=3;i<29;i+=4){rim(i,25,4,4);box(i+1,25,2,3,light);box(i+1,26,2,1,shine)}
 glint(12,17);
}
function curls(c,[shadow,dark,base,light,shine]){
 const {box,disk,rim,both}=brush(c);
 const locks=[[9,15,6,8],[8,21,6,5],[9,26,5,3],[16,10,11,8],[11,11,7,7]];
 for(const [width,color] of [[0,ink],[1,shadow],[2,dark]])both(()=>{
  for(const [x,y,w,h] of locks)disk(x,y,w-width,h-width,color);
 });
 both(()=>{
  disk(8,21,4,3,base);disk(9,25,3,2,base);
  rim(5,20,4,3,light);box(6,20,2,1,shine);
  disk(9,12,4,6,base);disk(13,8,4,4,base);
 });
 disk(15,15,7,5);disk(16,16,7,5);box(10,16,12,9);
 disk(15,15,6,4,cream);disk(16,16,6,4,cream);box(11,16,10,7,cream);
 box(12,20,8,5,cream);box(13,23,6,3,cream);
 disk(14,11,6,4,base);disk(18,10,5,3,base);
 rim(9,7,6,3,light);rim(15,6,8,3,light);
 box(10,8,4,1,shine);box(17,7,3,1,shine);
 box(10,13,3,2,dark);box(16,12,1,4,dark);box(19,12,3,2,dark);
 box(11,17,2,2,brown);box(19,17,2,2,brown);box(15,20,2,1,coral);
}
function boot(c,[shadow,dark,base,light,shine]){
 const {box,disk,rim,gem}=brush(c);
 rim(5,7,15,16);rim(6,17,20,10);rim(21,19,8,8);rim(5,22,24,7);
 disk(8,16,4,6);disk(8,16,3,5,dark);box(7,9,12,14,base);box(15,14,4,7,dark);
 rim(13,18,10,8,base);rim(18,20,9,7,light);box(6,21,16,5,dark);
 box(8,21,16,3,base);rim(20,20,6,3,light);box(21,20,3,1,shine);
 box(6,25,22,1,shadow);box(6,26,22,1,straw);box(6,27,20,1,brown);
 rim(3,4,19,8);rim(4,5,17,6,cream);box(5,8,15,2,straw);box(6,6,8,1,white);
 box(7,12,2,8,light);box(13,14,6,2,shadow);box(14,15,5,1,straw);gem(12,15,base);
}
function clip(c,style){
 const {box,disk,rim,glint,both,gem}=brush(c);
 if(style==='bow'){
  both(()=>{
   rim(6,15,9,12);rim(4,23,7,6);rim(7,16,7,10,plum);rim(5,21,6,7,ruby);
   rim(2,5,9,16);rim(4,6,10,14);rim(7,8,10,10);rim(3,6,8,14,plum);
   rim(4,6,6,12,ruby);rim(6,8,6,9,ruby);box(10,9,4,8,coral);
   rim(4,7,5,5,coral);box(5,7,3,2,white);box(8,13,7,2,plum);
  });
  rim(12,10,8,9);rim(13,11,6,7,straw);gem(16,14,ruby);
 }else if(style==='star'){
  for(const [thick,color] of [[6,ink],[4,mint],[2,white]]){
   for(let i=0;i<15;i++){
    box(i+1,Math.round(28-i*.67)-(thick>>1),3,thick,color);
   }
  }
  // Highlight, satin gold and an amber lower facet.
  const shape=[
   '..........kkk..........','.........kkykk.........','.........kyyyk.........',
   '........kkyyykk........','........kyyyyyk........','.......kkyyyyykk.......',
   'kkkkkkkkyyyyyyykkkkkkkk','kyyyyyyyyyyyyyyyyyyyyyk','.kyyyyyyyyyyyyyyyyyyyk.',
   '..kyyyyyyyyyyyyyyyyyk..','...kyyyyyyyyyyyyyyyk...','....kbyyyyyyyyyyybk....',
   '.....kbyyyyyyyyybk.....','.....kbyyyyyyyyybk.....','....kbyyyyyyyyyyybk....',
   '....kbyyyyyyyyyyybk....','...kbyyyyyybbyyyyybk...','...kbyyyybbkkbbyyybk...',
   '...kbyybbkk..kkbbybk...','..kbbbbkk......kkbbbk..','..kkkkk..........kkkk..'
  ];
  shape.forEach((line,j)=>[...line].forEach((v,i)=>{
   if(v!=='.')box(i+7,j+2,1,1,v==='k'?ink:v==='y'?straw:brass);
  }));glint(16,10);
 }else{
  for(const [q,color] of [[0,ink],[1,ruby],[2,coral]])for(let j=0;j<5;j++){
   const a=j*Math.PI*2/5;
   disk(16+Math.round(Math.sin(a)*8),16-Math.round(Math.cos(a)*8),6-q,6-q,color);
  }
  for(const [x,y] of [[15,6],[23,12],[20,21],[10,21],[7,12]])rim(x-2,y-2,4,4,cream);
  disk(16,16,6,plum);disk(16,16,5,straw);disk(16,15,3,cream);glint(15,14);
 }
}
function charm(c,style){
 const {box,rim,glint}=brush(c);
 if(style==='heart'){
  const widths=[4,5,6,7,8,8,8,7,6,5,4,3,2,1];
  widths.forEach((w,i)=>{
   const gap=i===0?3:i===1?2:i===2?1:0;
   for(const dir of [-1,1]){
    const x=dir===-1?16-w-gap:16+gap;
    box(x,i+9,w,1);if(i>0&&w>=2)box(x+(dir<0?1:0),i+9,w-1,1,i<5?coral:i<9?ruby:plum);
   }
  });
  rim(11,11,4,3,white);box(10,14,2,1,cream);
 }else{
  const shape=['....#######....','...##yyyy##....','..##yyww##.....','.##yyww##......','.##yyww#.......','##yyww##.......','##yyww##......#','##yywww##....##','##yywwww#####y#','.##yyywwwwwwyy#','.##oyyyyyyyyo##','..##ooyyyyyo##.','...##oooooo##..','....########...'];
  const col={y:straw,w:cream,o:brass,'#':ink};
  shape.forEach((s,j)=>[...s].forEach((a,i)=>{if(col[a])box(8+i,9+j,1,1,col[a])}));
  glint(20,13);
 }
}
function mitten(c,[shadow,dark,base,light,shine]){
 const {rim,box,disk}=brush(c);
 disk(15,11,9,9);rim(6,10,18,16);rim(20,12,9,10);rim(18,18,9,6);
 disk(15,11,8,8,dark);rim(7,10,16,14,dark);rim(19,13,9,8,dark);
 disk(14,11,7,7,base);rim(7,10,14,11,base);rim(21,14,5,6,base);
 rim(9,6,5,6,light);box(10,6,3,2,shine);box(23,14,3,2,light);
 rim(5,21,20,9);rim(6,22,18,7,cream);box(7,26,16,2,straw);
 for(let x=8;x<23;x+=4)box(x,23,2,3,white);
 box(14,13,2,7,white);box(12,15,6,2,white);box(14,15,2,2,shine);
}
function bag(c,style){
 const {rim,box,disk,both,gem}=brush(c);
 both(()=>{
  box(9,5,4,9);box(10,4,4,5);box(12,3,4,4);box(10,6,2,5,brass);
  box(11,5,2,2,straw);box(12,4,4,2,straw);
 });
 if(style==='cat'){
  both(()=>{
   rim(4,6,6,9);rim(6,8,6,8);box(6,7,2,3,cream);box(6,10,4,4,coral);
  });
  rim(3,12,26,15);rim(5,11,22,18);rim(7,10,18,20);
  rim(4,13,24,13,'#eba175');rim(6,12,20,15,cream);rim(8,11,16,17,cream);
  both(()=>{
   rim(9,17,3,5);box(9,17,1,1,white);box(7,21,3,2,coral);
   box(3,20,4,1,brown);box(4,23,4,1,brown);box(13,23,2,1,brown);
  });
  box(15,20,2,2,ruby);box(15,22,2,1,brown);
 }else if(style==='lemon'){
  disk(16,19,13,10);rim(1,16,30,7);disk(16,19,12,9,brass);rim(2,17,28,5,straw);
  disk(16,18,12,8,straw);disk(15,17,10,6,'#ffe95e');
  rim(7,14,7,3,cream);box(8,14,3,1,white);box(22,21,2,2,brass);box(19,23,2,1,brass);
  rim(18,6,11,7);rim(15,8,10,6);rim(19,7,9,5,'#268678');rim(16,9,9,4,mint);box(19,9,5,1,'#b4ff97');
 }else{
  rim(2,10,28,19);rim(3,11,26,17,brown);rim(4,17,24,10,brass);
  rim(5,16,22,10,'#e09046');rim(2,9,28,12);rim(3,10,26,10,brass);rim(4,10,24,8,'#ef9c50');
  box(5,11,22,1,'#ffd979');
  both(()=>{box(7,10,4,17,brown);box(8,10,1,16,brass);rim(6,17,6,5);box(7,18,4,3,straw);box(8,19,2,1,cream)});
  gem(16,14,mint);
 }
}
export function drawWearIcon(c,id){
 const [slot,style]=id.split('-'),dye=dyes[style];
 c.save();
 if(slot==='top')shirt(c,dye);
 if(slot==='bottom')skirt(c,dye);
 if(slot==='hair')curls(c,dye);
 if(slot==='hairpin')clip(c,style);
 if(slot==='shoes')boot(c,dye);
 if(dyeSlots.includes(slot))styleIcon(c,slot,style,dye);
 if(slot==='gloves'){
  c.imageSmoothingEnabled=false;
  piece(c,id,11,14,22,0,true);piece(c,id,21,18,22);
 }
 if(slot==='bag')bag(c,style);
 if(slot==='necklace'){
  const {disk,both}=brush(c);
  both(()=>{
   for(const [x,y] of [[4,4],[5,8],[7,12],[10,15],[14,17]]){
    disk(x,y,2,2);disk(x,y,1,1,straw);disk(x,y,0,0,white);
   }
  });
  c.imageSmoothingEnabled=false;piece(c,id,16,22,41);
 }
 c.restore();
}

// Echo the silhouette and stitching on the shelf, even at 32 pixels.
function styleIcon(c,slot,style,dye){
 const {box,rim,disk,both,glint}=brush(c);
 if(slot==='hair'){
  const [shade,dark,base,light,shine]=dye;
  both(()=>{
   if(style==='honey'){
    for(let j=4;j>=0;j--){
     const x=6-j%2,y=15+3*j;
     disk(x,y,3,2,shade);disk(x,y,2,1,base);box(x-1,y-1,2,1,shine);
    }
    box(4,28,4,1,shade);box(5,29,2,2,base);
   }else if(style==='cherry'){
    disk(6,17,5,5,shade);disk(6,17,4,4,base);
    rim(3,14,4,3,light);box(4,14,2,1,shine);
    disk(5,24,5,4,ink);disk(5,24,4,3,dark);
    disk(5,23,3,3,base);disk(6,24,2,2,shade);
    box(3,21,3,1,light);box(5,24,2,1,base);
   }else{
    for(const [n,col] of [[3,ink],[2,base],[1,light]]){
     for(const [x,y] of [[8,13],[6,15],[5,17],[5,19],[6,21],[6,23],[5,25],[3,25]])disk(x,y,n,n,col);
    }
    box(4,16,2,2,shine);
   }
  });
 }else if(slot==='top'){
  if(style==='night')both(()=>glint(7,14));
  if(style==='berry')both(()=>{rim(6,12,4,4,cream);box(7,12,2,2,ruby);box(7,11,2,1,mint)});
  if(style==='mint')both(()=>{box(6,12,2,2,white);box(8,14,2,2,cream)});
 }else if(slot==='bottom'){
  if(style==='peach')for(const x of [6,11,16,21,26]){
   disk(x,23,2,2,cream);disk(x,23,1,1,coral);
  }
  if(style==='violet')for(const x of [7,16,25])glint(x,20);
  if(style==='denim')for(let x=5;x<28;x+=4)box(x,21,2,1,cream);
 }else if(slot==='shoes'){
  if(style==='sky')for(const y of [13,16,19])box(11,y,8,1,white);
  if(style==='gold')glint(21,22);
  if(style==='red'){
   rim(8,13,5,5,plum);rim(14,13,5,5,plum);
   box(9,14,3,2,coral);box(15,14,3,2,coral);box(12,15,3,2,straw);
  }
 }
}
