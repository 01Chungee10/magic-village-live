import {recordTrace,sessionId} from './trace.js?v=59';
import {learner} from './learner.js';
// Original, unscored problem strings. Each changes the unknown while preserving
// the same addition relationship, then invites the learner to transfer it.
const tasks=[
  ['다 합치면','화단에 핀 꽃이 6송이였어요. 오늘 3송이가 더 피었어요.','지금 핀 꽃은 몇 송이일까요?',6,3,9,2,'처음 핀 꽃과 오늘 핀 꽃을 함께 세어요.'],
  ['얼마나 늘었을까','어제 핀 꽃이 6송이였어요. 오늘 다시 세니 9송이예요.','새로 핀 꽃은 몇 송이일까요?',6,3,9,1,'6부터 9가 될 때까지 새로 놓은 돌만 세어요.'],
  ['처음으로 돌아가면','오늘 꽃이 3송이 더 피었어요. 지금 핀 꽃은 9송이예요.','어제부터 피어 있던 꽃은 몇 송이일까요?',6,3,9,0,'9송이에서 오늘 핀 3송이를 잠시 가려 보아요.'],
  ['새로운 이야기','작은 배에 손님이 4명 있었어요. 선착장에서 4명이 더 탔어요.','이제 배에 몇 명이 타고 있을까요?',4,4,8,2,'먼저 타고 있던 사람과 나중에 탄 사람을 모아요.'],
  ['더 탄 사람','다음 배에는 손님이 4명 있었어요. 몇 명이 더 타니 10명이 되었어요.','선착장에서 탄 사람은 몇 명일까요?',4,6,10,1,'4명에서 시작해서 10명이 되기까지 필요한 수를 찾아요.'],
  ['처음 탄 사람','마지막 배에 손님 2명이 더 탔어요. 지금 손님이 모두 7명이에요.','처음 배에 있던 손님은 몇 명일까요?',5,2,7,0,'7명에서 나중에 탄 두 사람을 빼고 생각해요.']
];
class NumberLab extends (globalThis.HTMLElement ?? class {}) {
  connectedCallback(){
    if(this.shadowRoot)return;
    const root=this.attachShadow({mode:'open'});
    root.innerHTML=`<style>
      :host{display:block;min-width:0;margin:12px 0}details{border:1px solid #a4c5ba;border-radius:14px;background:#f8fcf8;color:#203f38;text-align:left}
      summary{padding:14px 16px;cursor:pointer;font-weight:bold}article{padding:0 16px 16px;max-width:620px}
      h3,p{margin:0 0 .6rem;line-height:1.5}.tokens{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;max-width:224px;list-style:none;padding:0;margin:.7rem 0}
      .tokens i{display:block;border:1px solid #8caf9f;min-height:26px;border-radius:5px;background:#fff}.tokens i.on{background:radial-gradient(circle,#286b58 0 8px,#e3f3eb 9px)}
      .tools,.submit{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:.7rem 0}button,input{font:inherit;color:inherit;min-height:44px;border:1px solid #8eaea0;border-radius:8px;background:white;padding:5px 10px}
      input{width:4em}.primary{background:#255f50;color:#fff}.status{background:#eaf4eb;padding:9px;border-radius:6px}.status:empty{display:none}button:disabled{opacity:.55}button,summary{cursor:pointer} :focus-visible{outline:3px solid #185990}
    </style><details><summary>수학 실험실 · 같은 수로 다른 문제 풀기</summary><article><p class="progress"></p><h3 tabindex="-1"></h3><p class="story"></p><p class="ask"></p>
      <div class="tokens" aria-hidden="true">${'<i></i>'.repeat(10)}</div><div class="tools"><button class="less">돌 하나 빼기</button><output aria-live="polite"></output><button class="more">돌 하나 놓기</button></div>
      <form class="submit"><label>내 답 <input aria-label="내 답" inputmode="numeric" pattern="[0-9０-９]{1,2}" maxlength="2" required></label><button class="primary">확인</button></form>
      <button class="tip">생각할 단서</button> <button class="work">풀이 보기</button><p class="status" role="status"></p><button class="next" hidden>다음 문제</button></article></details>`;
    const el=s=>root.querySelector(s);let step=0,count=0,tries=0,helped=false,shownAt=0,session=sessionId();
    const who=learner();
    el('details').addEventListener('toggle',()=>{if(!shownAt&&el('details').open)shownAt=Date.now()});
    function log(event,response,correct){
      const t=tasks[step];
      recordTrace({who,subject:'math',source:'practice',skill:'같은 수로 다른 문제 풀기',itemId:'number-lab-'+step,session,
       event,prompt:t[1]+' '+t[2],solution:String(t[3+t[6]]),response,correct,practice:true,assisted:helped,shownAt:shownAt||Date.now(),
       context:'돌 '+count+'개',b:null,c:0});
    }
    function draw(){
      [...root.querySelectorAll('.tokens i')].forEach((token,i)=>token.classList.toggle('on',i<count));
      el('output').value=count+'개';el('.less').disabled=count===0;el('.more').disabled=count===10;
    }
    function render(focus){
      tries=0;helped=false;shownAt=focus?Date.now():0;
      if(step===0)session=sessionId();
      const t=tasks[step];count=0;draw();el('.progress').textContent=(step+1)+' / '+tasks.length+' · 점수 없는 연습';
      el('h3').textContent=t[0];el('.story').textContent=t[1];el('.ask').textContent=t[2];
      el('.status').textContent='';el('input').value='';el('.next').hidden=true;el('.next').textContent=step===tasks.length-1?'처음부터 다시':'다음 문제';
      if(focus)el('h3').focus();
    }
    function solution(t){
      const [a,b,sum,unknown]=t.slice(3,7);
      return (unknown===2?a+' + '+b+' = '+sum:unknown===1?sum+' − '+a+' = '+b:sum+' − '+b+' = '+a)+'. '+t[7];
    }
    el('.less').onclick=()=>{if(count>0)count--;draw();};el('.more').onclick=()=>{if(count<10)count++;draw();};
    el('.tip').onclick=()=>{helped=true;log('hint','생각할 단서',null);el('.status').textContent=tasks[step][7];};
    el('.work').onclick=()=>{helped=true;log('hint','풀이 보기',null);el('.status').textContent=solution(tasks[step]);el('.next').hidden=false;};
    el('form').onsubmit=e=>{
      e.preventDefault();const t=tasks[step],n=Number(el('input').value.normalize('NFKC'));
      log(tries++?'retry':'answer',String(n),n===t[3+t[6]]);shownAt=Date.now();
      if(n===t[3+t[6]]){el('.status').textContent='맞았어요. '+solution(t);el('.next').hidden=false;}
      else{el('.status').textContent='다시 살펴봐요. '+t[7];el('input').select();}
    };
    el('.next').onclick=()=>{step=(step+1)%tasks.length;render(true);};render(false);
  }
}
if(typeof customElements!=='undefined'&&!customElements.get('number-lab'))customElements.define('number-lab',NumberLab);
