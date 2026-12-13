// Keep each control in the live DOM so pagination preserves selections and drawings.
let active = null;
let savedKey = '';
let savedPage = 0;

const containers = '.basket-play,.basket-problem,.basket-response,.studio-problem,.studio-response,.question-body,.activity-zone,.activity,.answers,.explanation-page,.feedback-actions,.basket-answers,.basket-help,.basket-feedback-actions,.basket-explanation,.count-collections,.count-collection,.frame-scene,.numeric-keypad,.build-tray,.question-picture,.match-board,.match-board>div,.sequence-tiles,.review-stem[open],.listening-cue,.question-support,.answer-comparison,.arrangement-review,thead,tbody,.basket-scene';
const busyFields = 'input,textarea,select,[contenteditable=true]';

function availableViewport() {
  const viewport = window.visualViewport;
  const zoomed = viewport && Math.abs(viewport.scale - 1) > .01;
  const height = viewport && !zoomed ? viewport.height : window.innerHeight;
  const top = viewport && !zoomed ? viewport.offsetTop : 0;
  document.documentElement.style.setProperty('--quiz-height', Math.floor(height) + 'px');
  document.documentElement.style.setProperty('--quiz-top', Math.floor(top) + 'px');
}

function turnTextIntoPieces(node) {
  if (!node.matches('p,h1,h2,h3,dd') || node.children.length) return [];
  const words = node.textContent.match(/\S+\s*/gu) || [];
  if (words.length < 2) return [];
  node.replaceChildren(...words.map(word => {
    const span = document.createElement('span');
    span.textContent = word;
    return span;
  }));
  node.dataset.textPieces = '';
  return Array.from(node.children);
}

function pageLabel(panel, nodes) {
  const node = nodes.find(element => element.textContent.trim()) || nodes[0];
  if (node?.closest('.studio-response,.basket-response,.basket-answers,.basket-primary,.basket-help,.basket-prompt')) return '답하기';
  if (node?.closest('math-scratchpad')) return '연습장';
  if (node?.closest('.review-stem')) return '문제 다시 보기';
  if (panel.id === 'feedback') return '풀이';
  return '문제';
}

