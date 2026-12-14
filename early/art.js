import {schoolArt} from '../pixel/school-art.js';
import {drawCompanion} from '../pixel/companions.js';
export const esc=t=>String(t??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
export const artNames={cat:'고양이',bunny:'토끼',fox:'여우',owl:'부엉이',squirrel:'다람쥐',bear:'곰',whale:'고래',penguin:'펭귄',butterfly:'나비',star:'별',moon:'초승달',heart:'하트',flower:'꽃',leaf:'잎',book:'책',letter:'편지',chest:'보물 상자',clock:'시계',strawberry:'딸기',cherry:'체리',tree:'나무',crown:'왕관',crystal:'수정',circle:'원',square:'정사각형',triangle:'삼각형','?':'빈칸'};
export const nameOf=s=>s.startsWith('@')?artNames[s.slice(1)]:s;
const pets=new Set(['bear','whale','penguin','butterfly']);
const marks=new Set(['moon','heart','leaf','cherry','flower']);
const tiny=new Set(['cat','bunny','owl','fox','squirrel','teacher']);
const cache=new Map();
function sprite(k){
 if(tiny.has(k))return './icons/tiny-'+k+'.png';
 if(cache.has(k))return cache.get(k);
 if(!marks.has(k)&&!pets.has(k))return schoolArt(k);
 const c=document.createElement('canvas');
 c.width=c.height=pets.has(k)?18:12;
 drawCompanion(c.getContext('2d'),(pets.has(k)?'friend-':'mark-')+k,c.width/2,c.height/2,0);
 cache.set(k,c.toDataURL());return cache.get(k);
}
const shapes={circle:'<circle cx="20" cy="20" r="16"/>',square:'<rect x="5" y="5" width="30" height="30"/>',triangle:'<path d="M20 4L37 35H3Z"/>'};
export function pic(k,alt=artNames[k]||''){
 if(k==='?')return '<b class="px blank" aria-label="빈칸">?</b>';
 if(shapes[k])return '<svg class="px" role="img" aria-label="'+alt+'" viewBox="0 0 40 40" stroke="#51336c" fill="#b7a6fa" stroke-width="2">'+shapes[k]+'</svg>';
 if(k==='clock')return '<svg class="px" role="img" aria-label="시계" viewBox="0 0 24 24" shape-rendering="crispEdges"><circle cx="12" cy="12" r="10" fill="#fff6d5" stroke="#442848" stroke-width="2"/><circle cx="12" cy="12" r="8.3" fill="none" stroke="#e98745"/><path stroke="#3c2751" stroke-width="2" fill="none" d="M12 5v7l4 2"/><rect x="11" y="11" width="2" height="2" fill="#e85556"/></svg>';
 if(k==='crown')return '<svg class="px" role="img" aria-label="왕관" viewBox="0 0 24 24" shape-rendering="crispEdges"><path fill="#ffca44" stroke="#5c2a43" stroke-width="1.5" d="M2 6L8 11L12 3L16 11L22 6L20 20H4Z"/><path fill="#f17556" stroke="#70384c" d="M4 16h16v4H4z"/><path fill="#69e3ff" stroke="#613883" d="M12 10L15 13L12 16L9 13Z"/></svg>';
 if(k==='tree')return '<svg class="px" viewBox="0 0 24 24" role="img" aria-label="나무" shape-rendering="crispEdges"><path fill="#583a41" d="M9 10h6v13H9z"/><path fill="#b47744" d="M10 14h3v8h-3z"/><path fill="#22483d" d="M3 5h4V2h9v2h4v4h2v7h-3v2H5v-2H2V8h1z"/><path fill="#41a365" d="M4 6h4V3h7v2h4v4h2v5h-4v2H6v-2H3V9h1z"/><path fill="#9cd761" d="M7 6h3V4h4v3h-3v3H5V8h2z"/></svg>';
 return '<img class="px" draggable="false" alt="'+esc(alt)+'" src="'+sprite(k)+'">';
}
export function label(s){
 if(s.startsWith('@'))return pic(s.slice(1));
 return esc(s).replace(/[㐀-鿿]+/gu,x=>'<span class="han">'+x+'</span>');
}
function clock(h,m){
 let face='';
 for(let i=1;i<=60;i++){
   const a=i*Math.PI/30;
   face+='<path stroke="#59486e" stroke-width="'+(i%5?1:2)+'" d="M'+(70+62*Math.sin(a))+' '+(70-62*Math.cos(a))+'L'+(70+(i%5?60:57)*Math.sin(a))+' '+(70-(i%5?60:57)*Math.cos(a))+'"/>';
   if(!(i%5))face+='<text x="'+(70+48*Math.sin(a))+'" y="'+(75-48*Math.cos(a))+'" font-size="15" text-anchor="middle" fill="#302340">'+i/5+'</text>';
 }
 const hand=(d,y,color,w)=>'<path transform="rotate('+d+' 70 70)" d="M70 70V'+y+'" stroke-width="'+w+'" stroke-linecap="round" stroke="'+color+'"/>';
 return '<svg class="clock" viewBox="0 0 140 140" aria-label="짧은 바늘은 시, 긴 바늘은 분을 가리키는 시계" role="img"><circle cx="70" cy="70" r="66" fill="#fffcf0" stroke="#714666" stroke-width="5"/>'+face+hand(30*(h%12)+m/2,45,'#372851',7)+hand(6*m,31,'#b63a41',3.5)+'<circle cx="70" cy="70" r="4" fill="#f7af35" stroke="#432853"/></svg>';
}
function ruler(a,b){
 let scale='';
 for(let i=0;i<=10;i++)scale+='<path d="M'+(15+i*25)+' 23v10" stroke="#553040" stroke-width="1.5"/><text x="'+(15+i*25)+'" y="48" text-anchor="middle" fill="#332345" font-size="15">'+i+'</text>';
 return '<svg class="ruler" viewBox="0 0 307 58" role="img" aria-label="0부터 10센티미터까지의 자와 막대"><rect x="2" y="22" width="303" height="34" fill="#ffda87" stroke="#6e4227" stroke-width="2"/>'+scale+'<text x="277" y="47" font-size="15">cm</text><rect x="'+(15+25*a)+'" y="2" width="'+((b-a)*25)+'" height="19" fill="#287d6b"/><path stroke="#332345" d="M'+(15+25*a)+' 2v22M'+(15+25*b)+' 2v22"/></svg>';
}
export function diagram(item,marks=[],play=false){
 if(!item.art)return '';
 const [k,...xs]=item.art;
 let html='';
 if(k==='clock')html=clock(...xs);
 else if(k==='ruler')html=ruler(...xs);
 else if(k==='pattern')html='<div class="sequence" style="--n:'+xs.length+'">'+xs.map(x=>pic(x)).join('')+'</div>';
 else if(k==='chart'){
  for(let i=0;i<xs.length;i+=2)html+='<div class="tr"><b>'+esc(xs[i])+'</b><span>'+('<i></i>').repeat(xs[i+1])+'</span></div>';
  html='<div class="chart">'+html+'</div>';
 }else{
  let ix=0;
  const dots=n=>Array.from({length:n},()=>{
    const i=ix++,v=pic(k);
    return play?'<button type="button" class="dot" aria-label="'+artNames[k]+' 표시" aria-pressed="'+marks.includes(i)+'" data-dot="'+i+'">'+v+'</button>':v
  }).join('');
  html='<div class="sets" style="--n:'+xs.reduce((a,b)=>a+Math.min(5,b),0)+';--g:'+xs.length+'">'+xs.map(n=>'<div style="--c:'+Math.min(n,5)+'">'+dots(n)+'</div>').join('')+'</div>';
 }
 return '<div class="diagram">'+html+'</div>';
}
