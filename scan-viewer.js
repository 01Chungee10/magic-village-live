// Step through a full-resolution worksheet in reading order. Consecutive views overlap.
export function mountScanViewer(dialog, workspaceKey) {
  const region=dialog.querySelector('.image-scroll'), image=region.querySelector('img');
  const size=dialog.querySelector('[data-action=image-size]'), pager=dialog.querySelector('.scan-pager');
  const [previous,next]=pager.querySelectorAll('button');
  const info=pager.querySelector('output'), help=dialog.querySelector('#image-help');
  let tile=0,columns=1,rows=1;
  let tools=null, closed=false, focus=null;
  const key=workspaceKey || document.querySelector('math-scratchpad')?.dataset.key || document.body.dataset.learner;
  import('./platform/paper-tools.js?v=54').then(({mountPaperTools})=>{
    if(closed || !dialog.isConnected) return;
    tools=mountPaperTools(region,image,key,hasMarks=>{
      if(!region.classList.contains('original-size'))size.textContent=hasMarks?'표시한 곳 확대':'원본 크기로 보기';
    });
    show();
  }).catch(()=>{if(!closed)help.textContent='지금은 그림만 볼 수 있어요.';});
  function show(){
    const original=region.classList.contains('original-size');
    pager.hidden=!original;
    if(!original){image.style.transform='';tools?.refresh();return;}
    const width=region.clientWidth, height=region.clientHeight;
    if(!width || !height || !image.naturalWidth) return;
    const extraX=Math.max(0,image.naturalWidth-width),extraY=Math.max(0,image.naturalHeight-height);
    columns=1+Math.ceil(extraX/Math.max(1,width*.88));
    rows=1+Math.ceil(extraY/Math.max(1,height*.88));
    if (focus) {
      // Choose the overlapping tile whose center is closest to the last mark.
      const nearest=(fraction,view,extra,count)=>{
        if(!extra)return 0;
        const offset=fraction*(view+extra)-view/2;
        return Math.round((count-1)*Math.max(0,Math.min(1,offset/extra)));
      };
      tile=nearest(focus.y,height,extraY,rows)*columns + nearest(focus.x,width,extraX,columns);
      focus=null;
    }
    tile=Math.max(0,Math.min(tile,columns*rows-1));
    const x=columns===1?0:extraX*(tile%columns)/(columns-1);
    const y=rows===1?0:extraY*Math.floor(tile/columns)/(rows-1);
    image.style.transform='translate('+(-Math.round(x))+'px, '+(-Math.round(y))+'px)';
    tools?.refresh();
    previous.disabled=tile===0;next.disabled=tile===columns*rows-1;
    info.textContent=(tile+1)+' / '+(columns*rows)+' 조각';
  }
  size.onclick=()=>{
    const original=region.classList.toggle('original-size');
    size.setAttribute('aria-pressed',String(original));
    const point=tools?.focusPoint();
    focus=original?point:null;
    size.textContent=original?'전체 보기':point?'표시한 곳 확대':'원본 크기로 보기';
    help.textContent=original?'조각을 넘겨 읽어요.':'화면에 맞춘 그림이에요.';
    tile=0;show();
  };
  pager.onclick=event=>{
    const button=event.target.closest('[data-scan-step]');
    if(button){tile+=Number(button.dataset.scanStep);show();}
  };
  dialog.addEventListener('keydown',event=>{
    if(!region.classList.contains('original-size') || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    tile+=({ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns})[event.key];show();
  });
  const observer=new ResizeObserver(show);observer.observe(region);
  image.onload=show;
  return ()=>{closed=true;observer.disconnect();tools?.dispose();};
}
