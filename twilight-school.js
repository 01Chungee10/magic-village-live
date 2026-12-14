import {schoolArt} from './pixel/school-art.js';
import {looks} from './pixel/sprites.js';
import {readPick,selectionKey} from './pixel/preferences.js';

// The app owns profile changes and replaces its markup on each round. Update
// just the two sprite rows here, so switching pages never changes a saved look.
const ids=['tae','se'];
function syncLooks(){
  for(const who of ids){
    document.documentElement.style.setProperty('--'+who+'-row',((readPick(who)??0)*50)+'%');
  }
}
syncLooks();
document.documentElement.style.setProperty('--lamp-icon','url("'+schoolArt('lantern')+'")');
document.documentElement.style.setProperty('--berry-icon','url("'+schoolArt('strawberry')+'")');
document.documentElement.style.setProperty('--bunny-icon','url("'+schoolArt('bunny')+'")');
window.addEventListener('pageshow',syncLooks);
window.addEventListener('storage',event=>{
  if(!event.key || ids.some(who=>event.key===selectionKey(who)))syncLooks();
});

// The legacy profile dialog is recreated on every opening.
function stylePicker(){
  for(const button of document.querySelectorAll('#modal .profile-choice[data-profile]')){
    const who=button.dataset.profile;
    if(!ids.includes(who))continue;
    const name=looks[who][readPick(who)??0];
    const label=button.querySelector('small');
    if(label)label.textContent=name;
    button.querySelector('.fairy-portrait')?.setAttribute('aria-label',name);
  }
}
if(document.getElementById('app')){
  const pickerObserver=new MutationObserver(records=>{
    if(records.some(row=>Array.from(row.addedNodes).some(node=>node.id==='modal')))stylePicker();
  });
  pickerObserver.observe(document.body,{childList:true});
}
