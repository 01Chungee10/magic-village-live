import {createDraft, draftResponse, interact, ready, renderActivity} from '../platform/activity-ui.js';

const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Use the learning room's tile indices and shuffle. The host alone scores them.
// The study order is sent only for a memory exercise, where it is the stimulus.
export function mountOrderedActivity(host,question,{submit,requestHint}) {
  const interaction={type:question.interactionType,items:question.tiles??question.items,itemLabels:question.tileLabels,
    ...(question.interactionType==='memory'?{order:question.studyOrder}:{})};
  const q={interaction}, draft=createDraft(q);
  const draw=focus=>{
    host.innerHTML=renderActivity(q,null,draft,escapeText);
    if(focus)host.querySelector(focus)?.focus({preventScroll:true});
  };
  host.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');
    if(!button||button.disabled)return;
    const action=button.dataset.action;
    if(action==='activity-submit'){
      if(ready(q,draft))submit(draftResponse(q,draft));
      return;
    }
    if(action==='activity-reveal'){requestHint();return;}
    interact(q,draft,action,Number(button.dataset.index));
    draw(ready(q,draft)?'[data-action="activity-submit"]':'[data-action="activity-tile"]:not(:disabled)');
  });
  draw();
  return ()=>{
    interact(q,draft,'activity-reveal');
    draw('[data-action="activity-remember"]');
  };
}
