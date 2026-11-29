// Five spaces per row keep groups of five visible while the child counts.
function countFrame(emoji,count,group,removed,marked,esc){
  let frames='';
  for(let start=0;start<count;start+=5){
    const cells=Array.from({length:5},(_,offset)=>{
      const index=start+offset;
      if(index>=count)return '<span class="empty-count-cell" aria-hidden="true"></span>';
      const key=group+'-'+index;
      const crossed=index>=count-removed;
      return '<button type="button" class="count-token'+(crossed?' crossed':'')+'" data-action="mark-count" data-token="'+key+'" aria-pressed="'+marked.has(key)+'" aria-label="'+(crossed?'덜어 낸 물건':'물건')+' 세기">'+
        '<span aria-hidden="true">'+esc(emoji)+'</span><b aria-hidden="true">✓</b></button>';
    }).join('');
    frames+='<div class="count-five">'+cells+'</div>';
  }
  return frames||'<p>비어 있어요.</p>';
}
export function renderCountPicture(v,marked,esc){
 const groups=v.kind==='groups'?v.groups:v.operator==='-'?
   [{label:'처음 있던 물건',emoji:v.emoji,count:v.left,removed:v.right}]:
   [{label:'처음 모은 물건',emoji:v.emoji,count:v.left},{label:'더 모은 물건',emoji:v.emoji,count:v.right}];
 return '<div class="question-picture frame-scene"><div class="count-collections">'+groups.map((g,index)=>
   '<div class="count-collection" role="group" aria-label="'+esc(g.label)+'"><p>'+esc(g.label)+'</p>'+
   countFrame(g.emoji,g.count,index,g.removed||0,marked,esc)+'</div>').join('')+
   '</div><p class="count-instruction">센 물건을 누르면 표시돼요. 한 번 더 누르면 지워요.</p></div>';
}