function createDeck(panel, area, key) {
  const host = document.createElement('div');
  host.className = 'quiz-window';
  const pager = document.createElement('nav');
  pager.className = 'quiz-pager';
  pager.setAttribute('aria-label','문제 화면 넘기기');
  pager.innerHTML = '<button type="button" data-page-step="-1">← 이전</button><span aria-live="polite" aria-atomic="true"></span><button type="button" data-page-step="1">다음 →</button>';
  let voice=panel.querySelector('#voice-status');
  if(!voice){voice=document.createElement('p');voice.id='voice-status';voice.className='voice-status';voice.setAttribute('role','status');}
  area.querySelector('.activity-head').append(voice);
  const [back,next] = pager.querySelectorAll('button');
  const caption = pager.querySelector('span');
  panel.before(host);
  host.append(panel);
  area.append(pager);
  const signaler = new AbortController();
  const options = {signal:signaler.signal};
  let pages = [], frame = 0;
  let observedWidth = 0, observedHeight = 0;
  const branches = new Map();
  function reveal(node) {
    for (let parent=node; parent && parent!==panel; parent=parent.parentElement) {
      parent.removeAttribute('data-page-hidden');
    }
  }
  function mask(node) { node.setAttribute('data-page-hidden',''); }
  function paint() {
    const shown = pages[savedPage] || [];
    for (const [parent,children] of branches) {
      if (parent===panel || parent.isConnected) children.forEach(mask);
    }
    shown.forEach(reveal);
    const label = pageLabel(panel,shown);
    back.disabled = savedPage === 0;
    next.disabled = savedPage === pages.length - 1;
    const following = next.disabled ? '' : pageLabel(panel,pages[savedPage+1]);
    next.textContent = !following || following===label ? '다음 →' : following+' →';
    caption.textContent = label+' · '+(savedPage+1)+' / '+pages.length;
  }
  function jump(index, moveFocus=false) {
    if (index < 0 || index >= pages.length) return;
    savedPage = index;
    paint();
    if (moveFocus) {
      const heading = panel.querySelector('h1:not([data-page-hidden]),h2:not([data-page-hidden])');
      const focus = heading?.getClientRects().length ? heading : host;
      focus.tabIndex = -1;
      focus.focus({preventScroll:true});
    }
  }
  function revealTarget(node) {
    const idx = pages.findIndex(page => page.some(item => item===node || item.contains(node) || node.contains(item)));
    if (idx>=0 && idx!==savedPage) jump(idx);
  }
  function measure() {
    frame=0;
    if (!host.isConnected) return;
    availableViewport();
    const focused = panel.contains(document.activeElement) ? document.activeElement : null;
    // The browser blurs display:none controls. Restore a text field after measuring.
    const field = focused?.shadowRoot?.activeElement || focused;
    const editing = field?.matches(busyFields);
    if(editing && focused?.matches('math-scratchpad')) {
      area.classList.add('writing-in-notebook');
      pager.hidden=true;
      return;
    }
    area.classList.remove('writing-in-notebook');
    const selection = editing && typeof field.selectionStart==='number' ? [field.selectionStart,field.selectionEnd] : null;
    panel.querySelectorAll('[data-page-hidden]').forEach(node => node.removeAttribute('data-page-hidden'));
    branches.clear(); pages=[];
    pager.hidden=true;
    area.classList.remove('paged-question');
    const fits = () => Math.max(panel.offsetHeight,panel.scrollHeight) <= host.clientHeight + 1;
    if (fits()) {
      const space = Math.floor((host.clientHeight - panel.offsetHeight) / 2);
      host.style.setProperty('--guide-space', (space >= 55 ? space : 0) + 'px');
      savedPage=0;
      return;
    }
    pager.hidden=false;
    area.classList.add('paged-question');
    const wanted = savedPage;
    let page = [];
    function start(container, children) {
      branches.set(container,children);
      children.forEach(mask);
    }
    function add(node) {
      reveal(node);
      if (fits()) { page.push(node); return; }
      mask(node);
      const currentPage = page;
      if (page.length) {
        currentPage.forEach(mask);
        // Empty structural wrappers can have padding even after masking a child.
        for (const child of branches.get(panel)) mask(child);
        reveal(node);
        // Keep the prompt with its title when only the introduction is on this page.
        const titleOnly = currentPage.length === 1 && currentPage[0].matches('.question-head') &&
          node.matches('.question-body') && node.children.length > 1;
        if (!titleOnly && fits()) { pages.push(currentPage); page=[node]; return; }
        mask(node);
        currentPage.forEach(reveal);
      }
      const children = node.matches(containers + ',[data-text-pieces]') ? Array.from(node.children) : turnTextIntoPieces(node);
      if (children.length) {
        start(node,children);
        children.forEach(add);
      } else {
        if (currentPage.length) {
          pages.push(currentPage);
          currentPage.forEach(mask);
          for (const child of branches.get(panel)) mask(child);
        }
        reveal(node);
        page = [node];
      }
    }
    const roots = Array.from(panel.children).filter(node => {
      if(node.id==='voice-status' && !node.textContent.trim()) return false;
      return getComputedStyle(node).display!=='none';
    });
    start(panel,roots); roots.forEach(add);
    if (page.length) pages.push(page);
    savedPage=Math.min(wanted,Math.max(0,pages.length-1));
    paint();
    if (focused && editing) {
      revealTarget(focused);
      if (field!==document.activeElement && field!==focused?.shadowRoot?.activeElement) field.focus({preventScroll:true});
      if (selection) field.setSelectionRange(...selection);
    } else if (focused?.isConnected) revealTarget(focused);
  }
  function requestMeasure() { if(!frame) frame=requestAnimationFrame(measure); }
  pager.addEventListener('click',event=>{
    const step=event.target.closest('[data-page-step]'); if(step) jump(savedPage+Number(step.dataset.pageStep),true);
  },options);
  panel.addEventListener('load', requestMeasure,{capture:true,...options});
  panel.addEventListener('toggle',requestMeasure,{capture:true,...options});
  window.addEventListener('resize', requestMeasure,options);
  window.visualViewport?.addEventListener('resize',requestMeasure,options);
  window.visualViewport?.addEventListener('scroll',availableViewport,options);
  const mutation = new MutationObserver(requestMeasure);
  mutation.observe(panel,{subtree:true,childList:true,characterData:true});
  mutation.observe(voice,{subtree:true,childList:true,characterData:true});
  const size = new ResizeObserver(entries=>{
    for(const entry of entries){
      if(entry.target===area){
        const {width,height}=entry.contentRect;
        if(width===observedWidth && height===observedHeight) continue;
        observedWidth=width; observedHeight=height;
      }
      requestMeasure();
    }
  });
  size.observe(area); size.observe(panel);
  const notebook=panel.querySelector('math-scratchpad');
  if(notebook?.shadowRoot) {
    notebook.shadowRoot.addEventListener('toggle',requestMeasure,{capture:true,...options});
    notebook.shadowRoot.addEventListener('focusin',requestMeasure,options);
    notebook.shadowRoot.addEventListener('focusout',requestMeasure,options);
  }
  document.fonts?.ready.then(()=>{if(host.isConnected) requestMeasure();});
  if(key!==savedKey){savedKey=key;savedPage=0;}
  measure();
  return {measure,revealTarget,dispose(){mutation.disconnect();size.disconnect();signaler.abort();cancelAnimationFrame(frame);}};
}

export function installQuestionViewport(app,key) {
  active?.dispose(); active=null;
  const area=app.querySelector('.studio-area,.basket-game');
  document.documentElement.classList.toggle('quiz-active',Boolean(area));
  if(!area){savedKey='';savedPage=0;return;}
  availableViewport();
  const panel=area.querySelector(':scope > .panel');
  const phase=panel.id==='feedback'?'feedback':area.querySelector('[data-action=basket-begin]')?'explore':'question';
  active=createDeck(panel,area,key+':'+phase);
}

// Some interactions replace controls in place, then immediately move keyboard focus.
export function revealQuestionControl(node) {
  if(!node || !active) return;
  active.measure();
  active.revealTarget(node);
}
