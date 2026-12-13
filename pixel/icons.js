// Small, palette-indexed icons shared by the controls and the entrance.
const colors={d:'#472446',v:'#90529a',p:'#f896ab',r:'#e54e79',g:'#fff38a',y:'#ffc548',o:'#ec8349',w:'#fffae1',b:'#9be8fd',m:'#6ce7af',h:'#418f79'};
const patterns={
  star:[
    '......d......','.....dgd.....','.....dgd.....','....dggyd....','ddddggggydddd','dgwwggggyyyod',
    '.dyggggyyyod.','..dyggyyyod..','...dyyyyod...','..dyyoyyyod..','..dyo.dyyod..','..do...dood..','..d.....ddd..'
  ],
  moon:[
    '.....ddddd...','...ddwwwd....','..dwwggd.....','.dwggyd...w..','.dwggyd..www.',
    'dwggyyd...w..','dwggyyyd.....','dwggyyyyd...d','.dggyyyyyddyd','.dygyyyyyyyod',
    '..dyyyyyyood.','...ddoooood..','.....ddddd...'
  ],
  heart:[
    '.............','..ddd...ddd..','.dpppd.dpppd.','dpwwppdpppppd','dpwppppppprrd',
    'dpppppppprrrd','.dpppppprrrd.','..drppprrrd..','...drrrrrd...','....drrrd....','.....drd.....','......d......','.............'
  ],
  flower:[
    '.....ddd.....','....dwpdd....','..dddwppddd..','.dwwpprppppd.','.dpprgggrrpd.',
    '..drgygygrd..','..dprgygrrd..','..dprrdrprd..','...dddhddd...','.dmmddhddmmdd',
    '..dhhmhmhhd..','....ddmdd....','.....ddd.....'
  ],
  prev:['.....gg..','....ggg..','...ggg...','..ggg....','.ggg.....','..ggg....','...ggg...','....ggg..','.....gg..'],
  jump:['.....g.....','....ggg....','...ggggg...','..ggg.ggg..','.ggg...ggg.',
    '.....w.....','....www....','...wwwww...','..www.www..','.www...www.'],
  turn:['.....ggg.....','....gggg.....','...gggggggg..','..ggggg..ggg.','...gggg...gg.','....ggg...gg.','..gg......gg.','..gg......gg.','..gg.....gg..','...gggggggg..','....gggggg...'],
  glint:['..g.......w..','.ggg..w......','..g...g......','.....ggg.....','.....ggg.....','....ggwgg....','..gggwwwggg..','....ggwgg....','.....ggg.....','.....ggg..g..','......g..ggg.','......w...g..'],
  pair:['..............','...gg....bb...','..gyyg..bwwb..','..gyyg..bwwb..','...gg....bb...','..............','..gggg..bbbb..','.ggyyggbbwwbb.','.ggyyggbbwwbb.','.ggggggbbbbbb.','..............']
};
export function icon(key){
 const art=patterns[key];
 const cells=art.map((line,y)=>Array.from(line,(k,x)=>k==='.'?'':'<path fill="'+colors[k]+'" d="M'+x+' '+y+'h1v1h-1z"/>').join('')).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+art[0].length+' '+art.length+'" shape-rendering="crispEdges" aria-hidden="true">'+cells+'</svg>';
}
export function decorate(root){
 for(const el of root.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon);
}
