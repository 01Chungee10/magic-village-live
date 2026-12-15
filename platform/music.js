// Music is opt-in per browser. Keep the same player as activities replace their DOM.
const key = 'magic-village:background-music:v1';
const source = new URL('../assets/audio/village.mp3?v=66', import.meta.url);
const music = new Audio();
music.preload = 'none';
music.loop = true;
music.volume = .7;
let enabled = false;
let speaking = false;
let away = false;
let waiting = false;
let generation = 0;
try { enabled = localStorage.getItem(key) === 'on'; } catch { /* Session only. */ }

const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = new URL('./music.css?v=66', import.meta.url).href;
document.head.append(css);
const control = document.createElement('div');
control.id = 'village-music';
// Shadow styles isolate the button from each game's answer and navigation rules.
const ui = control.attachShadow({mode:'open'});
ui.innerHTML = `<style>
 :host {display:inline-flex;align-items:center;justify-content:center;flex:none;vertical-align:middle}
 button {border-radius:12px;border:2px solid #ab91c7;background:#3a2b57;color:#fff3d7;
  box-shadow:inset 0 -3px #21173c,0 2px #10092577;box-sizing:border-box;cursor:pointer;
  font:inherit;font-size:16px;line-height:1;white-space:nowrap;padding:0;
  min-width:44px;height:44px;display:flex;align-items:center;justify-content:center;
  touch-action:manipulation;-webkit-tap-highlight-color:transparent}
 button[aria-pressed=true]{background:#ffda83;border-color:#fff0b1;color:#372448;
  box-shadow:inset 0 -3px #d19042,0 2px #10092577}
 button:focus-visible{outline:3px solid #83ffe4;outline-offset:2px}
 button:active{transform:translateY(1px)}
 svg{width:23px;height:23px;flex:none}
 button[aria-pressed=true] path:last-child{display:none}
 button span{display:none}
 :host([data-label]) button span{display:inline}
 :host([data-label]) button{padding:0 11px;gap:6px}
 output{position:fixed;top:max(env(safe-area-inset-top),12px);left:50%;transform:translateX(-50%);
  font:16px/1.4 system-ui,sans-serif;background:#241736;color:white;border:1px solid #fc8;
  border-radius:10px;max-width:75vw;padding:9px 14px;z-index:90;pointer-events:none}
 output:empty{display:none}
 @media(max-width:490px){:host([data-label]) button span{display:none}:host([data-label]) button{padding:0}}
</style><button type="button" aria-label="배경음악" aria-pressed="false">
 <svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">
  <path d="M8 17V6l12-3v12M8 10l12-3"/><ellipse cx="5" cy="18" rx="3" ry="2.5" fill="currentColor"/>
  <ellipse cx="17" cy="16" rx="3" ry="2.5" fill="currentColor"/><path d="M3 3l18 18"/>
 </svg><span>배경음악</span></button><output role="status"></output>`;
const button = ui.querySelector('button');
const notice = ui.querySelector('output');
function paint() {
  button.setAttribute('aria-pressed', String(enabled));
  button.title = enabled ? '배경음악 끄기' : '배경음악 켜기';
}
function remember() {
  try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* Session only. */ }
}
function sync() {
  const request = ++generation;
  paint();
  waiting = false;
  if (!enabled || speaking || document.hidden || away) {
    music.pause();
    return;
  }
  if (!music.paused) return;
  if (!music.src || music.error) music.src = source.href;
  music.play().catch(error => {
    if (generation !== request || error.name === 'AbortError') return;
    if (error.name === 'NotAllowedError') {
      // A previously enabled preference is not permission to bypass autoplay.
      waiting = true;
      return;
    }
    enabled = false;
    paint();
    notice.textContent = '배경음악을 불러오지 못했어요.';
    setTimeout(() => { notice.textContent = ''; }, 3600);
  });
}
button.addEventListener('click', event => {
  event.stopPropagation();
  enabled = !enabled;
  remember();
  sync();
});
function retry() { if (waiting) sync(); }
window.addEventListener('click', retry);
window.addEventListener('keydown', retry);
window.addEventListener('village:narration', e => {
  speaking = !!e.detail;
  sync();
});
window.addEventListener('pagehide', () => { away = true; sync(); });
window.addEventListener('pageshow', () => { if (away) { away = false; sync(); } });
document.addEventListener('visibilitychange', sync);
window.addEventListener('storage', e => {
  if (e.key !== key && e.key !== null) return;
  enabled = e.newValue === 'on';
  sync();
});

// Stay in the toolbar flow, away from choices, drag targets and the keyboard.
function mount() {
  if (control.isConnected) return;
  const bar = document.querySelector('#entry-world, #town .ribbon, #closet .bar, #root .top, #quiz .qtop, #app>.head, #app>.room>.head, #story header, #post footer')
    || document.querySelector('#app .bench-header, #app .answer-studio .question-head')
    || document.querySelector('#app .user-controls, #app .userbar');
  if (!bar) return;
  control.toggleAttribute('data-label',bar.id==='entry-world'||bar.matches('.ribbon'));
  bar.append(control);
  if (bar.matches('#post footer')) bar.insertBefore(control, bar.querySelector('#hint'));
}
mount();
new MutationObserver(mount).observe(document.body, {childList:true,subtree:true});
sync();
