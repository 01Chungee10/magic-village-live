// Oral or typed practice is intentionally separate from scored recognition items.
import {recordTrace,sessionId} from './trace.js?v=59';
import {learner} from './learner.js';
import {loadCatalog,loadGame} from './catalog.js';
class HanjaRecall extends (globalThis.HTMLElement ?? class {}) {
  connectedCallback(){
    if(this.shadowRoot)return;
    const root=this.attachShadow({mode:'open'});
    root.innerHTML=`<style>
      :host{display:block;margin:16px 0;color:#372e47}
      details{border:1px solid #b6aaca;border-radius:12px;background:white}
      summary{cursor:pointer;font-weight:bold;padding:14px}
      .body{padding:0 16px 16px}.word{font-family:serif;font-size:4rem;text-align:center;margin:.4rem}
      label{display:grid;gap:.4rem}input,button{font:inherit;min-height:44px;border:1px solid #9082a0;border-radius:8px;padding:4px 12px;color:inherit;background:white}
      button{cursor:pointer}button.primary{background:#563d79;color:white;border-color:#563d79}
      .actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:.8rem}p{margin:.6rem 0;line-height:1.5}
      :focus-visible{outline:3px solid #276889;outline-offset:2px}
    </style><details><summary>보기 없이 한자 읽기</summary><div class="body"><p role="status"></p><div class="turn" hidden><p class="word" lang="zh-Hant"></p>
      <p class="context"></p><form><label>이 글자의 소리를 말하거나 적어 보세요.<input aria-label="내가 떠올린 소리" autocomplete="off" maxlength="12"></label><div class="actions"><button class="primary">훈음 확인</button></div></form>
      <section hidden><p class="solution" tabindex="-1"></p><div class="actions"><button class="repeat">다시 연습할래요</button><button class="next primary">다른 글자</button></div></section></div></div></details>`;
    const el=selector=>root.querySelector(selector);
    const details=el('details'),status=el('[role=status]'),turn=el('.turn'),word=el('.word'),form=el('form'),input=el('input'),solution=el('.solution'),section=el('section');
    let cards=[],queue=[],current,shownAt,loading=false;
    const who=this.dataset.who||learner(), seen=new Set();
    const session='recall-'+sessionId();
    const normalize=value=>value.trim().normalize('NFC');
    const next=(focus=true)=>{
      if (!queue.length)queue=[...cards];
      current=queue.shift();shownAt=Date.now();word.textContent=current.glyph;el('.context').textContent=current.context||'';
      form.hidden=false;section.hidden=true;input.value='';
      if(focus)input.focus();
    };
    details.ontoggle=async()=>{
      if(!details.open||cards.length||loading)return;
      loading=true;status.textContent='연습할 글자를 불러오고 있어요.';
      try {
        const catalog=await loadCatalog(),entry=catalog.find(g=>g.id===this.dataset.game&&g.subject==='hanja');
        if(!entry)throw Error('missing');
        const game=await loadGame(entry),byGlyph=new Map();
        for(const q of game.questions){
          if(!q.hanjaCharacter)continue;
          const card=byGlyph.get(q.hanjaCharacter)||{glyph:q.hanjaCharacter};
          card[q.hanjaTask]=q.choices[q.answer];
          if(q.hanjaTask==='sound')card.questionId=q.id;
          if(q.hanjaTask==='sound'&&q.story!=='글자를 보고 한 음절로 읽어 보세요.')card.context=q.story;
          byGlyph.set(card.glyph,card);
        }
        cards=[...byGlyph.values()].filter(c=>c.meaning&&c.sound);
        if(!cards.length)throw Error('empty');
        for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
        status.textContent='혼자 떠올려 보는 연습이에요. 점수에는 들어가지 않아요.';
        turn.hidden=false;next(false);
      }catch{status.textContent='글자를 불러오지 못했어요. 접었다가 다시 열어 주세요.';}
      finally{loading=false;}
    };
    form.onsubmit=e=>{
      e.preventDefault();if(!current||form.hidden||!this.isConnected)return;
      if(learner()!==who){status.textContent='아이가 바뀌었어요. 한자 수련관을 다시 열어 주세요.';return;}
      const own=normalize(input.value);
      // The bank has only single-syllable readings. Never persist free text or
      // infer a wrong answer when a child spoke aloud or only revealed the card.
      const typed=/^[가-힣]$/u.test(own), retry=seen.has(current.questionId);
      try {
        recordTrace({who,source:'practice',subject:'hanja',skill:'보기 없이 한자 읽기',
          itemId:'recall-'+current.questionId,session,
          prompt:current.glyph+'의 독음',context:current.context,
          response:typed?own:'훈음 확인',solution:current.sound,
          event:typed?(retry?'retry':'answer'):'hint',correct:typed?own===normalize(current.sound):null,
          assisted:!typed||retry,practice:true,shownAt,b:0,c:0});
      } catch {
        status.textContent='기록을 저장하지 못했어요. 저장 공간을 확인한 뒤 다시 눌러 주세요.';
        return;
      }
      seen.add(current.questionId);
      status.textContent='혼자 떠올려 보는 연습이에요. 점수에는 들어가지 않아요.';
      solution.textContent=(typed?(own===normalize(current.sound)?'읽는 소리가 같아요. ':'내가 적은 소리 '+own+' · '):'')+current.glyph+'의 훈음은 ‘'+current.meaning+'’예요.';
      form.hidden=true;section.hidden=false;solution.focus();
    };
    el('.repeat').onclick=()=>{queue.splice(Math.min(2,queue.length),0,current);next();};
    el('.next').onclick=()=>next();
  }
}
if(typeof customElements!=='undefined'&&!customElements.get('hanja-recall'))customElements.define('hanja-recall',HanjaRecall);
