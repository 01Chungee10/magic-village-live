import {languageScene} from './playful-language.js?v=66';
import {playSpec} from './playful-scenes.js';

import {mountMathWorkshop} from './playful-math.js';

const sheet = new URL('./playful.css', import.meta.url).href;
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const svgNS = 'http://www.w3.org/2000/svg';
const recentBoards = new Map();

export function playfulScene(question, gameId, boardKey = question?.workspaceKey) {
  const spec = playSpec(question, gameId);
  if (spec?.kind==='dialogue' || spec?.kind==='investigation') return languageScene(question,gameId,boardKey);
  return spec ? '<playful-scene'+(boardKey?' data-board="'+escape(boardKey)+'"':'')+' data-spec="'+escape(JSON.stringify(spec))+'"></playful-scene>' : '';
}

export function updatePlayfulSelection(container, index) {
  for (const scene of container?.querySelectorAll('playful-scene') || []) scene.selectOption?.(Number(index));
}

function objects(emoji, count) {
  const marks = Array.from({length:count},()=>'<i>'+escape(emoji)+'</i>').join('');
  const alt = count ? Array(count).fill('하나').join(', ') : '비었어요';
  return '<span class="objects" role="img" aria-label="'+alt+'" style="--per-row:'+Math.min(count,10)+'">'+marks+'</span>';
}
function control(key, title, disabled = false) {
  return '<button type="button" data-do="'+key+'"'+(disabled?' disabled':'')+'>'+escape(title)+'</button>';
}
function area(label, body) {
  return '<div class="bin"><small>'+escape(label)+'</small>'+body+'</div>';
}

