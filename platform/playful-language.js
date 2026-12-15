import {roleplayLines} from './roleplay-lines.js';
import {speakNarration,stopNarration} from './narration.js?v=66';

// Evidence slips reproduce the facts available in the published story.
// Pinning a slip cannot reveal a key or change a scored response.
const clueBooks={
  'clue-library-01': ['모둠 안내판',[
    ['별 모둠','별 모양 명찰을 단 친구는 동물 책을 골라요.'],
    ['달 모둠','달 모양 명찰을 단 친구는 식물 책을 골라요.'],
    ['내 명찰','내 명찰에 달 모양이 그려져 있어요.']]],
  'clue-library-02': ['분실물 상자',[
    ['빨간 상자','뚜껑을 열었더니 장갑 한 켤레가 들어 있어요.'],
    ['파란 상자','상자 안에 색연필통이 있어요.'],
    ['노란 상자','접어 놓은 수건이 보여요.']]],
  'clue-library-03': ['도서관 안내',[
    ['책장 쪽지','“먼저 책을 고르세요.”'],
    ['대출대 쪽지','“그다음 대출 카드를 쓰세요.”'],
    ['가방 쪽지','“마지막으로 책을 가방에 넣으세요.”']]],
  'clue-library-04': ['텃밭 알림장',[
    ['내일 칸','실내에서 그림을 그리는 날이에요.'],
    ['모레 칸','햇빛 아래 텃밭에 가는 날이에요.'],
    ['준비물 쪽지','햇빛 아래 텃밭에 갈 때에는 모자를 챙겨요.']]],
  'clue-library-05': ['보물 지도의 세 조각',[
    ['출발 표지','“먼저 도서방으로 가요.”'],
    ['길 위 표지','“그다음 텃밭을 지나가요.”'],
    ['보물 표지','“마지막으로 놀이방에서 보물을 찾아요.”']]],
  'clue-library-06': ['책갈피 분실 신고',[
    ['색깔 단서','주인이 남긴 말이에요. “초록색이에요.”'],
    ['무늬 단서','같은 주인이 덧붙였어요. “별 그림이 있어요.”'],
    ['발견한 물건','초록 하트, 노란 별, 초록 별 책갈피가 한 개씩 있어요.']]],
  'clue-library-07': ['체험 준비 안내',[
    ['내 명찰','오늘 나는 색칠 모둠이에요.'],
    ['모둠 안내','“색칠 모둠은 앞치마를 준비해요.”'],
    ['전체 안내','“모든 모둠은 물병을 준비해요.”']]],
  'clue-library-08': ['전시장의 안내판',[
    ['입구','입장 카드를 그림 전시를 보기 전에 받아요.'],
    ['전시실','그림 전시를 본 뒤에 도장 방으로 가요.'],
    ['도장 방','도장을 받은 뒤에 느낌 쪽지를 써요.']]],
  'clue-library-09': ['책 게시판',[
    ['그림 쪽지','“이 책에는 동물 그림이 열 장 있어요.”'],
    ['감상 쪽지','“이 책이 세상에서 가장 재미있어요.”']]],
  'clue-library-10': ['아침 운동장 조사',[
    ['관찰 메모','아침에 직접 보니 운동장 바닥이 젖어 있었어요.'],
    ['날씨 기록','어젯밤 비가 왔는지는 아직 확인하지 못했어요.'],
    ['물 뿌린 기록','누가 운동장에 물을 뿌렸는지도 아직 확인하지 못했어요.']]],
  'clue-library-11': ['바뀐 공연 일정',[
    ['처음 안내','인형극 → 쉬는 시간 → 그림 놀이 순서였어요.'],
    ['바꿀 자리','새 안내에는 “인형극과 그림 놀이의 순서를 서로 바꿉니다.”라고 쓰였어요.'],
    ['가운데 자리','“쉬는 시간은 가운데 그대로 둡니다.”']]],
  'clue-library-12': ['세 권의 책표지',[
    ['토끼 책','동물 이야기예요. 책을 펼쳐 보니 모두 18쪽이에요.'],
    ['기차 책','탈것 이야기예요. 모두 12쪽이에요.'],
    ['사자 책','동물 이야기예요. 모두 30쪽이에요.']]]
};

export const LANGUAGE_ACTIVITY_IDS=Object.freeze([...Object.keys(clueBooks),...Object.keys(roleplayLines)]);
export function languageSpec(question,gameId=question?.gameId){
  const id=question?.questionId || question?.id;
  if(gameId==='clue-library'&&Object.hasOwn(clueBooks,id))return {kind:'investigation',id};
  if(gameId==='kind-dialogue'&&Object.hasOwn(roleplayLines,id))return {kind:'dialogue',id};
  return null;
}
const recentDrafts=new Map();
function draftFor(key){
  if(key && recentDrafts.has(key))return recentDrafts.get(key);
  const draft={pinned:[],index:0,sent:false};
  if(key){
    if(recentDrafts.size>=32)recentDrafts.delete(recentDrafts.keys().next().value);
    recentDrafts.set(key,draft);
  }
  return draft;
}
export function languageScene(q,gameId,boardKey=q?.workspaceKey){
  const spec=languageSpec(q,gameId);
  const board=boardKey?' data-board="'+String(boardKey).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))+'"':'';
  return spec?'<playful-language data-item="'+spec.id+'"'+board+'></playful-language>':'';
}

