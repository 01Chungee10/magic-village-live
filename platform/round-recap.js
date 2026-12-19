import {schoolArt} from '../pixel/school-art.js';
import * as Progress from './progress.js';
import {estimate} from './memory-model.js?v=parent-v14-20261015';
import {reviewStatus, DAY_MS} from './retrieval.js?v=54';

export function reviewQueue(games, profile, filter, now) {
  const rows = [];
  const factors = new Map();
  let nextAt = Infinity;
  for(const game of games) {
    if(game.kind!=='quiz' || (filter!=='all' && game.subject!==filter)) continue;
    const history = profile.games[game.id];
    if(!history) continue;
    if(!factors.has(game.subject)) factors.set(game.subject, estimate(profile.games,game.subject).factor);
    const options = {factor:factors.get(game.subject)};
    const counts = {retry:0, hint:0, spaced:0, unknown:0};
    let priority=0, due=0;
    for(const record of Object.values(history.records)) {
      const s = reviewStatus(record,now,options);
      if(s.due) {
        counts[s.reason]++;
        due++;
        priority=Math.max(priority,s.priority);
      } else if(s.last) nextAt=Math.min(nextAt,s.last.at+s.intervalDays*DAY_MS);
    }
    const resume = history.round && !history.round.finished ? history.round : null;
    if(due || resume) rows.push({game,counts,due,priority,resume});
  }
  rows.sort((a,b)=>b.priority-a.priority || b.due-a.due || a.game.id.localeCompare(b.game.id));
  return {rows,nextAt};
}

export function renderReviewShelf(games, who, filter, esc) {
  // Build only on expansion. Never preload the question banks for the shelf.
  const profile=Progress.exportRecords().platform.profiles[who];
  const {rows,nextAt}=reviewQueue(games,profile,filter,Date.now());
  const size=Progress.LEARNERS[who].roundSize;
  const copy = {retry:'다시 도전',hint:'힌트 없이 도전',spaced:'기억 꺼내기',unknown:'지난 문제'};
  const list=rows.map(({game,counts,due,resume})=>{
    const line=Object.entries(counts).filter(([,n])=>n).map(([key,n])=>copy[key]+' '+n+'개').join(' · ');
    const hint=resume?'먼저 하던 놀이를 마쳐요 · '+(resume.index+1)+' / '+resume.ids.length:
      due<size?'한 판 '+size+'문제 중 복습 '+due+'개부터 시작해요.':'이번에는 '+size+'개씩 풀어요.';
    return `<button class="recall-row" data-action="play" data-game="${esc(game.id)}" data-strategy="${resume?.strategy||'review'}" data-purpose="${resume?resume.purpose||'':'review'}">
      <span><strong>${esc(game.title)}</strong>${line?`<span>${line}</span>`:''}<small>${hint}</small></span>
      <b>${resume?'이어 하기':'복습 시작'} ›</b></button>`;
  }).join('');
  const time = Number.isFinite(nextAt) ?
    new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'}).format(nextAt) : '';
  return list+(time?`<p>다음 기억 꺼내기 · ${time}</p>`:'')||'<p>지금은 다시 풀 문제가 없어요.</p>';
}

// Older progress records store 2 for a miss and 8 more on recovery.
// The wallet credits each school or unit-garden problem once, on success.
export const earnedStars=answer=>answer?.correct===true&&answer.earned>0?10:0;

export function roundEvidence(round,records) {
  return round.answers.map((answer,i)=>{
    const event=records[answer.id]?.attempts?.find(t=>t.roundId===round.id);
    const status=!answer.correct?'retry':event?.assisted===false?'solo':event?.assisted===true?'hint':'unknown';
    return {i,status,stars:earnedStars(answer)};
  });
}

