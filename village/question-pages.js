// A single set of live controls is laid out into viewport-height columns.
// Turning a page moves the view, leaving drafts, worksheet notes and focus intact.
export function mountQuestionPages(body) {
  const windowEl=document.createElement('div'), flow=document.createElement('div');
  windowEl.className='vh-page-window';flow.className='vh-page-flow';
  flow.append(...body.childNodes);windowEl.append(flow);body.append(windowEl);
  body.classList.add('vh-paged-body');
  const nav=document.createElement('nav');
  nav.className='vh-page-nav';nav.setAttribute('aria-label','문제 화면 넘기기');
  const prev=document.createElement('button'), next=document.createElement('button'), count=document.createElement('output');
  prev.type=next.type='button';prev.className='vh-page-prev';next.className='vh-page-next';count.className='vh-page-count';
  prev.textContent='← 이전';next.textContent='다음 →';count.setAttribute('aria-live','polite');
  nav.append(prev,count,next);nav.hidden=true;body.after(nav);
  const tabs=new WeakMap();
  let page=0,pages=1,frame=0;
  const width=()=>windowEl.clientWidth;
  function draw(){
    const w=width();
    if(!w)return;
    flow.style.setProperty('--quiz-height',windowEl.clientHeight+'px');
    pages=Math.max(1,Math.ceil((flow.scrollWidth-1)/w));
    page=Math.max(0,Math.min(page,pages-1));
    nav.hidden=pages===1;prev.disabled=page===0;next.disabled=page===pages-1;
    count.textContent=(page+1)+' / '+pages;
    body.dataset.page=String(page+1);body.dataset.pages=String(pages);
    flow.style.transform='translateX('+(-page*w)+'px)';
    const bounds=windowEl.getBoundingClientRect();
    for(const el of flow.querySelectorAll('button,input,select,textarea,a[href],summary,math-scratchpad,playful-scene,playful-language,[tabindex]')){
      const rect=el.getBoundingClientRect();
      const visible=rect.width>0 && rect.right>bounds.left+1 && rect.left<bounds.right-1;
      if(!visible && !tabs.has(el)){
        tabs.set(el,el.getAttribute('tabindex'));el.setAttribute('tabindex','-1');
        el.inert=true;
      }else if(visible && tabs.has(el)){
        const old=tabs.get(el);if(old===null)el.removeAttribute('tabindex');else el.setAttribute('tabindex',old);
        el.inert=false;tabs.delete(el);
      }
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
  function show(el){
    if(!el)return;
    const owner=el.getRootNode()?.host || el;
    if(!flow.contains(owner))return;
    const w=width();
    if(!w)return;
    const pos=el.getBoundingClientRect().left-flow.getBoundingClientRect().left;
    page=Math.max(0,Math.floor((pos+.5)/w));draw();
  }
  prev.onclick=()=>{page--;draw();};next.onclick=()=>{page++;draw();};
  const resize=new ResizeObserver(schedule);resize.observe(windowEl);
  for(const component of flow.querySelectorAll('math-scratchpad,playful-scene,playful-language'))resize.observe(component);
  const focusPage=event=>show(event.composedPath()[0]);
  flow.addEventListener('focusin',focusPage);
  const mutations=new MutationObserver(schedule);
  mutations.observe(flow,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['open','class','hidden']});
  flow.addEventListener('load',schedule,true);
  flow.addEventListener('toggle',schedule,true);
  draw();schedule();
  return {
    flow, show, refresh:draw,
    destroy(){
      cancelAnimationFrame(frame);resize.disconnect();mutations.disconnect();
      flow.removeEventListener('focusin',focusPage);flow.removeEventListener('load',schedule,true);flow.removeEventListener('toggle',schedule,true);
      nav.remove();body.classList.remove('vh-paged-body');delete body.dataset.page;delete body.dataset.pages;
    }
  };
}

// Enlarged source scans are covered in reading order using buttons, including
// both edges of the last row/column; no drag or precision pinch is required.
export function openSheetReader(src,title,launcher,workspaceKey){
  const modal=document.createElement('dialog');modal.className='vh-sheet-reader';modal.setAttribute('aria-label',title+' 크게 보기');
  const head=document.createElement('header'), caption=document.createElement('strong'), close=document.createElement('button');
  close.type='button';close.textContent='닫기';caption.textContent=title;head.append(caption,close);
  const viewport=document.createElement('div'),image=document.createElement('img');
  viewport.className='vh-sheet-lens';image.alt=title;image.src=src;viewport.append(image);
  const toolbar=document.createElement('footer'),prev=document.createElement('button'),next=document.createElement('button'),info=document.createElement('output');
  prev.type=next.type='button';prev.textContent='앞부분';next.textContent='뒷부분';info.setAttribute('aria-live','polite');
  toolbar.append(prev,info,next);modal.append(head,viewport,toolbar);document.body.append(modal);
  let tile=0, columns=1, tools=null;
  import('../platform/paper-tools.js?v=54').then(({mountPaperTools})=>{
    if(!modal.open) return;
    tools=mountPaperTools(viewport,image,workspaceKey);
    layout();
  }).catch(()=>{caption.textContent=title+' · 지금은 그림만 볼 수 있어요.';});
  function layout(){
    if(!image.naturalWidth||!viewport.clientWidth||!viewport.clientHeight)return;
    const w=viewport.clientWidth,h=viewport.clientHeight;
    const iw=Math.max(w,Math.min(image.naturalWidth,w*2)),ih=iw*image.naturalHeight/image.naturalWidth;
    const cols=1+Math.ceil(Math.max(0,iw-w)/(w*.88)),rows=1+Math.ceil(Math.max(0,ih-h)/(h*.88)),total=cols*rows;
    columns=cols;
    tile=Math.max(0,Math.min(tile,total-1));
    const x=cols===1?0:Math.round((iw-w)*(tile%cols)/(cols-1));
    const y=rows===1?0:Math.round((ih-h)*Math.floor(tile/cols)/(rows-1));
    image.style.width=iw+'px';image.style.transform='translate('+(-x)+'px,'+(-y)+'px)';
    tools?.refresh();
    prev.disabled=tile===0;next.disabled=tile===total-1;info.textContent=(tile+1)+' / '+total+'부분';
  }
  prev.onclick=()=>{tile--;layout();};next.onclick=()=>{tile++;layout();};
  modal.addEventListener('keydown',event=>{
    const steps={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns};
    if (!Object.hasOwn(steps,event.key)) return;
    event.preventDefault();
    tile=Math.max(0,tile+steps[event.key]);layout();
  });
  close.onclick=()=>modal.close();modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});
  const resize=new ResizeObserver(layout);resize.observe(viewport);
  modal.addEventListener('close',()=>{tools?.dispose();resize.disconnect();modal.remove();launcher.setAttribute('aria-pressed','false');launcher.focus({preventScroll:true});},{once:true});
  launcher.setAttribute('aria-pressed','true');modal.showModal();image.addEventListener('load',layout,{once:true});layout();close.focus();
}
