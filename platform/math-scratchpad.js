// A worksheet can rerender while a learner enters a number or zooms the picture.
// Keep a bounded set of drafts in this tab only. No draft is sent to the server.
const drafts = new Map();
const svgNS = 'http://www.w3.org/2000/svg';
function draftFor(key) {
  if (!drafts.has(key)) {
    if (drafts.size >= 24) drafts.delete(drafts.keys().next().value);
    drafts.set(key, { strokes: [], note: '', open: false });
  }
  return drafts.get(key);
}
class MathScratchpad extends (globalThis.HTMLElement ?? class {}) {
  connectedCallback() {
    if (this.shadowRoot) return;
    const draft = draftFor(this.dataset.key || this);
    const root = this.attachShadow({mode:'open'});
    root.innerHTML = `<style>
      :host{display:block;width:100%;min-width:0;text-align:left;color:#243f41;font:inherit}
      details{border:1px solid #9fbabb;background:#fff;border-radius:12px;overflow:hidden}
      summary{cursor:pointer;padding:13px 15px;font-weight:bold;min-height:22px}
      .tools{display:flex;align-items:center;justify-content:space-between;padding:0 12px 6px;gap:.6rem}
      .tools span,label{font-size:.95rem}button,textarea{font:inherit;color:inherit}
      button{background:white;border:1px solid #9fbabb;border-radius:8px;min-height:44px;padding:5px 12px;cursor:pointer}
      button:disabled{opacity:.5}svg{display:block;width:calc(100% - 24px);height:clamp(44px,calc(var(--quiz-height, 700px) - 290px),144px);margin:0 12px;touch-action:none;background-color:#f5f9fa;background-image:radial-gradient(#bacccf 1px,transparent 1px);background-size:14px 14px;border:1px solid #adbec0;border-radius:6px;box-sizing:border-box}
      label{display:grid;gap:.3rem;padding:9px 12px}textarea{box-sizing:border-box;width:100%;min-height:44px;resize:none;padding:6px;border:1px solid #91a8a9;border-radius:5px}
      details:has(textarea:focus) :is(.tools,svg){display:none}
      @media(max-height:450px){summary{padding:4px 10px;line-height:1.1;min-height:18px}.tools{padding-bottom:2px}.tools span,label{font-size:14px;line-height:1.2}label{padding:3px 10px;gap:1px}textarea{height:44px}button{min-height:36px}details:focus-within:has(textarea:focus) :is(.tools,svg){display:none}}
      details[data-writing] summary{display:none}.finish{display:none;margin:0 10px 6px}details[data-writing] .finish{display:block}
      :focus-visible{outline:3px solid #105f97;outline-offset:-3px}
    </style><details><summary>계산·그림 연습장</summary><div class="tools"><span>손가락이나 펜으로 그려요.</span><button type="button">한 획 되돌리기</button></div><svg viewBox="0 0 500 200" preserveAspectRatio="none" role="img" aria-label="손그림 연습장"></svg><label>글이나 식으로 적기<textarea maxlength="800" rows="2"></textarea></label><button class="finish" type="button">작성 마침</button></details>`;
    const details=root.querySelector('details'), svg=root.querySelector('svg');
    const undo=root.querySelector('button'), note=root.querySelector('textarea');
    let stroke=null, active=null, line=null;
    function renderStroke(data) {
      const path=document.createElementNS(svgNS,'polyline');
      path.setAttribute('fill','none');path.setAttribute('stroke','#205754');
      path.setAttribute('stroke-width','3');path.setAttribute('stroke-linecap','round');
      path.setAttribute('stroke-linejoin','round');path.setAttribute('points',data.join(' '));
      svg.append(path);return path;
    }
    function position(event) {
      const box=svg.getBoundingClientRect();
      const coord=(value,max)=>Math.round(Math.max(0,Math.min(value,max)));
      return coord((event.clientX-box.left)*500/box.width,500)+','+coord((event.clientY-box.top)*200/box.height,200);
    }
    for (const item of draft.strokes) renderStroke(item);
    details.open=draft.open;note.value=draft.note;undo.disabled=!draft.strokes.length;
    details.ontoggle=()=>{draft.open=details.open;};
    note.oninput=()=>{draft.note=note.value;};
    const finish=root.querySelector('.finish');
    note.onfocus=()=>{details.dataset.writing='';};
    note.onblur=event=>{if(event.relatedTarget!==finish)delete details.dataset.writing;};
    finish.onpointerdown=event=>event.preventDefault();
    finish.onblur=()=>{delete details.dataset.writing;};
    finish.onclick=()=>{delete details.dataset.writing;details.querySelector('summary').focus({preventScroll:true});};
    svg.onpointerdown=event=>{
      if (active!==null || event.button!==0) return;
      event.preventDefault();active=event.pointerId;svg.setPointerCapture(active);
      const point=position(event);
      stroke=[point,point]; draft.strokes.push(stroke); line=renderStroke(stroke);undo.disabled=false;
    };
    svg.onpointermove=event=>{
      if (active!==event.pointerId || !stroke) return;
      const point=position(event);
      if(stroke.at(-1)!==point){stroke.push(point);line.setAttribute('points',stroke.join(' '));}
    };
    svg.onlostpointercapture=()=>{active=null;stroke=null;line=null;};
    undo.onclick=()=>{if(active!==null)return;draft.strokes.pop();svg.lastElementChild?.remove();undo.disabled=!draft.strokes.length;};
  }
}
if (typeof customElements !== 'undefined' && !customElements.get('math-scratchpad')) customElements.define('math-scratchpad',MathScratchpad);
