import math from './print-math.js?v=71';
import reading from './print-reading.js?v=71';
import words from './print-words.js?v=71';
import {label,esc,nameOf,diagram} from './art.js';

export const copy={...math,...reading,...words};
// Only the printed wording changes. A saved selection always points at the
// same source option, and listening still uses the recorded reading.
export function printItem(key,slot,item){
 const edit=copy[key+':'+slot];
 if(!edit)return item;
 const out={...item};
 for(const field of ['q','text','hint','why'])if(typeof edit[field]==='string')out[field]=edit[field];
 if(edit.lead&&out.text)out.lead=true;
 return out;
}

const circles='①②③④⑤⑥⑦⑧⑨⑩';
export function numeral(i){return circles[i]||String(i+1)}
function showText(value){
 const s=label(value);
 return s.replace(/□/g,'<span class="blank-cell" aria-label="빈칸">□</span>');
}
function passage(value,id){
 const lines=value.split('\n');
 if(lines.length>1&&lines.every(s=>s.includes('|'))){
  const cells=lines.map(s=>s.split('|').map(c=>c.trim()));
  if(cells.every(row=>row.length===cells[0].length)){
   const table=cells.map((row,y)=>'<tr>'+row.map((col,x)=>
    y&&x?'<td>'+showText(col)+'</td>':'<th scope="'+(y?'row':'col')+'">'+showText(col)+'</th>'
   ).join('')+'</tr>').join('');
   return '<table class="data-grid"><tbody>'+table+'</tbody></table>';
  }
 }
 const en=id==='en',marked=/[●★]/.test(value);
 const cls=en?'english':id==='hj'?'ideogram':marked?'counters':id==='ma'?'math-text':'reading-text';
 const body=lines.map(line=>{
   const s=showText(line);
   if(/^\s*[\d□][\d□\s→+×=−÷,]+$/.test(line))return '<span class="calculation">'+s+'</span>';
   return '<span>'+s+'</span>';
 }).join('<br>');
 return '<div class="passage '+cls+'" lang="'+(en?'en':'ko')+'">'+body+'</div>';
}
export function problem(q,r,id,number,again,temporary){
 const intro=q.lead?'<span class="lead">'+showText(q.text)+'</span> ':'';
 const text=q.text&&!q.lead?passage(q.text,id):'';
 const image=diagram(q,r.marked,!r.feedback);
 const info=text||image?'<div class="evidence">'+text+image+'</div>':'';
 const state=r.review&&!r.i?'다시 떠올리기':again?'다시 풀기':!r.feedback&&r.tries?'다시 도전':'';
 const tag=state||temporary?'<small>'+(temporary?'임시 저장':state)+'</small>':'';
 return `<section class="story">
   <div class="prompt"><span class="qindex" aria-hidden="true">${String(number).padStart(2,'0')}</span>
   <div>${tag}<h2 id="ask" tabindex="-1">${intro}${showText(q.q)}</h2></div></div>${info}</section>`;
}
export function optionLabel(item,r,i){
 const source=item.choices||item.order;
 return numeral(r.options.indexOf(i))+' '+nameOf(source[i]);
}
export function paperAnswer(item,r){
 if(item.answer!==undefined)return String(item.answer);
 const ids=Array.from({length:item.order?.length||item.pick||1},(_,i)=>i);
 if(!item.order)ids.sort((a,b)=>r.options.indexOf(a)-r.options.indexOf(b));
 return ids.map(i=>optionLabel(item,r,i)).join(item.order?' → ':' / ');
}
export function responseFeedback(q,r,answer,selected){
 const f=r.feedback;
 const stars=f.ok&&Number.isInteger(f.earned)&&f.earned>0&&f.earned<=10?'<span class="earned">별 +'+f.earned+'</span>':'';
 return `<div class="feedback" role="status" data-result="${f.ok?'ok':'review'}">
  <strong>${f.ok?(f.solo?'정답입니다.':r.tries?'다시 풀어 맞혔습니다.':'힌트를 보고 맞혔습니다.'):'풀이를 확인하세요.'}</strong>${stars}
  <div class="correct"><em>정답</em> ${esc(answer)}</div>
  ${!f.ok?'<small>내 답　'+esc(selected)+'</small>':''}
  <p><em>풀이</em> ${showText(q.why)}</p>
 </div>`;
}
