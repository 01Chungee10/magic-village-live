// Preference can only be set by the explicit "이 모습 고르기" action.
// Store just one validated variant per learner on this browser.
const temporary=new Map();
export const selectionKey=who=>'magic-village-look-v1:'+who;

export function readPick(who){
  if(temporary.has(who))return temporary.get(who);
  try{
    const val=localStorage.getItem(selectionKey(who));
    if(['0','1','2'].includes(val))return Number(val);
  }catch{}
  return null;
}
export function savePick(who,variant){
  if(!['tae','se'].includes(who)||![0,1,2].includes(variant))throw Error('알 수 없는 선택이에요.');
  try{
    localStorage.setItem(selectionKey(who),String(variant));
    temporary.delete(who);
  }catch{temporary.set(who,variant);}
}
export const isTemporary=who=>temporary.has(who);

// Resolve the profile icon relative to this module, including under a Pages prefix.
export function showBadges(buttons){
  for(const button of buttons){
    const id=button.dataset.learner;
    if(id!=='tae'&&id!=='se')continue;
    const look=readPick(id);
    const active=button.querySelector('.look-badge');
    if(look===null){active?.remove();continue;}
    const badge=active||document.createElement('span');
    badge.className='look-badge';
    badge.setAttribute('aria-hidden','true');
    badge.style.backgroundImage='url("'+new URL('./assets/'+id+'-small.webp',import.meta.url).href+'")';
    badge.style.backgroundPosition='0% '+(look*50)+'%';
    if(!active)button.prepend(badge);
  }
}
