import {recordTrace,sessionId} from './platform/trace.js?v=59';
import {learner} from './platform/learner.js';
import {schoolArt} from './pixel/school-art.js';
import {stopNarration} from './platform/narration.js?v=66';

const guides = {math:'abacus', korean:'scroll', english:'lantern', hanja:'brush'};
let availableCoach;
let loadingCoach;

function coach() {
  if (!loadingCoach) {
    loadingCoach = import('./platform/growth-coach.js?v=59').then(module => {
      availableCoach = module.growthChallenge;
      return availableCoach;
    }).catch(() => {
      // An unavailable practice module must never block the scored round.
      loadingCoach = null;
      return null;
    });
  }
  return loadingCoach;
}

function make(tag, className, label) {
  const element = document.createElement(tag);
  element.className = className;
  if (label) element.textContent = label;
  return element;
}

function action(className, label, handler) {
  const button = make('button', className, label);
  button.type = 'button';
  button.addEventListener('click', handler);
  return button;
}

// Keep repeat attempts on the same card together, including closing and reopening it.
function openChallenge(trigger, challenge, next, owner, run) {
  let shownAt;
  stopNarration();
  const dialog = make('dialog', 'skill-practice');
  dialog.setAttribute('aria-labelledby', 'skill-title');
  const header = make('header', 'skill-top');
  const owl = make('img', 'skill-owl');
  owl.src = schoolArt('owl');
  owl.dataset.art46 = 'atlas';
  owl.alt = '';
  owl.width = 49;
  owl.height = 52;
  const close = action('skill-close', '닫기', () => dialog.close());
  header.append(owl, make('strong', '', '바꿔서 풀어 봐요'), close);
  const body = make('div', 'skill-body');
  const title = make('h2', 'skill-title');
  title.id = 'skill-title';
  title.tabIndex = -1;
  const footer = make('footer', 'skill-foot');
  dialog.append(header, body, footer);

  function ask() {
    shownAt=Date.now();
    title.textContent = challenge.prompt;
    body.replaceChildren();
    if (challenge.counters) {
      const tray = make('div', 'skill-fruit');
      tray.setAttribute('role','group');
      tray.setAttribute('aria-label','과일을 누르면 표시하고, 다시 누르면 표시를 지워요.');
      challenge.counters.forEach((fruit,index) => {
        const counter = action('fruit-counter',fruit, () => {
          const marked = counter.getAttribute('aria-pressed') === 'true';
          counter.setAttribute('aria-pressed',String(!marked));
        });
        counter.setAttribute('aria-label', (index+1)+'번째 과일');
        counter.setAttribute('aria-pressed','false');
        tray.append(counter);
      });
      body.append(tray);
    } else if (challenge.context) {
      body.append(make('p', 'skill-context', challenge.context));
    }
    body.append(title);
    const short = challenge.choices.every(label => [...label].length <= 5);
    const choices = make('div', short ? 'skill-choices short' : 'skill-choices');
    choices.style.setProperty('--choice-count', String(challenge.choices.length));
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-labelledby', title.id);
    challenge.choices.forEach((label, index) => {
      choices.append(action('skill-pick', label, () => { if(choices.isConnected) reveal(index); }));
    });
    body.append(choices);
    footer.replaceChildren(make('span', '', '연습이라 점수는 그대로예요.'));
    if (dialog.open) title.focus({preventScroll:true});
  }

  function reveal(index) {
    const success = index === challenge.answer;
    const {who,subject,skill,itemId} = challenge.practice;
    if(learner()!==who){dialog.close();return;}
    try {
      recordTrace({who,source:'practice',subject,skill,itemId,session:run.session,
        prompt:challenge.prompt,context:[challenge.context,challenge.counters?.join(' ')].filter(Boolean).join(' '),
        options:challenge.choices,
        response:challenge.choices[index],solution:challenge.choices[challenge.answer],
        event:run.answered?'retry':'answer',correct:success,assisted:run.answered,practice:true,shownAt,b:0,c:0});
    } catch {
      footer.replaceChildren(make('p','skill-reason','기록을 저장하지 못했어요. 저장 공간을 확인한 뒤 다시 선택해 주세요.'));
      footer.setAttribute('role','alert');
      return;
    }
    run.answered=true;
    title.textContent = success ? '새 문제도 해결했어요!' : '여기서 한 번 더 생각해 봐요';
    const reasoning = success ? challenge.explanation : challenge.feedback?.[index] || challenge.explanation;
    body.replaceChildren(title, make('p', 'skill-picked', '내가 고른 답  ·  ' + challenge.choices[index]),
      make('p', 'skill-reason', reasoning));
    const back = action('skill-back', '풀이로 돌아가기', () => dialog.close());
    const advance = success ? action('skill-go', next.textContent, () => {
      dialog.close();
      if (next.isConnected) next.click();
    }) : action('skill-go', '다시 생각하기', ask);
    footer.replaceChildren(back, advance);
    title.focus({preventScroll:true});
  }

  ask();
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (trigger.isConnected) trigger.focus({preventScroll:true});
  }, {once:true});
  // The owning card leaves the DOM when the active learner or question changes.
  dialog.addEventListener('keydown', event => event.stopPropagation());
  owner.append(dialog);
  dialog.showModal();
  title.focus({preventScroll:true});
}

export function addPracticeAction(next, challenge, owner, stopVoice) {
  const run = {answered:false, session:challenge.practice?.session||
    'transfer-'+sessionId()};
  const trigger = action('skill-launch', '바꿔서 풀기', () => {
    stopVoice?.();
    openChallenge(trigger, challenge, next, owner, run);
  });
  trigger.setAttribute('aria-haspopup', 'dialog');
  next.before(trigger);
}

function setAudioLabels(area) {
  const read = area.querySelector('[data-action="read"]');
  if (read) {
    const label = area.querySelector('.source-question') ? '안내 듣기' : '문제 듣기';
    read.textContent = label;
    read.setAttribute('aria-label', label);
  }
  const explanation = area.querySelector('[data-action="explain"]');
  if (explanation) explanation.textContent = '풀이 듣기';
}

// Runs once for each newly rendered card, before the viewport measures the DOM.
export function mountLessonPlay(app, game, question, round, answer) {
  const area = app.querySelector('.studio-area, .basket-game');
  if (!area || !question || !round) return;
  area.classList.add('lesson-play');
  setAudioLabels(area);
  const guide = answer ? 'npc_owl' : guides[game.subject] || 'lantern';
  area.style.setProperty('--guide', 'url("' + schoolArt(guide) + '")');
  const card = area.querySelector('#feedback');
  if (card && answer) card.dataset.outcome = answer.correct ? 'correct' : 'review';
  if (question.problemImage) return;
  if (!card || !answer) {
    // Warm only the first playable lesson, not the home or original exam sheets.
    void coach();
    return;
  }
  const next = card.querySelector('[data-action="next"]');
  if (!next) return;
  const origin={who:learner(),subject:game.subject,session:round.id};
  function attachPractice(build) {
    if (!build || !next.isConnected) return;
    const challenge = build(question, game.id, answer, game.questions, origin);
    if (!challenge) return;
    addPracticeAction(next, challenge, area);
  }
  if (availableCoach) attachPractice(availableCoach);
  else coach().then(attachPractice);
}