export function roundRecap({round,records,game,who,next,teach,extra,offline,notice,practiced,esc}) {
  const items=roundEvidence(round,records);
  const count=status=>items.filter(t=>t.status===status).length;
  const stars=items.reduce((n,t)=>n+t.stars,0);
  const labels={retry:'다시 도전',solo:'도움 없이 정답',hint:'도움받아 정답',unknown:'정답'};
  const firstGroup=items.slice(0,5);
  const focus=firstGroup.find(t=>t.status==='retry'&&!practiced.has(t.i)) ||
    firstGroup.find(t=>t.status==='hint'&&!practiced.has(t.i));
  const back=game.subject==='hanja'?'hanja':game.sourceGroup==='bebsu'?'workbooks':'home';
  const returnLabel={hanja:'한자 수련관',workbooks:'문제집',home:'놀이 고르기'}[back];
  const exam=items.length>5;
  const ranges=exam?Array.from({length:Math.ceil(items.length/5)},(_,i)=>
    `<option value="${i}">${i*5+1}~${Math.min((i+1)*5,items.length)}번</option>`).join(''):'';
  const buttons=items.map(({i,status})=>{
    const done=practiced.has(i);
    return `<button type="button" class="stamp ${status}" data-action="rehearse" data-index="${i}"${i>=5?' hidden':''}
      aria-label="${i+1}번 ${labels[status]}${done?' · 연습 성공':''} 다시 연습">${i+1}${done?'<i aria-hidden="true">✓</i>':''}</button>`;
  }).join('');
  const legend=Object.keys(labels).filter(k=>k==='solo'||count(k)).map(k=>`<span class="${k}">${labels[k]} ${count(k)}</span>`).join('');
  const subtitle=focus?`${focus.i+1}번을 ${focus.status==='hint'?'힌트 없이 풀어 볼까?':'다른 방법으로 풀어 볼까?'}`:
    exam?'연습할 문제 번호를 골라 볼까?':practiced.size?'연습도 해냈어요!':'어떻게 풀었는지 말해 볼까?';
  return `<div class="game-area screen recap-wrap">
    <section class="result recap-card" aria-labelledby="recap-title">
      <div class="recap-banner">
        <img src="${schoolArt('owl')}" width="76" height="80" alt="">
        <div><small>${esc(game.title)} · ${items.length}문제</small><h1 id="recap-title" tabindex="-1">${next?items.length+'문제를 풀었어요.':Progress.LEARNERS[who].name+', 한 판 완성!'}</h1></div>
        ${stars?`<span><img src="${schoolArt('star')}" alt="이번 판에 모은 별" width="30" height="30">+${stars}</span>`:''}
      </div>
      <div class="recap-book">
        <h2>${subtitle}</h2>
        <div class="stamp-legend" aria-label="이번 판 첫 답">${legend}</div>
        <div class="stamp-list ${items.length>5?'exam':''}" role="group" aria-label="연습할 문제 번호">${buttons}</div>
        ${exam?`<label class="recap-range">연습할 번호 <select id="recap-range">${ranges}</select></label>`:
          '<p class="recap-note">번호를 누르면 점수 변화 없이 연습해요.</p>'}
        <div class="recap-actions">
          ${next?`<button type="button" data-action="play" data-game="${esc(next.gameId)}" data-strategy="${esc(next.strategy)}" data-purpose="${esc(next.kind)}">${next.kind==='review'?'복습 이어 풀기':'맞춤 문제 계속 풀기'}</button>`:''}
          ${focus||exam?`<button type="button" data-action="rehearse" data-index="${focus?.i??0}"${focus?'':' hidden'}>${(focus?.i??0)+1}번 연습하기</button>`:''}
          <button type="button" data-action="${back}">${returnLabel}</button>
          <button type="button" data-action="collection">별 선물</button>
        </div>
        <details class="recap-share"${notice?' open':''}><summary>내 말로 설명하기</summary><p>${esc(teach)}</p>
          ${offline?`<p>${esc(offline)}</p>`:''}
          <div class="recap-reflect">${[['발견','새로 알았어'],['재도전','다시 해 볼래'],['이야기','이야기했어']].map(([key,label])=>`<button data-action="reflection" data-reflection="${key}">${label}</button>`).join('')}</div>
          ${notice?`<p role="status">${esc(notice)}</p>`:''}${extra}
        </details>
      </div>
    </section></div>`;
}

export function showStampGroup(root,group){
  const select=root.querySelector('#recap-range');
  if(!select||!Number.isInteger(group)||group<0||group>=select.options.length)return;
  select.selectedIndex=group;
  const visible=[];
  for(const button of root.querySelectorAll('.stamp[data-index]')){
    button.hidden=Math.floor(Number(button.dataset.index)/5)!==group;
    if(!button.hidden&&!button.querySelector('i'))visible.push(button);
  }
  const focus=visible.find(b=>b.classList.contains('retry'))||visible.find(b=>b.classList.contains('hint'));
  const action=root.querySelector('.recap-actions [data-action="rehearse"]');
  action.hidden=!focus;
  const title=root.querySelector('.recap-book h2');
  if(!focus){title.textContent='연습할 문제 번호를 골라 볼까?';return;}
  const number=Number(focus.dataset.index)+1;
  action.dataset.index=focus.dataset.index;
  action.textContent=number+'번 연습하기';
  title.textContent=number+'번을 '+(focus.classList.contains('hint')?'힌트 없이 풀어 볼까?':'다른 방법으로 풀어 볼까?');
}
