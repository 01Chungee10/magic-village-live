import { recordTrace, ability, chooseByFit, sessionId } from '../platform/trace.js?v=59';

// Keep a distinct session for each adventure, including when resumed or switched.
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function showItem(draft,itemId) {
  const old=draft.trace, same=old?.itemId===itemId, now=Date.now();
  draft.trace={
    session:typeof old?.session==='string'&&/^post-[a-z0-9-]{3,60}$/.test(old.session)?old.session:'post-'+sessionId(),
    itemId,
    shownAt:same&&Number.isSafeInteger(old.shownAt)&&old.shownAt>0&&old.shownAt<=now?old.shownAt:now,
    tries:same?count(old.tries):count(draft.miss),
    hints:same?count(old.hints):count(draft.help)
  };
}

// Only explicit submissions and requests for help count. Rendering a solved
// screen or showing the solution never produces another successful response.
export function logPost(who,draft,item,fields) {
  const t=draft.trace;
  const hint=fields.event==='hint', event=hint?'hint':t.tries?'retry':'answer';
  const assisted=hint||t.hints>0||!!fields.assisted;
  if(hint)t.hints++;else t.tries++;
  recordTrace({
    who, source:'post', subject:item.subject, skill:item.skill, itemId:item.itemId,
    session:t.session, shownAt:t.shownAt, b:item.b, c:item.c, event, assisted,
    prompt:fields.prompt, response:fields.response, solution:fields.solution,
    context:fields.context,options:fields.options,practice:!!fields.practice,
    correct:hint?null:fields.correct
  });
  t.shownAt=Date.now();
}

// Compare a representative task from each route. Preserve the active game,
// the player's chosen level and the fixed narrative order.
export function suggest(dialog,who,options) {
  dialog.querySelector('.post-fit')?.remove();
  if(!ability(who,'post','math').n)return;
  const fit=chooseByFit(who,'post','math',options);
  if(!fit)return;
  const label=document.createElement('span');
  label.className='post-fit';
  label.textContent='추천';
  dialog.querySelector('button[value="'+fit.level+'"]')?.prepend(label);
}