class PlayfulScene extends (globalThis.HTMLElement || class {}) {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.spec = JSON.parse(this.dataset.spec);
    const saved = recentBoards.get(this.dataset.board);
    this.history = saved?.moves?.slice() || [];
    this.chosen = -1;
    this.acted = false;
    this.attachShadow({mode:'open'});
    this.shadowRoot.innerHTML = '<link rel="stylesheet" href="'+escape(sheet)+'"><section aria-label="문제 놀이판"><header></header><div class="world"></div><footer></footer><span class="sr" role="status"></span></section>';
    this.stage = this.shadowRoot.querySelector('.world');
    this.footer = this.shadowRoot.querySelector('footer');
    this.shadowRoot.addEventListener('click', e => {
      const key = e.target.closest('button')?.dataset.do;
      if (key) this.act(key);
      this.rememberBoard();
    });
    this.shadowRoot.addEventListener('input',()=>this.rememberBoard());
    if (this.spec.kind === 'ink') this.inkPad();
    else if (this.spec.kind === 'workshop') mountMathWorkshop(this,this.spec);
    else this.paint();
    if (saved?.ink && this.spec.kind==='ink') {
      for (const points of saved.ink) {
        const path=document.createElementNS(svgNS,'polyline');
        path.setAttribute('points',points);this.traces.append(path);
      }
      this.footer.querySelector('[data-do="clear"]').disabled=!saved.ink.length;
      if(saved.hidden) this.inkAction('hide');
    }
    if (this.spec.kind==='workshop' && saved?.position!=null) {
      const slider=this.footer.querySelector('input');
      slider.value=saved.position;slider.dispatchEvent(new Event('input'));
    }
    queueMicrotask(()=>{
      if (!this.isConnected) return;
      const host = this.closest('.answer-studio, [data-mode="question"]');
      const selected = host?.querySelector('[data-choice][aria-pressed="true"], [data-answer-index][aria-pressed="true"]');
      if (selected) this.selectOption(Number(selected.dataset.choice ?? selected.dataset.answerIndex));
    });
  }
  disconnectedCallback() { this.rememberBoard(); }
  rememberBoard() {
    const key=this.dataset.board;
    if (!key || !this.shadowRoot) return;
    let snapshot;
    if (this.spec.kind==='ink') snapshot={ink:[...this.traces.children].map(path=>path.getAttribute('points')),hidden:this.stage.querySelector('.guide').hidden};
    else if (this.spec.kind==='workshop') snapshot={position:this.footer.querySelector('input').value};
    else if (['share','transfer','collect','pair'].includes(this.spec.kind)) snapshot={moves:this.history.slice()};
    if (!snapshot) return;
    // Re-rendering a hint or revealing choices may replace the same question.
    // Scope each board to this round and keep only recent unsent experiments.
    recentBoards.delete(key);recentBoards.set(key,snapshot);
    if (recentBoards.size>8) recentBoards.delete(recentBoards.keys().next().value);
  }
  heading(value) { this.shadowRoot.querySelector('header').textContent = value; }
  announce(value) { this.shadowRoot.querySelector('[role=status]').textContent = value; }
  selectOption(index) {
    const valid = Number.isInteger(index) && index >= 0 && index < (this.spec?.options?.length || 0);
    if (!valid) return;
    this.chosen = index;
    this.acted = false;
    this.paint();
  }
  act(key) {
    if (this.spec.kind === 'ink') { this.inkAction(key); return; }
    if (key === 'run') {
      if (this.chosen < 0) return;
      this.acted = true;
    } else if (key === 'undo') {
      this.history.pop();
    } else if (key.startsWith('put-')) {
      this.history.push(Number(key.slice(4)));
    } else return;
    this.paint();
    const replacement = this.shadowRoot.querySelector('[data-do="'+key+'"]:not(:disabled)') || this.shadowRoot.querySelector('button:not(:disabled)');
    replacement?.focus({preventScroll:true});
    if (key === 'run') {
      this.announce(this.spec.cards?.[this.chosen]?.[1] || this.stage.textContent);
    } else {
      this.announce((key==='undo'?'한 번 되돌렸어요. ':'한 번 옮겼어요. ')+'지금까지 '+this.history.length+'번 옮겼어요.');
    }
  }
  paint() {
    const s = this.spec, moves = this.history.length;
    this.stage.className = 'world '+s.kind;
    if (['share','transfer','collect','pair'].includes(s.kind)) {
      let slots, actions;
      const undo = control('undo','↶ 되돌리기',moves === 0);
      if (s.kind === 'share') {
        this.heading('나눔 식당 · 접시를 눌러 하나씩 담아요');
        slots = area('재료',objects(s.emoji,s.total-moves))+'<b aria-hidden="true">→</b><div class="dishes">';
        for (let i = 0; i < s.dishes; i++) {
          const n = this.history.filter(place=>place===i).length;
          slots += '<button type="button" data-do="put-'+i+'" aria-label="'+(i+1)+'번 접시에 하나 담기"'+(moves===s.total?' disabled':'')+'><small>접시 '+(i+1)+'</small>'+objects(s.emoji,n)+'</button>';
        }
        slots += '</div>';
        actions = undo;
      } else if (s.kind === 'pair') {
        const [a,b] = s.groups;
        this.heading('짝꿍 찾기 · 한 쌍씩 데려오세요');
        slots = area(a.label,objects(a.emoji,a.count-moves))+area('만난 짝',objects('🤝',moves))+area(b.label,objects(b.emoji,b.count-moves));
        actions = control('put-0','둘을 짝짓기',moves >= Math.min(a.count,b.count))+undo;
      } else {
        const plus = s.operation === '+';
        const from = s.kind==='collect' ? s.total : plus?s.right:s.left;
        const goal = s.kind==='transfer' && !plus ? s.right : from;
        const into = plus ? s.left : 0;
        const sourceLabel = s.kind==='collect'?'아직 모을 것':plus?'더 가져올 것':'처음 그릇';
        const destLabel = s.kind==='collect'?'내 바구니':plus?'한데 모은 그릇':'옮긴 그릇';
        this.heading(s.kind==='collect'?'수집 탐험 · 하나씩 바구니에 담아요':plus?'두 무리를 한곳으로 모아요':goal+'개를 옮겨 남은 것을 살펴요');
        slots = area(sourceLabel,objects(s.emoji,from-moves))+'<b aria-hidden="true">→</b>'+area(destLabel,objects(s.emoji,into+moves));
        actions = control('put-0',s.kind==='collect'?'하나 담기':'하나 옮기기',moves >= from)+undo;
      }
      this.stage.innerHTML = slots;
      this.footer.innerHTML = actions;
      return;
    }
    if (s.kind === 'actor') {
      const card = s.cards[this.chosen];
      this.heading(s.title);
      const acting = card && this.acted;
      const instruction = s.theme === 'post' ? '보낼 그림 카드를 골라요.'
        : s.theme === 'flag' ? '깃발을 물들일 색을 골라요.' : '보기를 골라 무대에 올려요.';
      const set = acting && card[2]==='inside'?'🎒':s.set;
      let backdrop='<span class="set" aria-hidden="true">'+escape(set)+'</span>';
      if (s.theme==='flag') {
        const color=acting ? ({'🔴':'#dc4552','🔵':'#3981c7','🟢':'#47a05c','🟡':'#efbe38'}[card[0]] || '#fff') : '#fff';
        backdrop='<span class="flag" aria-hidden="true" style="--dye:'+color+'"></span>';
      }
      this.stage.innerHTML = backdrop+'<span class="puppet '+(acting?card[2]:'')+'" aria-hidden="true">'+escape(card?.[0] || '✦')+'</span><span class="line">'+escape(acting?card[1]:card?s.options[this.chosen]:instruction)+'</span>';
      this.footer.innerHTML = control('run',s.action,this.chosen < 0);
      return;
    }
    const spell = s.kind==='spell', blank = spell?'_':'?', chosen = s.options[this.chosen];
    this.heading(spell?'글자 인쇄소':'무늬 공방');
    const pieces = s.line.split(blank);
    this.stage.innerHTML = '<div class="proof">'+escape(pieces[0])+'<mark>'+escape(chosen || '□')+'</mark>'+escape(pieces[1])+'</div>';
    this.footer.innerHTML = '<small>'+(chosen?'다른 보기를 골라 바꿔 볼 수 있어요.':spell?'보기를 골라 빈 활자 칸에 끼워요.':'빈칸에 올 무늬를 골라 끼워요.')+'</small>';
  }
  inkPad() {
    this.heading('먹빛 공방 · 손끝으로 획을 그려요');
    this.stage.className = 'world ink';
    this.stage.innerHTML = '<div class="paper"><span class="guide" aria-hidden="true">'+escape(this.spec.glyph)+'</span><svg viewBox="0 0 100 100" tabindex="0" role="group" aria-label="한자 '+escape(this.spec.glyph)+' 쓰기판. 방향키로 이동, 스페이스로 붓을 내리거나 들어요."><g></g><circle class="nib" r="2.5" cx="50" cy="50"/></svg></div>';
    this.footer.innerHTML = control('hide','본보기 가리기')+control('clear','다시 쓰기',true);
    this.pen = this.stage.querySelector('svg');
    this.traces = this.pen.querySelector('g');
    this.cursor = [50,50];
    const pos = e => {
      const b = this.pen.getBoundingClientRect();
      return [Math.max(0,Math.min(100,(e.clientX-b.left)*100/b.width)),Math.max(0,Math.min(100,(e.clientY-b.top)*100/b.height))];
    };
    this.pen.addEventListener('pointerdown', e=>{
      if (this.pointer != null || e.button !== 0) return;
      this.pointer=e.pointerId;
      this.pen.setPointerCapture(e.pointerId);
      this.startStroke(pos(e));
    });
    this.pen.addEventListener('pointermove',e=>{if (this.pointer===e.pointerId) this.continueStroke(pos(e));});
    const end=e=>{if (this.pointer===e.pointerId) {this.pointer=null;this.stroke=null;this.rememberBoard();}};
    this.pen.addEventListener('pointerup',end);
    this.pen.addEventListener('pointercancel',end);
    this.pen.addEventListener('lostpointercapture',end);
    this.pen.addEventListener('blur',()=>{if (this.pointer==null) this.stroke=null;});
    this.pen.addEventListener('keydown',e=>{
      if (this.pointer!=null) return;
      const delta = {ArrowUp:[0,-4],ArrowDown:[0,4],ArrowLeft:[-4,0],ArrowRight:[4,0]}[e.key];
      if (delta) {
        e.preventDefault();
        this.cursor=this.cursor.map((n,i)=>Math.max(0,Math.min(100,n+delta[i])));
        const nib=this.pen.querySelector('circle');
        nib.setAttribute('cx',this.cursor[0]);nib.setAttribute('cy',this.cursor[1]);
        this.continueStroke(this.cursor);
        this.rememberBoard();
      } else if (e.key===' ' && !e.repeat) {
        e.preventDefault();
        if (this.stroke) {this.stroke=null;this.announce('붓을 들었어요.');}
        else {this.startStroke(this.cursor);this.announce('붓을 내렸어요.');}
        this.rememberBoard();
      }
    });
  }
  startStroke(point) {
    this.stroke=document.createElementNS(svgNS,'polyline');
    this.stroke.setAttribute('points',point.join(',')+' '+[point[0]+0.02,point[1]].join(','));
    this.traces.append(this.stroke);
    this.footer.querySelector('[data-do="clear"]').disabled=false;
  }
  continueStroke(point) {
    if(this.stroke) this.stroke.setAttribute('points',this.stroke.getAttribute('points')+' '+point.map(n=>n.toFixed(1)).join(','));
  }
  inkAction(key) {
    if(key==='hide') {
      const guide=this.stage.querySelector('.guide');
      guide.hidden=!guide.hidden;
      this.footer.querySelector('[data-do="hide"]').textContent=guide.hidden?'본보기 겹쳐 보기':'본보기 가리기';
    } else if (key==='clear') {
      this.traces.replaceChildren();this.stroke=null;
      this.footer.querySelector('[data-do="clear"]').disabled=true;
      this.pen.focus({preventScroll:true});
    }
  }
}
if (globalThis.customElements && !customElements.get('playful-scene')) customElements.define('playful-scene',PlayfulScene);
