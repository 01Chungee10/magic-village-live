// Compact, tab-local working marks. Geometry is stored as a fraction of
// the original sheet so a change of zoom or tile never moves the annotation.
const drafts = new Map();
const svgNS = 'http://www.w3.org/2000/svg';
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function paperDraft(key) {
  if (!drafts.has(key)) {
    if (drafts.size >= 10) drafts.delete(drafts.keys().next().value);
    drafts.set(key, {marks:[], tool:'circle'});
  }
  return drafts.get(key);
}

function loadStyles() {
  if (document.querySelector('link[data-paper-styles]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./paper-tools.css?v=54',import.meta.url).href;
  link.dataset.paperStyles = '';
  document.head.append(link);
}

function shape(tag, attributes) {
  const node = document.createElementNS(svgNS,tag);
  for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,String(value));
  return node;
}

export function mountPaperTools(frame, image, key, onMarksChanged) {
  loadStyles();
  const draft = paperDraft([key,image.getAttribute('src')].join('|'));
  const events = new AbortController();
  const {signal} = events;
  const tools = document.createElement('div');
  tools.className = 'paper-tools';
  tools.setAttribute('role','group');
  tools.setAttribute('aria-label','원본 위에 표시하기');
  tools.innerHTML = '<button type="button" data-paper="circle">동그라미</button>'+
    '<button type="button" data-paper="cover">가리기</button>'+
    '<button type="button" data-paper="undo">되돌리기</button>'+
    '<button type="button" data-paper="visibility">표시 숨김</button>'+
    '<output role="status"></output>';
  const [circle,cover,undo,visibility] = tools.querySelectorAll('button');
  const cue = tools.querySelector('output');
  const layer = shape('svg',{class:'paper-overlay','aria-hidden':'true',preserveAspectRatio:'none'});
  frame.before(tools);
  frame.append(layer);
  frame.classList.add('paper-frame');
  frame.tabIndex = 0;
  frame.setAttribute('aria-label',(image.alt || '원본 그림') + '. 방향키로 이동, Enter로 표시, Shift와 방향키로 조각 넘기기, Ctrl+Z로 되돌리기');
  image.draggable = false;
  let hidden = false;
  let gesture = null;
  let cursor = null;

  // Both reader implementations may translate a much wider image inside a
  // clipped frame. Use just its visible intersection for pointer/keyboard input.
  function bounds() {
    const rect = frame.getBoundingClientRect();
    const paper = image.getBoundingClientRect();
    const width = frame.clientWidth;
    const height = frame.clientHeight;
    if (!image.naturalWidth || !paper.width || !paper.height || !width || !height) return null;
    const left = rect.left + frame.clientLeft, top = rect.top + frame.clientTop;
    const x = paper.left - left, y = paper.top - top;
    return {width,height,left,top,x,y,w:paper.width,h:paper.height,
      minX:Math.max(0,x), maxX:Math.min(width,x+paper.width),
      minY:Math.max(0,y), maxY:Math.min(height,y+paper.height)};
  }

  function point(x,y,box) {
    return {x:clamp(x,box.minX,box.maxX),y:clamp(y,box.minY,box.maxY)};
  }

  function mark(from,to,box) {
    const moved = Math.hypot(to.x-from.x,to.y-from.y) >= 6;
    const rx = moved ? Math.max(6,Math.abs(to.x-from.x)/2) : 24;
    const ry = moved ? Math.max(6,Math.abs(to.y-from.y)/2) : 16;
    const cx = moved ? (from.x+to.x)/2 : to.x;
    const cy = moved ? (from.y+to.y)/2 : to.y;
    const left = clamp((cx-rx-box.x)/box.w,0,1), right = clamp((cx+rx-box.x)/box.w,0,1);
    const top = clamp((cy-ry-box.y)/box.h,0,1), bottom = clamp((cy+ry-box.y)/box.h,0,1);
    return {tool:draft.tool,x:left,y:top,w:right-left,h:bottom-top};
  }

  function draw(box=bounds()) {
    if (!box) return;
    layer.setAttribute('viewBox',[0,0,box.width,box.height].join(' '));
    const fragment = document.createDocumentFragment();
    function add(m) {
      const x=box.x+m.x*box.w, y=box.y+m.y*box.h, w=m.w*box.w,h=m.h*box.h;
      if (x>box.width || y>box.height || x+w<0 || y+h<0) return;
      const node = m.tool === 'cover'
        ? shape('rect',{x,y,width:w,height:h,rx:3,fill:'#d8d0fc',stroke:'#6647ac','stroke-width':2})
        : shape('ellipse',{cx:x+w/2,cy:y+h/2,rx:w/2,ry:h/2,stroke:'#d22656','stroke-width':3,fill:'none'});
      node.dataset.mark = m.tool;
      fragment.append(node);
    }
    if (!hidden) draft.marks.forEach(add);
    if (gesture) add(gesture.preview);
    if (cursor) {
      cursor=point(cursor.x,cursor.y,box);
      fragment.append(shape('circle',{cx:cursor.x,cy:cursor.y,r:7,fill:'#fff',stroke:'#5339af','stroke-width':3}));
    }
    layer.replaceChildren(fragment);
  }

  function update() {
    circle.setAttribute('aria-pressed',String(draft.tool==='circle'));
    cover.setAttribute('aria-pressed',String(draft.tool==='cover'));
    undo.disabled = !draft.marks.length;
    visibility.disabled = !draft.marks.length;
    visibility.setAttribute('aria-pressed',String(hidden));
    visibility.textContent = hidden ? '표시 보기' : '표시 숨김';
    cue.textContent = hidden ? '표시를 잠시 숨겼어요.' :
      draft.tool==='cover' ? '가릴 곳을 누르거나 끌어 보세요.' : '중요한 곳을 누르거나 둘러 보세요.';
    frame.dataset.markCount = String(draft.marks.length);
    onMarksChanged?.(!hidden && draft.marks.length > 0);
    draw();
  }

  function commit(m) {
    draft.marks.push(m);
    if (draft.marks.length>80) draft.marks.shift();
    hidden=false;
    update();
  }
  function undoLast() {
    if (gesture || !draft.marks.length) return;
    draft.marks.pop();
    hidden=false;
    update();
  }

  tools.addEventListener('click',event=>{
    if (gesture) return;
    const action = event.target.closest('button')?.dataset.paper;
    if (!action) return;
    if (action==='undo') { undoLast();return; }
    if (action==='visibility') hidden=!hidden;
    else {draft.tool=action;hidden=false;}
    update();
  },{signal});
  frame.addEventListener('pointerdown',event=>{
    if (gesture || event.button!==0 || !event.isPrimary) return;
    const box=bounds();
    if (!box) return;
    const x=event.clientX-box.left,y=event.clientY-box.top;
    if (x<box.minX || x>box.maxX || y<box.minY || y>box.maxY) return;
    event.preventDefault();
    const start={x,y};
    cursor=null;
    hidden=false;
    frame.setPointerCapture(event.pointerId);
    gesture={pointer:event.pointerId,box,start,preview:mark(start,start,box)};
    draw(box);
  },{signal});
  function move(event) {
    if (gesture?.pointer!==event.pointerId) return;
    const {box,start}=gesture;
    const to=point(event.clientX-box.left,event.clientY-box.top,box);
    gesture.preview=mark(start,to,box);
    draw(box);
  }
  frame.addEventListener('pointermove',move,{signal});
  frame.addEventListener('pointerup',event=>{
    if (gesture?.pointer!==event.pointerId) return;
    move(event);
    const final=gesture.preview;
    gesture=null;
    commit(final);
  },{signal});
  frame.addEventListener('lostpointercapture',event=>{
    if (gesture?.pointer===event.pointerId) {gesture=null;update();}
  },{signal});

  function center(box) {return {x:(box.minX+box.maxX)/2,y:(box.minY+box.maxY)/2};}
  frame.addEventListener('focus',()=>{
    const box=bounds();
    if (box) {cursor=center(box);draw(box);}
  },{signal});
  frame.addEventListener('blur',()=>{cursor=null;draw();},{signal});
  frame.addEventListener('keydown',event=>{
    if (gesture || event.shiftKey) return;
    const box=bounds();
    if (!box) return;
    const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    cursor ||= center(box);
    if (direction) {
      const step=event.altKey?1:8;
      cursor=point(cursor.x+direction[0]*step,cursor.y+direction[1]*step,box);
      draw(box);
    } else if (event.key==='Enter' || event.key===' ') {
      if (!event.repeat) commit(mark(cursor,cursor,box));
    } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase()==='z') undoLast();
    else return;
    event.preventDefault();
    event.stopPropagation();
  },{signal});
  const observer=new ResizeObserver(()=>draw());
  observer.observe(frame);
  observer.observe(image);
  image.addEventListener('load',()=>draw(),{signal});
  update();
  return {
    focusPoint() {
      const last=draft.marks.at(-1);
      return !hidden && last ? {x:last.x+last.w/2, y:last.y+last.h/2} : null;
    },
    refresh(){gesture=null;draw();},
    dispose(){observer.disconnect();events.abort();tools.remove();layer.remove();}
  };
}
