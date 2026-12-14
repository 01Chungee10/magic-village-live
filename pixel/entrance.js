import {learner,selectLearner} from '../platform/learner.js';
import {readPick,selectionKey} from './preferences.js';
import {looks,people} from './sprites.js';

const faces=[...document.querySelectorAll('[data-person],[data-learner]')];
const whoOf=b=>b.dataset.person||b.dataset.learner;
const personInUrl=new URL(location.href).searchParams.get('who');
if(['tae','se'].includes(personInUrl))selectLearner(personInUrl);
if(location.search) history.replaceState(history.state,'',location.pathname+location.hash);

function show(who){
  for(const button of faces){
    const id=whoOf(button),look=readPick(id)??0;
    button.style.setProperty('--row',look*50+'%');
    button.setAttribute('aria-pressed',String(id===who));
    if(button.dataset.person)button.ariaLabel=people[id]+' 선택 · '+looks[id][look];
    button.classList.remove('wave');
  }
  for(const link of document.querySelectorAll('[data-route]')){
    const url=new URL(link.href);
    url.searchParams.set('who',who);
    link.href=url.href;
  }
  window.dispatchEvent(new CustomEvent('village-profile',{detail:who}));
}
for(const button of faces){
  button.addEventListener('click',()=>{
    const who=whoOf(button);
    selectLearner(who);
    show(who);
    const hero=document.querySelector('[data-person="'+who+'"]');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const pose=new Image();
      pose.src=new URL('./assets/'+who+'-actions.webp',import.meta.url).href;
      pose.decode().then(()=>{
        if(hero.getAttribute('aria-pressed')==='true')hero.classList.add('wave');
      }).catch(()=>{});
    }
  });
  button.addEventListener('animationend',()=>button.classList.remove('wave'));
}
show(learner());
addEventListener('pageshow',()=>show(learner()));
addEventListener('storage',e=>{
  if(!e.key||['sparkle-learner-v1',selectionKey('tae'),selectionKey('se')].includes(e.key))show(learner());
});