const styles=`
:host{display:block;min-width:0;font:600 15px/1.35 system-ui,sans-serif;color:#283e34}
*{box-sizing:border-box}section{border:1px solid #afc2ad;background:#f2f6ed;border-radius:12px;padding:7px;display:grid;gap:5px}
header{color:#405840;font-size:14px;font-weight:750}
p{margin:0;overflow-wrap:anywhere}button{min-height:40px;border:1px solid #8ba392;border-radius:8px;background:#fffdf7;color:#283e34;font:inherit;padding:4px 7px;cursor:pointer;touch-action:manipulation}
button:focus-visible{outline:3px solid #745299;outline-offset:1px}
.slips,.actions{display:flex;gap:4px;flex-wrap:wrap}.slips button{flex:1;min-width:0}.slips button[aria-pressed=true]{box-shadow:inset 0 -3px #446546;background:#e2eed9}
.notes{margin:0;display:grid;gap:3px;padding:0;list-style:none}.notes li,.reply{padding:4px 7px;background:#fffdf6;border-left:3px solid #cfa654}
.scene{color:#3a5246}.line{border-left:3px solid #7d9f90;padding-left:6px;color:#263e34}.actions button{flex:1}
@media(max-height:450px){section{padding:4px 6px;gap:3px}:host{font-size:14px}.slips,.actions{gap:3px}}
`;
function make(tag,text,cls){
  const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;
}
function control(caption,listener){const el=make('button',caption);el.type='button';el.addEventListener('click',listener);return el;}

class PlayfulLanguage extends (globalThis.HTMLElement || class {}) {
  connectedCallback(){
    if(this.shadowRoot)return;
    const id=this.dataset.item;
    if(!LANGUAGE_ACTIVITY_IDS.includes(id))return;
    this.draft=draftFor(this.dataset.board?this.dataset.board+'/'+id:'');
    const root=this.attachShadow({mode:'open'}),style=make('style',styles),panel=make('section');
    root.append(style,panel);
    if(Object.hasOwn(clueBooks,id))this.investigate(panel,...clueBooks[id]);
    else this.converse(panel,roleplayLines[id]);
  }

  investigate(panel,title,slips){
    panel.setAttribute('aria-label','단서 수첩');
    const heading=make('header',title),hint=make('p','단서 두 장을 골라 나란히 놓아 봐요.'),
      tabs=make('div',null,'slips'),notes=make('ul',null,'notes');
    notes.setAttribute('aria-live','polite');
    const pinned=this.draft.pinned;
    function draw(){
      for(const [i,tab] of [...tabs.children].entries())tab.setAttribute('aria-pressed',String(pinned.includes(i)));
      notes.replaceChildren(...pinned.map(i=>make('li',slips[i][0]+' · '+slips[i][1])));
    }
    for(const [index,[name]] of slips.entries()){
      const button=control(name,()=>{
        const old=pinned.indexOf(index);
        if(old>=0)pinned.splice(old,1);
        else{if(pinned.length===2)pinned.shift();pinned.push(index);}
        draw();
      });
      button.dataset.slip=index;button.setAttribute('aria-pressed','false');tabs.append(button);
    }
    panel.append(heading,hint,tabs,notes);draw();
  }

  converse(panel,{scene,speaker,lines}){
    panel.setAttribute('aria-label','연습 대화');
    const heading=make('header','말 건네기 · 연습 대화'),setting=make('p',scene,'scene'),
      chosen=make('p','','line'),reply=make('p','','reply'),actions=make('div','','actions'),status=make('span');
    reply.hidden=true;reply.setAttribute('aria-live','polite');
    status.setAttribute('role','status');status.style.fontSize='12px';
    const draft=this.draft;
    const swap=control('다른 말',()=>{
      this.stopSpeech();draft.index=(draft.index+1)%lines.length;draft.sent=false;render();swap.focus({preventScroll:true});
    });
    swap.dataset.line='next';
    const say=control('말 건네기',()=>{
      this.stopSpeech();draft.sent=true;render();
    });say.dataset.say='';
    const listen=control('대화 듣기',()=>{
      const turn=++this.voiceTurn;
      this.speaking=true;
      speakNarration([{text:lines[draft.index][0],lang:'ko-KR'},{text:lines[draft.index][1],lang:'ko-KR'}],{
        onStatus:text=>{if(turn===this.voiceTurn)status.textContent=text||'';}
      }).catch(()=>{}).finally(()=>{if(turn===this.voiceTurn)this.speaking=false;});
    });listen.dataset.listen='';
    function render(){
      chosen.textContent='내 말　“'+lines[draft.index][0]+'”';
      reply.textContent=draft.sent?speaker+'　“'+lines[draft.index][1]+'”':'';
      reply.hidden=!draft.sent;say.disabled=draft.sent;listen.hidden=!draft.sent;
      status.textContent='';
    }
    this.voiceTurn=0;
    actions.append(swap,say,listen);panel.append(heading,setting,chosen,reply,actions,status);render();
  }
  stopSpeech(){if(this.speaking){this.voiceTurn++;this.speaking=false;stopNarration();}}
  disconnectedCallback(){this.stopSpeech();}
}

if(globalThis.customElements&&!customElements.get('playful-language'))customElements.define('playful-language',PlayfulLanguage);
