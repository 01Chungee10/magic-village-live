import {mountQuestionPages,openSheetReader} from './question-pages.js?v=54';
import {speakNarration,stopNarration} from '../platform/narration.js';
import {playfulScene,updatePlayfulSelection} from '../platform/playful.js';
import {renderCountPicture} from '../platform/count-picture.js';
import {mountOrderedActivity} from './ordered-activity.js';
import {marineArt,characterArt,cohesiveArt,rewardArt} from '../platform/cohesive-art-v46.js?v=cohesive-v46-20261105';
import {SPECIES,CARE} from './garden-state.js';
import {mountContentWorld} from './content-world-v45.js?v=interiors-v45-20261105';
import {contentArt,decorateCountedObjects} from '../platform/content-art-v45.js?v=interiors-v45-20261105';
import {WORLD_DESTINATIONS,artPath,worldLocation} from '../platform/world-art-v40.js?v=storybook-v44-20261104';
import {applyNumericKey, normalizeNumericDraft, numericDraftReady} from '../platform/numeric-keypad.js';
import {mountPondExperience} from './pond-experience.js?v=cohesive-v46-20261105';
import {mountCareerExplorer} from './career-ui.js?v=cohesive-v46-20261105';
import {STORY_QUESTS, STORY_DISTRICTS, findStory, recommendedStories, describeStoryForSpeech, storyCompletionText} from './story-quests.js';
import {FAIRY_STYLES, findFairyStyle, fairyPortrait, loadFairyStyle, saveFairyStyle} from './fairy-styles-v11.js?v=cohesive-v46-20261105';
// DOM-driven game HUD, designed for readable mobile buttons and accessibility.
// It never scores an answer: the established learning platform remains authoritative.
function nativeProgressArt(answered,total){
 if(!Number.isInteger(total)||total<=0)return 'seed';
 const count=Number.isFinite(answered)?Math.min(total,Math.max(0,Math.floor(answered))):0;
 return count===0?'seed':count>=total?'bloom':count/total<.5?'sprout':'bud';
}
export function createVillageUI({root, sendToUnity, sendRequest, banner, decorate, badgeArt}) {
  if (!root || typeof sendToUnity !== 'function' || typeof sendRequest !== 'function')
    throw new TypeError('village UI needs an element and bridge callbacks');
  root.innerHTML = [
    '<section id="village-info" class="vh-card" aria-label="마을 상태">',
    ' <div class="vh-avatar" aria-hidden="true"></div>',
    ' <div class="vh-meta"><h2 id="vh-name">마법마을</h2>',
    ' <p><span id="vh-area">내 마을</span><span class="vh-old-stars" hidden> · 옛 별 <span id="vh-stars">0</span>개</span></p>',
    ' <div class="vh-resource-hud" aria-label="과목별 모은 배움 재료">',
    '  <span title="수학 수정">💎<b data-hud-resource="math">0</b></span>',
    '  <span title="국어 꽃잎">🌸<b data-hud-resource="korean">0</b></span>',
    '  <span title="영어 깃털">🪶<b data-hud-resource="english">0</b></span>',
    '  <span title="한자 먹방울">🖋️<b data-hud-resource="hanja">0</b></span>',
    ' </div>',
    ' <p id="vh-progress">오늘도 나만의 속도로 탐험해요</p>',
    ' <p id="vh-outfit" class="vh-outfit">✨ 장식 없음 · 선물 가게에서 꾸며요</p></div>',
    '</section>',
    '<p id="vh-help" class="vh-help">바닥을 터치해 이동하고 친구를 만나보세요.</p>',
    '<nav id="village-controls" aria-label="마법마을 바로가기">',
    ' <button id="vh-home" class="vh-action" type="button" aria-current="page"><span>🏡</span>내 마을</button>',
    ' <button id="vh-plaza" class="vh-action" type="button"><span>🌷</span>가족 광장</button>',
    ' <button id="vh-quest" class="vh-action" type="button"><span>✨</span>이야기 모험</button>',
    ' <button id="vh-bebsu" class="vh-action vh-challenge-action" type="button"><span>🏆</span>내 시험지와 오답</button>',
    '</nav>',
    '<nav id="vh-learning-districts" aria-label="마법마을 학습 지역">',
    ' <button class="vh-district" data-district="math" type="button">🔢 수와 길이 비교하기</button>',
    ' <button class="vh-district" data-district="korean" type="button">📖 국어 낱말과 문장 읽기</button>',
    ' <button class="vh-district vh-hanja-district" data-district="hanja" type="button">📜 한자 뜻과 소리 맞히기</button>',
    ' <button class="vh-district" data-district="english" type="button">🌍 생활 영어 연습하기</button>',
    ' <button class="vh-district" data-district="kma" type="button">🏆 수학 경시대회 시험지</button>',
    ' <button class="vh-district" data-district="practice" type="button">🧩 수학 25문제 연습</button>',
    ' <button class="vh-district" data-district="academy" type="button">🪄 마법학교</button>',
    ' <button class="vh-district" data-district="growth" type="button">🌟 과목별 기록과 단계</button>',
    '</nav>',
    '<aside id="vh-world-shortcuts" aria-label="마법마을 특별 장소">',
    ' <button id="vh-map" type="button" class="vh-shortcut">🗺️ 모험 지도</button>',
    ' <button id="vh-garden" type="button" class="vh-shortcut">🌱 나무·꽃 키우기</button>',
    ' <button id="vh-pond" type="button" class="vh-shortcut">🐠 물고기 먹이 주기</button>',
    ' <button id="vh-ocean" type="button" class="vh-shortcut vh-ocean-shortcut">🌊 바다 생물 관찰하기</button>',
    ' <button id="vh-adaptive" type="button" class="vh-shortcut vh-learning-shortcut">🧠 오늘의 맞춤 문제</button>',
    ' <button id="vh-more" type="button" class="vh-shortcut" aria-expanded="false" aria-controls="vh-extra-tools">🧭 더 둘러보기</button>',
    ' <div id="vh-extra-tools" hidden>',
    ' <button id="vh-run" type="button" class="vh-shortcut" aria-pressed="false">🏃 달리기</button>',
    ' <button id="vh-hop" type="button" class="vh-shortcut">🪽 살짝 날기</button>',
    ' <button id="vh-motion" type="button" class="vh-shortcut" aria-pressed="false">🍃 움직임 줄이기</button>',
    ' <button id="vh-wave" type="button" class="vh-shortcut">👋 인사</button>',
    ' <button id="vh-wardrobe" type="button" class="vh-shortcut">🎀 요정 스타일</button>',
    ' <button id="vh-shop" type="button" class="vh-shortcut">🎁 별 상점</button>',
    ' <button id="vh-friends" type="button" class="vh-shortcut">💞 마을 친구들</button>',
    ' <button id="vh-ecology" type="button" class="vh-shortcut">🌿 복습 기록</button>',
    ' <button id="vh-career" type="button" class="vh-shortcut">🏛️ 직업과 하는 일 알아보기</button>',
    ' <a id="vh-records" class="vh-shortcut vh-record-link" href="../learning.html?view=workbooks" aria-label="상세 문제집과 학습기록 열기">📚 학습기록</a>',
    ' <a id="vh-parent-dashboard" class="vh-shortcut vh-record-link" href="../learning.html?view=parents" aria-label="보호자 학습 대시보드 열기">👪 보호자 대시보드</a>',
    ' <button id="vh-pose" type="button" class="vh-shortcut" aria-pressed="false" hidden>🎭 8방향 시안</button>',
    ' </div>',
    '</aside>',
    '<p id="village-toast" role="alert" hidden></p>',
    '<div id="vh-first-visit" class="vh-first-visit" role="status" aria-live="polite" aria-atomic="true" hidden></div>',
    '<div id="village-dialog-wrap" hidden aria-busy="false">',
    ' <section class="vh-dialog" role="dialog" aria-modal="true" aria-labelledby="vh-title">',
    '  <header class="vh-dialog-title"><h2 id="vh-title" tabindex="-1">배움 이야기</h2>',
    '    <span class="vh-progress" id="vh-counter"></span></header>',
    '  <div class="vh-dialog-body" id="vh-body"></div>',
    '  <footer class="vh-dialog-footer"><button class="vh-secondary" id="vh-listen" type="button">🔊 읽어줘</button>',
    '   <button class="vh-secondary" id="vh-hint" type="button" hidden>💡 힌트</button>',
    '   <button class="vh-secondary" id="vh-exit" type="button">잠깐 쉬기</button>',
    '   <p class="vh-small" id="vh-note">답을 찾아가는 과정도 소중해요.</p></footer>',
    ' </section>',
    '</div>'
  ].join('');
  root.dataset.who = 'tae';
  // Production navigation uses the same approved illustrated props as the Unity
  // village. The unfinished eight-direction art toggle is not child-facing.
  const districtLabels = {
    math:'수와 길이 비교하기',korean:'국어 낱말과 문장 읽기',english:'생활 영어 연습하기',hanja:'한자 뜻과 소리 맞히기',pond:'물고기 먹이 주기',ocean:'바다 생물 관찰하기',career:'직업과 하는 일 알아보기',
    kma:'수학 경시대회 시험지',practice:'수학 25문제 연습',academy:'마법학교',growth:'과목별 기록과 단계'
  };
  for(const [key, title] of Object.entries(districtLabels)){
    const destination=root.querySelector('[data-district="'+key+'"]');
    if(!destination)continue;
    const icon=document.createElement('img');
    if(!banner)icon.src=artPath(key,'../');
    icon.alt='';icon.width=30;icon.height=30;icon.loading='lazy';
    const name=document.createElement('span');name.textContent=title;
    destination.replaceChildren(icon,name);
  }
  const $ = id => root.querySelector('#' + id);
  const ui = {
    name:$('vh-name'), area:$('vh-area'), stars:$('vh-stars'),
    progress:$('vh-progress'), outfit:$('vh-outfit'), help:$('vh-help'),
    home:$('vh-home'), plaza:$('vh-plaza'), quest:$('vh-quest'), bebsu:$('vh-bebsu'),
    adaptive:$('vh-adaptive'), shop:$('vh-shop'), friends:$('vh-friends'), ecology:$('vh-ecology'), pose:$('vh-pose'), shortcuts:$('vh-world-shortcuts'),
    dialog:$('village-dialog-wrap'), title:$('vh-title'),
    counter:$('vh-counter'), body:$('vh-body'), exit:$('vh-exit'),
    listen:$('vh-listen'), hint:$('vh-hint'), note:$('vh-note'), controls:$('village-controls'),
    toast:$('village-toast')
  };
  let who = 'tae', zone = 'home', gameId = '', question = null;
  let phase = 'explore', busy = false, lastFocus = null, voiceText = '';
  let requestNumber = 0, pendingRequest = '', sessionRounds = 0;
  let mostRecentRoundId = '', reinforcementStars = 0;
  const resourceMeta={math:['💎','수정'],korean:['🌸','꽃잎'],english:['🪶','깃털'],hanja:['🖋️','먹방울']};
  const resourceBalancesByWho={tae:null,se:null};
  let gainedFromAnswer=[];
  const waterBrowse={pond:{filter:'all',page:0},ocean:{filter:'all',page:0}};
  let pondExperience=null,pondRefresh=null,pondSession=null,pondRuntimePrefix='';
  let blenderViewer=null,contentWorld=null;
  const disposeBlenderViewer=()=>{
    const viewer=blenderViewer;
    blenderViewer=null;
    viewer?.destroy();
  };
  const disposePond=()=>{const active=pondExperience;pondExperience=null;pondRefresh=null;active?.destroy();};
  const syncPondActions=()=>{if(phase==='pond')for(const control of ui.body.querySelectorAll('[data-pond-action]'))control.disabled=control.dataset.pondAction==='blocked'||!pondExperience?.running;};
  const firstVisitSeen=new Set();
  let firstVisitTimer=0;
  let experimentalArt=false;
  // Decorative stories never change the authoritative host's questions, stars or IRT.
  let activeStory=null;
  let shopCategory='light', shopData=null, adaptiveSubject='math', adaptiveGrade='';
  let contentTarget=ui.body;
  let questionPages=null,narrationParts=null,voiceRun=0,reading=false;
  function stopVoice() {
    voiceRun++;stopNarration();window.speechSynthesis?.cancel();reading=false;
    const status=ui.dialog.querySelector('.vh-voice-status');
    if(status)status.textContent='';
    ui.listen.textContent=narrationParts?'읽어주기':'읽어줘';
  }
  function readLesson(parts) {
    if(!parts?.length)return;
    const run=++voiceRun;
    reading=true;ui.listen.textContent='읽기 멈춤';
    speakNarration(parts,{onStatus:message=>{
      if(run!==voiceRun)return;
      const status=ui.dialog.querySelector('.vh-voice-status');
      if(status)status.textContent=message||'';
    }}).catch(()=>{
      const status=ui.dialog.querySelector('.vh-voice-status');
      if(run===voiceRun&&status)status.textContent='소리를 다시 들어 보세요.';
    }).finally(()=>{
      if(voiceRun===run){reading=false;ui.listen.textContent='다시 듣기';}
    });
  }
  function pageLesson() {
    questionPages=mountQuestionPages(ui.body);
    contentTarget=questionPages.flow;
    const status=label('span','','vh-voice-status');
    status.setAttribute('role','status');
    ui.dialog.querySelector('.vh-dialog-title').append(status);
    ui.listen.textContent='읽어주기';
  }
  let revealOrder=null;
  let reducedMotion=Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  function renderMotionControl(){
    root.dataset.reducedMotion=String(reducedMotion);
    $('vh-motion').setAttribute('aria-pressed',String(reducedMotion));
    $('vh-motion').textContent='🍃 움직임 줄이기';
  }
  renderMotionControl();
  const theme = value => {
    ui.dialog.dataset.theme=value;
    ui.dialog.querySelector('.vh-dialog').dataset.theme=value;
  };
  const retiredRequests = new Set();
  const children = {tae:'태희', se:'세희'};
  const nextId = () => 'webui-' + (++requestNumber);
  const label = (tag, text, className) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = String(text ?? '');
    decorate?.(element);
    return element;
  };
  const button = (text, onClick, css = 'vh-option') => {
    const element = label('button', text, css);
    element.type = 'button';
    element.addEventListener('click',onClick);
    return element;
  };
  function scenicBanner(area, description='') {
    if(banner)return banner(area,description);
    if(worldLocation(area)){
      const scene=label('figure','','vh-area-banner vh-v40-world-banner');
      const image=document.createElement('img');
      image.src=artPath(area,'../');
      image.alt='';image.loading='lazy';image.decoding='async';
      image.width=256;image.height=352;
      scene.append(image);
      if(description)scene.append(label('figcaption',description,'vh-area-caption'));
      return scene;
    }
    if(area==='hanja'){
      const scene=label('figure','','vh-area-banner vh-hanja-banner');
      scene.append(label('strong','📜 漢字','vh-hanja-banner-glyph'));
      if(description)scene.append(label('figcaption',description,'vh-area-caption'));
      return scene;
    }
    const allowed=new Set(['math','korean','english','kma','practice','academy','growth','garden','shop']);
    if(!allowed.has(area))return null;
    const scene=label('figure','','vh-area-banner');
    const image=document.createElement('img');
    image.src='./assets/illustrations/'+area+'.webp';
    image.alt='';image.loading='lazy';image.decoding='async';
    image.width=720;image.height=290;
    scene.append(image);
    if(description)scene.append(label('figcaption',description,'vh-area-caption'));
    return scene;
  }
  let toastTimer;
  function announce(message) {
    ui.toast.textContent = message;
    ui.toast.hidden = !message;
    clearTimeout(toastTimer);
    if(banner&&message)toastTimer=setTimeout(()=>{ui.toast.hidden=true},4500);
    if (message) console.warn('[마법마을]', message);
  }
  function showFirstVisitBonus(bonus) {
    if(!bonus||!bonus.locationId||!bonus.amounts||typeof bonus.amounts!=='object')return;
    const key=who+':'+bonus.locationId;
    if(firstVisitSeen.has(key))return;
    const parts=Object.entries(resourceMeta).map(([id,[emoji]])=>{
      const n=Number(bonus.amounts[id]);
      return Number.isSafeInteger(n)&&n>0?emoji+' +'+n:null;
    }).filter(Boolean);
    if(!parts.length)return;
    firstVisitSeen.add(key);
    const toast=$('vh-first-visit');
    toast.replaceChildren(label('strong','🎁 첫 방문 선물!','vh-first-visit-title'),label('span',String(bonus.label||'새로운 장소'),'vh-first-visit-place'),label('span',parts.join('  '),'vh-first-visit-amounts'));
    toast.hidden=false;
    toast.classList.remove('vh-first-visit-enter');
    void toast.offsetWidth;
    toast.classList.add('vh-first-visit-enter');
    // AREA_OPEN renders the habitat after this callback. Put the reward in the
    // dialog's normal flow on the next microtask, never over the fish/buttons.
    queueMicrotask(()=>{
      if(ui.dialog.hidden)return;
      ui.body.querySelector('.vh-first-visit-inline')?.remove();
      const inline=label('div','','vh-first-visit-inline');
      inline.setAttribute('role','status');
      inline.append(label('strong','🎁 첫 방문 선물'),
       label('span',String(bonus.label||'새로운 장소')),
       label('span',parts.join('  ')));
      for(const child of inline.children)decorate?.(child,true);
      ui.body.prepend(inline);
      toast.hidden=true;
    });
    window.clearTimeout(firstVisitTimer);
    firstVisitTimer=window.setTimeout(()=>{
      toast.hidden=true;toast.classList.remove('vh-first-visit-enter');
      ui.body.querySelector('.vh-first-visit-inline')?.remove();
    },6500);
  }
  function request(action, extra = {}) {
    if (busy) return;
    busy = true;
    ui.dialog.setAttribute('aria-busy','true');
    const requestId=nextId(); pendingRequest=requestId;
    return Promise.resolve().then(()=>sendRequest({
      action, requestId, gameId, area:zone, ...extra
    })).catch(e => {
      if(retiredRequests.has(requestId))return;
      pendingRequest='';
      busy = false;
      ui.dialog.setAttribute('aria-busy','false');
      announce(e?.message || '요청에 문제가 발생했어요.');
    });
  }
  function setZone(next) {
    if (phase !== 'explore' || busy || root.dataset.ready!=='true' || zone===next) return;
    if (root.dataset.lite==='true') {
      announce('가벼운 2D 모드에서는 학습 지역과 특별 장소를 선택해요. 자유 이동은 3D 마을에서 할 수 있어요.');
      return;
    }
    busy=true; ui.home.disabled=ui.plaza.disabled=ui.quest.disabled=ui.bebsu.disabled=true;
    zone = next;
    ui.home.setAttribute('aria-current',next === 'home'?'page':'false');
    ui.plaza.setAttribute('aria-current',next === 'plaza'?'page':'false');
    ui.area.textContent = next === 'plaza' ? '가족 공용 광장' : '나의 마을';
    ui.help.removeAttribute('data-travel');
    ui.help.textContent = root.dataset.lite==='true' ?
      '학습 지역을 골라 모험을 시작해요.' : next === 'plaza' ?
      '함께 피운 꽃을 구경하고 우체국 친구를 만나보세요.' :
      '바닥을 터치해 이동하고 친구를 만나보세요.';
    sendToUnity(next === 'plaza' ? 'GO_PLAZA' : 'GO_HOME');
  }

  let careGarden=null, runActive=false;
  function collapseTools(){ $('vh-extra-tools').hidden=true;$('vh-more').setAttribute('aria-expanded','false'); }
  $('vh-more').addEventListener('click',()=>{
    if(!safeExplore())return;
    const expanded=$('vh-extra-tools').hidden;
    $('vh-extra-tools').hidden=!expanded;$('vh-more').setAttribute('aria-expanded',String(expanded));
  });
  const safeExplore=()=>phase==='explore'&&!busy&&root.dataset.ready==='true';
  const syncAvatarStyle=()=>{
    const selected=loadFairyStyle(who);
    root.dataset.avatarStyle=selected;
    sendToUnity('AVATAR_STYLE:'+selected);
    return selected;
  };
  function showFairyWardrobe(){
    if(!safeExplore())return;
    open();resetBody();phase='wardrobe';theme('scroll');root.dataset.mode='wardrobe';
    const selected=loadFairyStyle(who);
    ui.title.textContent='🎀 '+(who==='se'?'세희':'태희')+'의 요정 스타일';
    ui.counter.textContent='5가지 · 모두 무료';
    ui.note.textContent='별·문제·성장 기록과 관계없이 자유롭게 바꿀 수 있어요.';
    voiceText='원래 요정의 얼굴과 의상은 그대로 두고 주위에 꽃과 별빛을 더해요.';
    const hint=paragraph('원화의 얼굴과 머리, 별·달 장식은 그대로 유지해요. 꽃·별·책 등 분위기 장식을 골라 보세요.','vh-story vh-story-intro');
    hint.id='vh-wardrobe-intro';
    const options=label('div','','vh-style-grid');
    const entries=[];
    for(const style of FAIRY_STYLES){
      const card=label('button','','vh-style-card');
      card.type='button';card.dataset.style=style.id;
      card.setAttribute('aria-label',style.name+' 선택');
      const portrait=label('span','','vh-style-portrait');
      const source=document.createElement('img');
      source.src=fairyPortrait(who);source.alt='';source.width=124;source.height=124;
      source.loading='lazy';source.decoding='async';
      portrait.append(source,label('span',style.icon,'vh-style-motif'));
      const words=label('span','','vh-style-words');
      words.append(label('strong',style.name,'vh-style-name'),
        label('span',style.detail,'vh-style-description'));
      const selectedState=label('span','','vh-style-selected');
      card.append(portrait,words,selectedState);
      card.addEventListener('click',()=>{
        const saved=saveFairyStyle(who,style.id);
        root.dataset.avatarStyle=style.id;
        sendToUnity('AVATAR_STYLE:'+style.id);
        for(const entry of entries) {
          const active=entry.style.id===style.id;
          entry.card.setAttribute('aria-pressed',String(active));
          entry.state.textContent=active?'✓ 선택됨':'고르기';
        }
        if(!saved)announce('이 기기에서는 꾸미기 선택을 저장하지 못했어요. 화면에서는 사용할 수 있어요.');
      });
      options.append(card);entries.push({style,card,state:selectedState});
    }
    for(const entry of entries){
      const current=entry.style.id===selected;
      entry.card.setAttribute('aria-pressed',String(current));
      entry.state.textContent=current?'✓ 선택됨':'고르기';
    }
    ui.body.append(options,button('🏡 마을로 돌아가기',close,'vh-wide'));
    ui.listen.hidden=false;ui.title.focus({preventScroll:true});
  }
  $('vh-wardrobe').addEventListener('click',showFairyWardrobe);
  // A short illustrated story precedes the EXISTING AREA_OPEN screen. Never
  // grant a reward or open a new learning round from this narrative layer.
  function storyChoice(story) {
    if(!story||!safeExplore()&&phase!=='map'&&phase!=='story')return;
    phase='story';open();resetBody();theme('scroll');root.dataset.mode='story';
    ui.title.textContent=story.emoji+' '+story.title;
    ui.counter.textContent='내가 만드는 마법 이야기';
    ui.note.textContent='선택하지 않아도 괜찮아요. 별·기록은 기존 배움터 그대로예요.';
    voiceText=describeStoryForSpeech(story);
    const art=scenicBanner(story.district,story.guide+'가 기다리고 있어요');
    if(art)ui.body.append(art);
    paragraph(story.intro,'vh-story vh-story-intro');
    paragraph('어떤 길을 선택할까요?','vh-prompt');
    const choices=label('div','','vh-story-choices');
    for(const choice of story.choices){
      if(choice==='나중에 해 보기'){
        choices.append(button('🍃 다음에 하기',close,'vh-story-option vh-story-skip'));
        continue;
      }
      choices.append(button('✨ '+choice,()=>{
        if(busy)return;
        activeStory={...story,choice,learner:who};
        voiceText=describeStoryForSpeech(story,choice);
        travelToDistrict(story.district);
      },'vh-story-option'));
    }
    ui.body.append(choices);
    ui.body.append(button('🌿 그냥 마을에서 놀기',close,'vh-secondary vh-story-skip'));
    ui.listen.hidden=false;
    ui.title.focus({preventScroll:true});
  }
  let preferredGameId='';
  function travelToDistrict(id,preferred='') {
    preferredGameId=preferred;
    // A map selection guides the 3D fairy to the real building. Learning
    // appears only after Unity reaches the building's approach hotspot.
    // Lite mode lacks locomotion, so its accessible subject list opens directly.
    if(root.dataset.lite==='true'||id==='growth'||id==='ocean'){
      return request('AREA_OPEN',{district:id});
    }
    const chosenStory=activeStory;
    close();activeStory=chosenStory;
    // A readable wayfinding caption supplements small signs inside the Unity build.
    // It is UI-only, not a substitute for the real destination/hotspot.
    ui.help.dataset.travel='true';
    ui.help.textContent='🧭 '+(districtLabels[id]||'배움터')+'로 이동 중 · 건물 앞에 도착하면 시작해요!';
    sendToUnity('GO_TO_DISTRICT:'+id);
  }
  function storyMap() {
    if(!safeExplore()&&phase!=='map'&&phase!=='story')return;
    phase='map';open();resetBody();theme('scroll');root.dataset.mode='map';
    ui.title.textContent='🗺️ 마법마을 모험 지도';
    ui.counter.textContent='어디든 갈 수 있어요';
    ui.note.textContent='원하는 곳부터 시작해요. 오늘 쉬었다가 내일 놀아도 괜찮아요.';
    voiceText='마음에 드는 장소를 골라서 마법 친구들의 이야기를 들어 보아요.';
    paragraph('장소를 눌러 바로 이동해요. 지도를 옆으로 넘기면 더 많은 장소가 보여요.','vh-story vh-story-intro');
    const blenderMenu=label('details','','vh-blender-map-details');
    const blenderSummary=label('summary','🏰 새 마을 전체 모습 보기');
    const blenderHost=label('div','','vh-blender-stage');
    const blenderPoster=document.createElement('img');
    blenderPoster.className='vh-blender-map-poster';
    blenderPoster.src='../assets/blender-v48/storybook-poster-v48.webp';
    blenderPoster.alt='Blender로 새롭게 꾸민 수와 길이 비교하기, 국어 낱말과 문장 읽기, 연못의 모험 지도';
    blenderHost.append(blenderPoster);
    const mapNote=label('p','3D로 지도를 둘러볼 수 있어요. 아래 장소 카드로도 이동할 수 있어요.','vh-v48-map-note');
    blenderMenu.append(blenderSummary,blenderHost,mapNote);
    ui.body.append(blenderMenu);
    // Only load the second GPU renderer after an explicit request. Existing Unity gameplay
    // stays authoritative; every destination also has a real button below this map.
    let mapLoading=false;
    blenderMenu.addEventListener('toggle',async()=>{
      if(!blenderMenu.open){
        // A collapsed map must not keep a second WebGL renderer running beside Unity.
        disposeBlenderViewer();
        blenderHost.dataset.blenderReady='false';
        mapNote.textContent='3D로 지도를 둘러볼 수 있어요. 아래 장소 카드로도 이동할 수 있어요.';
        return;
      }
      if(mapLoading||blenderViewer)return;
      mapLoading=true;mapNote.textContent='입체 지도를 준비하고 있어요. 잠시 후 회전하거나 장소를 고를 수 있어요.';
      try{
        const {mountBlenderWorld}=await import('../platform/blender-v41-world.js?v=visual-v48-20261112');
        if(!blenderMenu.isConnected||!blenderMenu.open)return;
        const viewer=await mountBlenderWorld(blenderHost,{
          modelUrl:'../assets/blender-v48/sparkle-magic-world-v48.glb',
          mode:'map',
          autoAnimate:!reducedMotion,
          onDestination:id=>travelToDistrict(id)
        });
        if(!blenderMenu.isConnected||!blenderMenu.open){
          viewer.destroy();blenderHost.dataset.blenderReady='false';return;
        }
        blenderViewer=viewer;
        mapNote.textContent='손가락이나 방향키로 회전해요. 건물이나 아래 장소 버튼으로 이동할 수 있어요.';
      }catch(error){
        // WebGL, offline, timeout or detached DOM must never block the accessible map.
        blenderHost.replaceChildren(blenderPoster);
        blenderHost.dataset.blenderReady='false';
        mapNote.textContent='입체 지도를 열 수 없어요. 그림과 아래 장소 버튼은 계속 사용할 수 있어요.';
      }finally{mapLoading=false;}
    });
    const entries=label('div','','vh-map-district-buttons vh-v40-map');
    for(const place of WORLD_DESTINATIONS.filter(item=>!['garden','plaza'].includes(item.id))){
      const entry=button('',()=>travelToDistrict(place.id),'vh-map-district-entry vh-v40-map-place');
      entry.setAttribute('aria-label',place.name+' · '+place.hint);
      const image=document.createElement('img');
      image.src=artPath(place.id,'../');image.alt='';image.loading='lazy';image.decoding='async';
      image.width=256;image.height=352;
      entry.append(image,label('strong',place.name,'vh-v40-map-label'),label('small',place.hint,'vh-v40-map-hint'));
      entries.append(entry);
    }
    ui.body.append(entries);
    const featured=new Set(recommendedStories(who).map(item=>item.id));
    const cards=label('div','','vh-story-map');
    for(const story of STORY_QUESTS){
      const card=label('article','','vh-story-card');
      const art=scenicBanner(story.district);if(art)card.append(art);
      const badge=label('div',(featured.has(story.id)?'💖 추천 · ':'')+STORY_DISTRICTS[story.district],'vh-story-zone');
      const title=label('h3',story.emoji+' '+story.title,'vh-story-name');
      const detail=label('p',story.learning,'vh-story-detail');
      const start=button('만나러 가기 →',()=>storyChoice(story),'vh-story-go');
      card.append(badge,title,detail,start);
      cards.append(card);
    }
    const stories=label('details','','vh-v40-more-stories');
    stories.append(label('summary','✨ 친구들과 이야기 모험 보기'),cards);
    ui.body.append(stories);
    const free=label('details','','vh-story-freeroam');
    const heading=label('summary','🌳 문제 없이 자유롭게 탐험하기');
    free.append(heading);
    const paths=label('div','','vh-story-paths');
    for(const [name,command] of [['🌳 열매 숲','GO_ORCHARD'],['🦋 꽃 초원','GO_MEADOW'],['✨ 별빛 언덕','GO_HILL'],['🧺 소풍길','GO_PICNIC'],['🌱 나의 정원','GO_GARDEN']])
      paths.append(button(name,()=>{close();sendToUnity(command);},'vh-garden-slot'));
    free.append(paths);ui.body.append(free);
    ui.title.focus({preventScroll:true});
  }
  $('vh-map').addEventListener('click',()=>{if(safeExplore())storyMap();});
  $('vh-garden').addEventListener('click',()=>{if(safeExplore())request('GARDEN_OPEN',{slot:-1});});
  $('vh-run').addEventListener('click',()=>{
    if(!safeExplore())return;runActive=!runActive;
    $('vh-run').setAttribute('aria-pressed',String(runActive));$('vh-run').textContent=runActive?'🚶 걷기':'🏃 달리기';
    sendToUnity('RUN_TOGGLE');
  });
  $('vh-hop').addEventListener('click',()=>{if(safeExplore())sendToUnity('HOP');});
  $('vh-motion').addEventListener('click',()=>{
    if(!safeExplore())return;
    reducedMotion=!reducedMotion;
    renderMotionControl();
    pondExperience?.setReducedMotion(reducedMotion);
    sendToUnity(reducedMotion?'MOTION_LOW':'MOTION_FULL');
  });
  $('vh-wave').addEventListener('click',()=>{if(safeExplore())sendToUnity('WAVE');});
  ui.friends.addEventListener('click',()=>{if(safeExplore())request('RELATIONSHIP_OPEN');});
  ui.ecology.addEventListener('click',()=>{if(safeExplore())request('ECOLOGY_OPEN');});
  $('vh-pond').addEventListener('click',()=>{if(safeExplore())travelToDistrict('pond');});
  $('vh-ocean').addEventListener('click',()=>{if(safeExplore())request('OCEAN_OPEN');});
  $('vh-career').addEventListener('click',()=>{if(safeExplore())travelToDistrict('career');});
  function showGarden(data) {
    if(!data.garden)return;
    careGarden=data.garden;open();resetBody();phase='garden';theme('garden');root.dataset.mode='garden';
    ui.title.textContent='🌱 '+(zone==='plaza'?'함께 가꾸는 정원':'나의 나무·꽃 정원');
    ui.counter.textContent='씨앗은 자유롭게 골라요';
    ui.note.textContent='다음에 와도 그대로예요. 쉬는 동안 시들지 않아요.';
    ui.listen.hidden=false;voiceText='씨앗을 심고, 물과 햇빛과 노래로 나무와 꽃을 키워요.';
    if(data.gardenMessage)paragraph(data.gardenMessage,'vh-feedback');
    const selected=Number.isInteger(data.gardenSlot)?data.gardenSlot:-1;
    const grid=label('div','','vh-garden-grid');
    for(let slot=0;slot<8;slot++) {
      const plant=careGarden.plants.find(p=>p.slot===slot), kind=plant&&SPECIES[plant.species];
      const text=plant?kind.emoji+' '+kind.title+' '+plant.stage+'/'+kind.steps:'🌰 '+(slot+1)+'번 흙자리';
      const b=button(text,()=>request('GARDEN_OPEN',{slot}),'vh-garden-slot');
      b.setAttribute('aria-pressed',String(selected===slot));grid.append(b);
    }
    ui.body.append(grid);
    if(selected<0||selected>7) {paragraph('빈 흙자리를 골라 씨앗을 심어요. 자라는 식물도 눌러 보세요.','vh-story');return;}
    const plant=careGarden.plants.find(p=>p.slot===selected);
    if(!plant) {
      paragraph((selected+1)+'번 자리에서 무엇을 키울까요?','vh-prompt');
      const seeds=label('div','','vh-garden-grid');
      for(const [species,kind] of Object.entries(SPECIES))
        seeds.append(button(kind.emoji+' '+kind.title,()=>request('GARDEN_PLANT',{slot:selected,species}),'vh-garden-slot'));
      ui.body.append(seeds);
    } else {
      const kind=SPECIES[plant.species],finished=plant.stage>=kind.steps;
      const scene=label('figure','','vh-growing-scene');
      scene.setAttribute('aria-label',kind.title+' 성장 모습');
      const visual=label('div','','vh-growing-plant');
      const art=plant.stage===0?'seed':plant.stage===1?'sprout':plant.stage===2?'bud':null;
      if(art){const image=document.createElement('img');image.src=cohesiveArt('icons',art);image.alt='';visual.append(image);}
      else {
        const image=document.createElement('img');
        image.src=plant.species.startsWith('flowers_')?cohesiveArt('scenery',plant.species):'../assets/storybook-v44/icons/garden.png';
        image.alt=kind.title;visual.append(image);
      }
      visual.style.setProperty('--plant-scale',String(.65+.35*plant.stage/kind.steps));
      scene.append(visual,label('figcaption',plant.stage===0?'내가 심은 씨앗':plant.stage===1?'작은 새싹':plant.stage===2?'쑥쑥 자라는 중':finished?'내가 가꾼 '+kind.title:'더 크게 자라는 '+kind.title));
      if(data.action==='GARDEN_CARE'){
        const effect=label('span',['💧','☀️','🎵'][(plant.stage-1)%3],'vh-care-effect');
        effect.setAttribute('aria-hidden','true');scene.append(effect);
        scene.dataset.cared='true';
      }
      ui.body.append(scene);
      const progress=document.createElement('progress');progress.max=kind.steps;progress.value=plant.stage;
      progress.setAttribute('aria-label',kind.title+' 성장 '+plant.stage+'/'+kind.steps);ui.body.append(progress);
      paragraph(finished?'내가 가꾼 '+kind.title+'! 마을에서도 구경해요.':
        kind.title+'에게 '+['물을','햇빛을','노래를'][plant.stage%3]+' 선물해 주세요.','vh-prompt');
      if(!finished) {
        const actions=label('div','','vh-garden-care');
        for(const [index,name] of ['💧 물주기','☀️ 햇빛','🎵 노래'].entries()) {
          const b=button(name,()=>request('GARDEN_CARE',{slot:selected,care:CARE[index],expectedStage:plant.stage}),'vh-garden-slot');
          b.disabled=index!==plant.stage%3;actions.append(b);
        }
        ui.body.append(actions);
      }
      if(!banner)ui.body.append(button('🧚 정원으로 걸어가기',()=>{close();sendToUnity('GO_GARDEN');},'vh-wide'));
    }
  }
  ui.home.addEventListener('click',()=>setZone('home'));
  ui.plaza.addEventListener('click',()=>setZone('plaza'));
  ui.quest.addEventListener('click',()=>{
    if(safeExplore())storyChoice(recommendedStories(who)[0]);
  });
  ui.bebsu.addEventListener('click',()=>{
    if (safeExplore()) request('AREA_OPEN',{district:'bebsu'});
  });
  root.querySelectorAll('[data-district]').forEach(control=>{
    control.addEventListener('click',()=>{
      if(phase!=='explore'||busy||root.dataset.ready!=='true')return;
      travelToDistrict(control.dataset.district);
    });
  });
  ui.shop.addEventListener('click',()=>{
    if (phase==='explore'&&!busy&&root.dataset.ready==='true') request('SHOP_OPEN');
  });
  ui.pose.addEventListener('click',()=>{
    if(phase!=='explore'||busy||root.dataset.ready!=='true')return;
    experimentalArt=!experimentalArt;
    ui.pose.setAttribute('aria-pressed',String(experimentalArt));
    ui.pose.textContent=experimentalArt?'🎨 고화질 원화':'🎭 8방향 시안';
    root.dataset.prototypeArt=experimentalArt?'eight':'premium';
    sendToUnity(experimentalArt?'ART_PREVIEW8':'ART_PREMIUM');
    announce(experimentalArt?
      '8방향 독립 원화 시안이에요. 고해상도 최종본은 아직 추가 작업이 필요해요.':'고화질 캐릭터 원화로 돌아왔어요.');
  });
  ui.adaptive.addEventListener('click',()=>{
    if (phase==='explore'&&!busy&&root.dataset.ready==='true') {
      adaptiveGrade=who==='se'?'K':'G1';adaptiveSubject='math';
      request('ADAPTIVE_OFFER',{subject:adaptiveSubject,grade:adaptiveGrade});
    }
  });
  root.addEventListener('pointerdown', e => { if (e.target.closest('button,input,select,a,.vh-dialog')) sendToUnity('UI_POINTER'); },true);
  root.addEventListener('pointerup', e => { if (e.target.closest('button,input,select,a,.vh-dialog')) sendToUnity('UI_POINTER'); },true);
  ui.exit.addEventListener('click',close);
  let stepHintTrigger=null;
  function askForHint(trigger) {
    if (phase!=='question' || busy) return;
    stepHintTrigger=trigger;
    request('HINT');
  }
  ui.hint.addEventListener('click',()=>askForHint(question?.cue||revealOrder ? null : ui.hint));
  root.addEventListener('keydown',event=>{
    if (ui.dialog.hidden) return;
    if (event.key==='Escape') {event.preventDefault();close();return;}
    if (event.key!=='Tab' || event.composedPath().some(el=>['math-scratchpad','playful-scene','playful-language'].includes(el.localName))) return;
    const controls=[...ui.dialog.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter(el=>!el.hidden&&!el.disabled&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
    if(!controls.length)return;
    const first=controls[0],last=controls.at(-1);
    if(!controls.includes(document.activeElement)) {
      event.preventDefault();(event.shiftKey?last:first).focus();return;
    }
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  function speakLine(text,lang) {
    if (!('speechSynthesis' in window)) {
      announce('이 브라우저에서는 음성 읽어주기를 지원하지 않아요.'); return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.onerror=event=>{if(event.error!=='interrupted'&&event.error!=='canceled')announce('소리가 들리지 않으면 도움 버튼을 눌러 글자로 확인해요.');};
    utterance.rate = who === 'se' ? 0.84 : 0.94;
    window.speechSynthesis.speak(utterance);
  }
  ui.listen.addEventListener('click',()=>{
    if(reading){stopVoice();return;}
    if(narrationParts)readLesson(narrationParts);
    else speakLine(voiceText,'ko-KR');
  });
  function close() {
    contentWorld?.close();
    disposeBlenderViewer();
    disposePond();
    if (pendingRequest) retiredRequests.add(pendingRequest);
    if (retiredRequests.size>128) retiredRequests.delete(retiredRequests.values().next().value);
    pendingRequest='';
    Promise.resolve().then(()=>sendRequest({action:'CANCEL',requestId:nextId(),gameId})).catch(()=>{});
    stopVoice();questionPages?.destroy();questionPages=null;
    document.querySelector('.vh-sheet-reader[open]')?.close();
    ui.dialog.querySelector('dialog.skill-practice[open]')?.close();
    ui.dialog.querySelector('dialog.mv-hints[open]')?.close();
    stepHintTrigger=null;
    ui.dialog.hidden = true;
    ui.controls.hidden = false;
    ui.help.hidden = false;
    ui.help.removeAttribute('data-travel');
    ui.help.textContent=zone==='plaza'?
      '함께 피운 꽃을 구경하고 친구를 만나보세요.':
      root.dataset.lite==='true'?'학습 지역을 골라 모험을 시작해요.':
      '바닥을 터치해 이동하고 친구를 만나보세요.';
    ui.shortcuts.hidden=false;
    ui.dialog.removeAttribute('data-theme');
    ui.dialog.querySelector('.vh-dialog').removeAttribute('data-theme');
    root.dataset.mode='explore';
    phase = 'explore';
    busy = false;
    question = null;
    activeStory=null;
    sendToUnity('CLOSE_QUEST');
    (lastFocus?.isConnected ? lastFocus : ui.quest).focus({preventScroll:true});
  }
  function open() {
    collapseTools();
    sendToUnity("PAUSE_EXPLORE");
    // The destination state is often assigned before open(); use visibility,
    // not phase, to preserve the actual launcher for keyboard focus return.
    if (ui.dialog.hidden) lastFocus = document.activeElement;
    ui.dialog.hidden = false;
    ui.controls.hidden = true;
    ui.help.hidden = true;
    ui.shortcuts.hidden=true;
    ui.exit.hidden = false;
    ui.hint.hidden = true;
    ui.listen.hidden = false;
    ui.note.hidden = false;
    ui.title.focus({preventScroll:true});
  }
  function resetBody() {
    ui.dialog.querySelector('dialog.skill-practice[open]')?.close();
    ui.dialog.querySelector('dialog.mv-hints[open]')?.close();
    stepHintTrigger=null;
    narrationParts=null;stopVoice();questionPages?.destroy();questionPages=null;
    document.querySelector('.vh-sheet-reader[open]')?.close();
    ui.dialog.querySelector('.vh-voice-status')?.remove();
    revealOrder=null;
    disposeBlenderViewer();
    disposePond();
    // Numeric submit stays pinned above the footer on small Galaxy screens.
    ui.dialog.querySelectorAll('.vh-number-submit').forEach(el=>el.remove());
    ui.dialog.querySelector('.vh-dialog-footer')?.classList.remove('vh-has-keypad');
    ui.body.replaceChildren();
    ui.body.scrollTop=0;
    contentTarget=ui.body;
    ui.dialog.setAttribute('aria-busy','false');
    busy = false;
  }
  function paragraph(text, className) {
    const p = label('p',text,className);
    contentTarget.append(p);
    return p;
  }
  function submit(answer) {
    if (busy || phase !== 'question') return;
    request('SUBMIT',{response:JSON.stringify(answer)});
  }
  function numericQuestion(q, kind) {
    if (kind === 'build') {
      const row = label('div','', 'vh-row');
      let amount = 0;
      const count = label('output','','vh-number');
      const tray=label('div','','vh-count-tray');
      tray.setAttribute('aria-hidden','true');
      count.setAttribute('aria-live','polite');
      function update(value){
        amount=value;
        count.textContent=amount+(q.unit||'개');
        minus.disabled=amount===0;
        plus.disabled=amount===q.max;
        tray.textContent=Array(amount).fill(q.emoji||'●').join(' ');
      }
      const minus = button('−',()=>update(Math.max(0,amount-1)),'vh-stepper');
      const plus = button('+',()=>update(Math.min(q.max,amount+1)),'vh-stepper');
      minus.setAttribute('aria-label','하나 줄이기');
      plus.setAttribute('aria-label','하나 늘리기');
      row.append(minus,count,plus);
      contentTarget.append(tray,row,button('이만큼 담았어요 ✨',()=>submit(amount),'vh-wide'));
      update(0);
      return;
    }
    // Android WebGL and the Samsung IME can lose keyboard focus on top of
    // a canvas. Always provide a true DOM touch keypad, independent of the OS.
    const min=Number.isSafeInteger(q.numericMin)?q.numericMin:0;
    const max=Number.isSafeInteger(q.numericMax)?q.numericMax:1000000;
    const allowMinus=min<0;
    const coarse=typeof window.matchMedia==='function'&&
      window.matchMedia('(pointer: coarse)').matches;
    const input=label('input','','vh-input vh-numeric-input');
    input.type='text';
    input.autocomplete='off';
    input.spellcheck=false;
    input.inputMode=coarse?'none':'numeric';
    input.readOnly=coarse;
    input.maxLength=8;
    input.setAttribute('aria-label','숫자 답');
    input.setAttribute('enterkeyhint','done');
    input.placeholder='내 답';
    const live=label('output','','vh-numeric-sr');
    live.setAttribute('aria-live','polite');
    const holder=label('div','','vh-number-entry');
    holder.append(label('p','아래 숫자 버튼을 눌러 답을 입력해요.','vh-number-instruction'),input,live);
    const pad=label('div','','vh-number-keypad');
    pad.setAttribute('role','group');
    pad.setAttribute('aria-label','게임 숫자 키패드');
    const check=button('정답 확인 ✨',()=>submitNumeric(),'vh-wide vh-number-submit');
    check.disabled=true;
    const bounds={min,max};
    function refresh(){
      const cleaned=normalizeNumericDraft(input.value,bounds);
      if(input.value!==cleaned)input.value=cleaned;
      check.disabled=!numericDraftReady(cleaned,bounds);
      live.textContent=numericDraftReady(cleaned,bounds)?
        '입력한 답 '+cleaned:cleaned&&cleaned!=='-'?
        '답을 완성해 주세요. 현재 '+cleaned:'아직 답을 입력하지 않았어요';
    }
    function setValue(value){
      input.value=value;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
    function press(value){
      // The same reducer runs on phones and the normal HTML learning page.
      if(document.activeElement===input&&!input.readOnly)input.blur();
      setValue(applyNumericKey(input.value,value,bounds));
    }
    function submitNumeric(){
      refresh();
      if(!numericDraftReady(input.value,bounds)){
        announce('숫자를 입력하고 답을 확인해 주세요.');
        return;
      }
      submit(input.value.trim());
    }
    const rows=[
      ['1','2','3'],['4','5','6'],['7','8','9'],
      ['back','0','clear']
    ];
    for(const row of rows)for(const value of row){
      const shown=value==='back'?'⌫':value==='clear'?'지우기':value;
      const name=value==='back'?'마지막 숫자 지우기':
        value==='clear'?'전체 지우기':'숫자 '+value;
      const key=button(shown,()=>press(value),'vh-number-key');
      key.setAttribute('aria-label',name);
      key.dataset.key=value;
      pad.append(key);
    }
    if(allowMinus){
      const sign=button('＋ / −',()=>press('minus'),'vh-number-key vh-number-sign');
      sign.setAttribute('aria-label','양수 음수 전환');
      pad.append(sign);
    }
    input.addEventListener('input',refresh);
    input.addEventListener('keydown',event=>{
      if(event.key==='Enter'){
        event.preventDefault();
        submitNumeric();
      }
    });
    if(coarse){
      const native=button('⌨️ 휴대전화 키보드 사용',()=>{
        input.readOnly=false;
        input.inputMode='numeric';
        input.focus();
      },'vh-numeric-native');
      holder.append(native);
    }
    contentTarget.append(holder,pad);
    const footer=ui.dialog.querySelector('.vh-dialog-footer');
    footer.classList.add('vh-has-keypad');
    footer.prepend(check);
    refresh();
  }
  function matchQuestion(q) {
    const left = q.left?.length ? q.left : q.items;
    const right = q.right?.length ? q.right : q.items;
    if (!left?.length || !right?.length) {
      paragraph('문제를 표시할 수 없어요. 기존 배움터에서 학습해 주세요.','vh-story');
      return;
    }
    const panel = label('div','', 'vh-pairs');
    const picks = left.map(()=>-1);
    const selects = [];
    const progress=label('output','','vh-pair-progress');
    progress.setAttribute('aria-live','polite');
    const confirm=button('모두 연결했어요 ✨',()=>submit([...picks]),'vh-wide');
    const refresh = () => {
      selects.forEach((sel,i)=>{sel.value=String(picks[i]);});
      const complete=picks.filter(n=>n>=0).length;
      progress.textContent=complete+' / '+left.length+'쌍 연결';
      confirm.disabled=complete!==left.length;
    };
    left.forEach((part,i)=>{
      const line = label('div','', 'vh-pair');
      const leftText = label('span',part,'vh-pair-label');
      const sel = document.createElement('select');
      sel.setAttribute('aria-label',part+'의 짝 선택');
      const empty=label('option','짝을 골라 주세요'); empty.value='-1'; sel.append(empty);
      right.forEach((text,j)=>{
        const opt=label('option',(j+1)+'. '+text);
        opt.value=String(j);
        sel.append(opt);
      });
      sel.value='-1';
      sel.addEventListener('change',()=>{
        const next=Number(sel.value);
        const other=picks.indexOf(next);
        if (next>=0 && other!==-1 && other!==i) picks[other]=picks[i];
        picks[i]=next;
        refresh();
      });
      selects.push(sel);
      line.append(leftText,sel);
      panel.append(line);
    });
    refresh();
    contentTarget.append(panel,progress,confirm);
    paragraph('이미 고른 짝을 다시 고르면 두 연결이 서로 바뀌어요.','vh-small');
  }
  function showVisual(visual) {
    if (!visual || typeof visual!=='object') return;
    const panel=label('div','','vh-visual');
    if(visual.kind==='groups'||visual.kind==='counters'){
      const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const frame=label('div','','vh-count-picture');
      frame.innerHTML=renderCountPicture(visual,new Set(),escape);
      frame.addEventListener('click',event=>{
        const token=event.target.closest('[data-action="mark-count"]');
        if(token)token.setAttribute('aria-pressed',String(token.getAttribute('aria-pressed')!=='true'));
      });
      contentTarget.append(frame);
      return;
    }else if(visual.kind==='fraction'){
      const parts=label('div','','vh-fraction-strip');
      parts.setAttribute('role','img');
      parts.setAttribute('aria-label',visual.parts+'개의 같은 조각 중 '+visual.filled+'개에 색칠');
      for(let i=0;i<visual.parts;i++)parts.append(label('span','',i<visual.filled?'filled':''));
      panel.classList.add('vh-model-diagram');
      panel.append(label('span',visual.label,'vh-visual-label'),parts);
    }else if(visual.kind==='bars'){
      panel.classList.add('vh-model-diagram');
      const max=Math.max(...visual.bars.map(bar=>bar.value));
      for(const bar of visual.bars){
        const row=label('div','','vh-measure-row');
        const track=label('div','','vh-measure-track');
        track.setAttribute('role','img');
        track.setAttribute('aria-label',bar.label+' 길이 '+bar.value+'칸');
        const length=label('span','');
        length.style.width=(bar.value/max*100)+'%';
        track.append(length);
        row.append(label('span',bar.label,'vh-visual-label'),track);
        panel.append(row);
      }
    }else if(visual.kind==='word')panel.append(label('strong',visual.text||'','vh-visual-word'));
    else if(visual.kind==='emoji')panel.append(label('span',visual.emoji||'','vh-counted'));
    if(panel.childNodes.length)contentTarget.append(panel);
  }
  function showOriginalImage(src,title) {
    if (!src) return;
    const figure=label('figure','','vh-original-figure');
    const image=document.createElement('img');
    image.src=src; image.alt=title; image.loading='lazy';
    image.decoding='async'; image.className='vh-original-image';
    const frame=label('div','','vh-sheet-frame');
    const workspaceKey=[question?.workspaceKey || [who,gameId,question?.questionId].join(':'),phase].join(':');
    const zoom=button('확대 · 표시하기',()=>openSheetReader(src,title,zoom,workspaceKey),'vh-secondary vh-sheet-zoom');
    zoom.setAttribute('aria-pressed','false');
    frame.setAttribute('role','region');
    frame.setAttribute('aria-label',title);
    frame.append(image);
    figure.append(frame,zoom);
    contentTarget.append(figure);
  }
  function showPaperShelf(rows){
    phase='choose';open();resetBody();theme('scroll');
    root.dataset.mode='district';root.dataset.district='bebsu';
    ui.title.textContent='내 시험지와 오답';
    ui.counter.textContent=rows.length+'장';
    ui.note.textContent='다시 풀어도 시험지의 답과 별은 그대로예요.';
    voiceText=rows.length?'풀던 시험지를 잇거나 틀렸던 문제를 골라 연습해요.':'먼저 학년과 시험지를 골라 볼까요?';
    ui.body.append(scenicBanner('kma',voiceText));
    if(!rows.length)paragraph('아직 시작한 시험지가 없어요. 한 문제만 풀어도 이곳에서 이어갈 수 있어요.','vh-story');
    else paragraph('시험지마다 가장 최근에 푼 회차를 보여 줘요.','vh-small');
    const list=label('div','','vh-district-missions');
    for(const row of rows){
      const card=label('article','','vh-route vh-mission-card');
      card.dataset.paper=row.paperId;card.dataset.game=row.gameId;
      card.append(label('strong',row.gradeName+' · '+row.label,'vh-route-title'),
        label('p',row.title,'vh-small'));
      if(row.resume){
        const resume=button(row.number+' / 25번 이어 보기',()=>request('START',{
          gameId:row.gameId,paperId:row.paperId,roundId:row.roundId
        }),'vh-wide');
        resume.dataset.resume=row.paperId;card.append(resume);
      }else card.append(label('p','25문제 완주','vh-building-progress'));
      if(!row.wrong.length)card.append(label('p','기록에서 다시 볼 번호가 없어요.','vh-small'));
      else{
        const choose=label('label','다시 볼 문제','vh-select-label');
        const number=label('select','','vh-challenge-select');
        for(const n of row.wrong){
          const opt=label('option',n+'번');opt.value=String(n);number.append(opt);
        }
        choose.append(number);
        const practice=button('한 문제 연습하기',()=>request('PAPER_RETRY',{
          gameId:row.gameId,paperId:row.paperId,roundId:row.roundId,number:Number(number.value)
        }),'vh-secondary');
        practice.dataset.retry=row.paperId;
        card.append(choose,practice);
      }
      list.append(card);
    }
    ui.body.append(list);
    const select=button('학년과 시험지 고르기',()=>request('AREA_OPEN',{district:'kma'}),'vh-wide');
    select.dataset.pickPaper='';ui.body.append(select);
    ui.title.focus({preventScroll:true});
  }
  function showChallengePicker(result) {
    if (!Array.isArray(result.challenges)||!result.challenges.length) {
      announce('경시대회 시험지를 찾지 못했어요.');return;
    }
    phase='choose'; open();resetBody();
    const practice=result.publicPractice===true;
    root.dataset.mode='district';root.dataset.district=practice?'practice':'kma';
    ui.title.textContent=practice?'🧩 수학 25문제 연습':'🏆 수학 경시대회 시험지';
    ui.counter.textContent='25개의 수학 이야기';
    ui.note.textContent=practice?
      '한 묶음에서 연습지를 골라요. 풀던 문제는 다시 이어서 풀 수 있어요.':
      'KMA에서 출제되었던 수학 자료예요. 중간에 쉬었다 이어 봐도 괜찮아요.';
    ui.listen.hidden=true;ui.hint.hidden=true;
    paragraph(practice?
      '수를 합치고 나누기, 처음 수 찾기, 같은 수씩 묶기를 여러 상황에서 연습해요.':
      '예전에 출제된 수학 문제를 차례로 만나요. 어려운 그림이나 문제는 보호자와 함께 확인해요.','vh-story');
    ui.body.append(scenicBanner(practice?'practice':'kma'));
    if(who==='se'){
      paragraph('🌱 세희는 그림을 보며 세는 놀이부터 만나면 좋아요. 이 문제 모음은 보호자와 함께 골라요.','vh-child-guidance');
      ui.body.append(button('🌷 그림 수학 놀이 먼저 보기',()=>request('AREA_OPEN',{district:'math'}),'vh-secondary vh-child-route'));
    }
    const gradeLabel=label('label',practice?'연습 묶음':'학년 선택','vh-select-label');
    const gradeSelect=document.createElement('select');gradeSelect.className='vh-challenge-select';
    for(const [index,grade] of result.challenges.entries()){
      const opt=label('option',practice?'수와 식 연습 묶음 '+(index+1):grade.title);
      opt.value=grade.grade;gradeSelect.append(opt);
    }
    gradeSelect.selectedIndex=0;
    gradeLabel.append(gradeSelect);ui.body.append(gradeLabel);
    const levelLabel=label('label',practice?'연습지':'도전 수준','vh-select-label');
    const levelSelect=document.createElement('select');levelSelect.className='vh-challenge-select';
    levelLabel.append(levelSelect);ui.body.append(levelLabel);
    const paperInfo=paragraph('','vh-challenge-paper');
    const preview=paragraph('','vh-small');
    const currentPaper=()=>result.challenges.find(g=>g.grade===gradeSelect.value)?.papers
      .find(p=>p.paperId===levelSelect.value);
    const start=button('1번 문제부터 시작하기',()=>{
      const grade=result.challenges.find(g=>g.grade===gradeSelect.value);
      const paper=currentPaper();if(!grade||!paper)return;
      request('START',{gameId:grade.gameId,paperId:paper.paperId});
    },'vh-wide');
    const pending=()=>result.pendingPapers?.find(p=>p.grade===gradeSelect.value);
    const updateInfo=()=>{
      const paper=currentPaper();if(!paper)return;
      paperInfo.textContent=(practice?
        gradeSelect.selectedOptions[0].textContent+' · 연습지 '+(levelSelect.selectedIndex+1):
        paper.title)+' · 1~25번';
      const saved=pending();
      const resume=saved?.paperId===paper.paperId;
      preview.textContent=resume?'이전에 푼 답과 순서를 그대로 이어가요.':saved?
        '이 학년에서 새로 시작하면 풀던 '+saved.label+' 시험지의 이어 풀기 자리가 바뀌어요.':
        '25문제를 여러 번 나누어 만나도 괜찮아요. 쉬어 가면서 해 봐요.';
      start.textContent=resume?saved.number+'번부터 이어 보기':saved?'이 시험지로 바꿔 시작하기':'1번 문제부터 시작하기';
    };
    gradeSelect.addEventListener('change',()=>{
      const grade=result.challenges.find(g=>g.grade===gradeSelect.value);
      levelSelect.replaceChildren();
      for(const [index,p] of grade.papers.entries()){
        const opt=label('option',(practice?'연습지 '+(index+1):p.label)+' · 25문항');
        opt.value=p.paperId;levelSelect.append(opt);
      }
      levelSelect.value=pending()?.paperId||(practice?grade.papers[0].paperId:(grade.papers[1]?.paperId||grade.papers[0].paperId));
      updateInfo();
    });
    levelSelect.addEventListener('change',updateInfo);
    gradeSelect.dispatchEvent(new Event('change'));
    ui.body.append(start);
    if(!practice)ui.body.append(button('내 시험지와 오답 보기',()=>request('AREA_OPEN',{district:'bebsu'}),'vh-secondary'));
    paragraph(result.difficultyNote||'도전 수준은 임시 상대 난도이며 실증 검증 전입니다.','vh-small');
    ui.title.focus({preventScroll:true});
  }
  function showAreaMissions(missions){
    if(!missions||!Array.isArray(missions.games))return;
    phase='choose';open();resetBody();theme('scroll');root.dataset.mode='district';
    root.dataset.district=missions.id||'';
    ui.title.textContent=missions.title;
    ui.counter.textContent=missions.games.length+'가지 배움';
    ui.note.textContent='학습 기록은 태희·세희별로 보존되며, 문제와 별은 기존 배움터 기록을 이어 사용해요.';
    ui.listen.hidden=false;ui.hint.hidden=true;
    voiceText=missions.intro;
    if(activeStory && activeStory.district===missions.id && activeStory.learner===who){
      const lore=label('section','','vh-story-bridge');
      lore.append(label('strong',activeStory.emoji+' '+activeStory.guide+'의 부탁','vh-route-title'));
      lore.append(label('p','내가 고른 길: '+activeStory.choice,'vh-story-detail'));
      lore.append(label('p',activeStory.learning,'vh-story-detail'));
      ui.body.append(lore);
    }
    ui.body.append(scenicBanner(missions.id,missions.intro));
    if(missions.id==='hanja'){
      const openCards=label('a','📖 급수별 한자 학습카드 보기 →','vh-wide vh-hanja-card-link');
      openCards.href='../learning.html?view=hanja';
      ui.body.append(openCards);
      ui.note.textContent='IRT는 잠정 난이도 추정입니다. 급수 취득 판정은 하지 않으며, 별 보상과 학습기록은 기존 마을에 합산해요.';
    }
    const list=label('div','','vh-district-missions');
    const recommended=preferredGameId;
    preferredGameId='';
    const ordered=[...missions.games].sort((a,b)=>Number(b.id===recommended)-Number(a.id===recommended));
    let visible=Math.min(8,ordered.length);
    const render=()=>{
      list.replaceChildren();
      for(const game of ordered.slice(0,visible)){
        const card=label('article','','vh-route vh-mission-card');
        if(game.id===recommended)card.classList.add('vh-spotlight-mission');
        card.dataset.subject=game.subject;card.dataset.game=game.id;
        if(missions.id==='academy')card.append(label('span',({math:'수학',korean:'국어',english:'영어'})[game.subject],'vh-small'));
        card.append(label('strong',(game.id===recommended?'✨ 추천 · ':'')+(game.emoji||'🧩')+' '+game.title,'vh-route-title'));
        card.append(label('p',game.description||'오늘의 모험','vh-small'));
        card.append(label('p',(game.levelLabel||'')+' · '+game.questionCount+'문제 준비됨','vh-small'));
        card.append(label('p','📖 학습 '+(game.studied||0)+'개 · 🌿 숙달 '+(game.mastered||0)+'개 · 완료 '+(game.rounds||0)+'회','vh-building-progress'));
        card.append(button(game.resume?'이어서 배우기 →':'이곳에서 배우기 →',()=>{
          gameId=game.id;request('START',{gameId:game.id});
        },'vh-wide'));
        list.append(card);
      }
      if(visible<missions.games.length)list.append(button('다른 학습도 보기 ('+(missions.games.length-visible)+'개)',()=>{
        visible=Math.min(visible+8,missions.games.length);render();
      },'vh-wide'));
    };
    render();
    ui.body.append(list);
    ui.title.focus({preventScroll:true});
  }
  function showGrowthTower(items){
    if(!Array.isArray(items)||items.length!==3)return;
    phase='choose';open();resetBody();theme('scroll');root.dataset.mode='growth';
    ui.title.textContent='🌟 과목별 기록과 단계';
    ui.counter.textContent='내가 고르는 배움 길';
    ui.note.textContent='별 개수로 능력을 평가하지 않아요. 학습 단계는 보호자와 함께 선택합니다.';
    ui.listen.hidden=false;ui.hint.hidden=true;
    voiceText='잘하는 것과 더 연습하고 싶은 것을 살펴보고 내 단계에서 다음 모험을 골라요.';
    paragraph('수학·국어·영어 기록을 보고, 보호자와 함께 다음에 풀 단계를 골라요.','vh-story');
    ui.body.append(scenicBanner('growth'));
    const labels={math:'🔢 수학',korean:'📖 국어',english:'🌍 영어'};
    const levels=['','🌱 씨앗','🌿 새싹','🌸 꽃잎','✨ 열매'];
    const grid=label('div','','vh-district-missions');
    for(const item of items){
      const card=label('article','','vh-route vh-mission-card');
      card.append(label('strong',labels[item.subject]+' · '+levels[item.stage],'vh-route-title'));
      card.append(label('p',item.recommendation,'vh-small'));
      card.append(label('p','독립 첫 풀이 '+item.abilityEvidence+'문항 · 현재 단계 '+item.stage,'vh-small'));
      const select=label('select','','vh-challenge-select');
      select.setAttribute('aria-label',labels[item.subject]+' 단계 설정');
      for(let level=1;level<=4;level++){
        const option=label('option',levels[level]);option.value=String(level);select.append(option);
      }
      select.value=String(item.stage);
      card.append(select);
      card.append(button('보호자와 이 단계로 설정',()=>request('AREA_SET_STAGE',{
        subject:item.subject,stage:Number(select.value)}),'vh-wide'));
      grid.append(card);
    }
    ui.body.append(grid);
    ui.title.focus({preventScroll:true});
  }
  let selectedCareerId='';
  function showCareer(data){
    phase='career';open();resetBody();theme('scroll');root.dataset.mode='career';
    ui.title.textContent='🏛️ 직업과 하는 일 알아보기';
    ui.counter.textContent='큰 꿈을 탐험해요';
    ui.note.textContent='직업의 경제적 기회는 보장되지 않으며, 좋아하는 일과 사회에 기여하는 방법을 함께 살펴봐요.';
    ui.listen.hidden=true;ui.hint.hidden=true;
    mountCareerExplorer(ui.body,{
      dreams:data?.dreams||[],
      unlocked:data?.unlocked||[],
      available:data?.available||{},
      selectedId:selectedCareerId,
      onSelect:id=>{selectedCareerId=id;},
      onDream:id=>request('CAREER_TOGGLE',{itemId:id}),
      onUnlock:(id,subjects)=>request('CAREER_UNLOCK',{itemId:id,subjects}),
      onTravel:subject=>travelToDistrict(subject)
    });
    ui.title.focus({preventScroll:true});
  }
  function showWaterHabitat(data,notice='',world='pond',session=null,action='',itemChanged=''){
    if(!data||!Array.isArray(data.fish))return;
    if(world==='pond'&&pondExperience&&phase==='pond'){
      pondSession=session||pondSession;pondRefresh?.(data,notice);
      pondExperience.receive({ok:true,action,pondSession,itemChanged});syncPondActions();return;
    }
    const ocean=world==='ocean',fishInWorld=data.fish.filter(f=>f.world===world);
    phase=world;open();resetBody();theme(ocean?'ocean':'garden');root.dataset.mode=world;
    ui.title.textContent=ocean?'🌊 바다 생물 관찰하기':'🐠 물고기 먹이 주기';
    ui.counter.textContent=fishInWorld.filter(f=>f.owned).length+' / '+fishInWorld.length+'종 만났어요';
    ui.listen.hidden=false;ui.hint.hidden=true;
    voiceText=ocean?'바다에는 작은 물고기부터 상어와 고래까지 살아요. 다양한 과목을 배우면 더 넓은 바다를 만날 수 있어요.':'연못을 보고 있는 시간 1분마다 배움 재료 하나를 써요. 물고기가 쉬는 동안 여러 배움터의 새 문제를 만나 봐요.';
    ui.note.textContent=ocean?'고래·상어·바다거북은 바다에서 자유롭게 살아요. 여기서는 거리를 지키며 모습을 관찰해요.':'물고기에게 인사하고, 물결을 따라 함께 헤엄쳐요. 쉬는 동안 물고기도 안전하게 지내요.';
    if(notice)paragraph(notice,'vh-feedback');
    if(ocean){
    const panorama=label('section','','vh-water-panorama vh-sea-panorama');
    if(banner)panorama.append(banner('ocean'));
    panorama.setAttribute('aria-label',ocean?'바다 보호구역 풍경':'연못 풍경');
    panorama.append(label('div',ocean?'산호초에서 먼바다까지, 함께 넓어지는 세상':'작은 연못에서 시작하는 생명의 이야기','vh-water-caption'));
    const residents=label('div','','vh-water-residents');
    for(const resident of fishInWorld.filter(f=>f.owned).slice(0,8)){
      const avatar=label('div','','vh-water-resident');avatar.style.setProperty('--swim-index',fishInWorld.indexOf(resident));
      const art=document.createElement('img');art.src=marineArt(resident.id)||resident.art;art.addEventListener('error',()=>{art.src=resident.art;},{once:true});art.alt=resident.name;art.width=170;art.height=125;art.loading='lazy';art.decoding='async';
      avatar.append(art);residents.append(avatar);
    }
    panorama.append(residents);ui.body.append(panorama);
    }else{
      pondSession=session||pondSession;
      const prefix='pond-runtime-'+(++requestNumber)+'-';pondRuntimePrefix=prefix;
      pondExperience=mountPondExperience(ui.body,{
        fish:fishInWorld,status:pondSession,reducedMotion,
        request:action=>Promise.resolve(sendRequest({action,requestId:prefix+(++requestNumber),area:zone})),
        onLearn:()=>request('POND_LEARN'),onClose:close
      });
    }
    const resources=label('section','','vh-resource-grid');
    const currencies=[['math','💎','수정'],['korean','🌸','꽃잎'],['english','🪶','깃털'],['hanja','🖋️','먹방울']];
    for(const [id,emoji,name] of currencies){
      const card=label('div','','vh-resource-balance');
      card.append(label('strong',emoji+' '+name,'vh-resource-title'));
      const amount=label('span',String(data.available?.[id]??0),'vh-resource-count');amount.dataset.pondResource=id;card.append(amount);
      resources.append(card);
    }
    ui.body.append(resources);
    paragraph('여러 가지 놀이로 배우다 보면 배움 재료를 모을 수 있어요. '+(ocean?'바다 친구들은 멀리서 천천히 만나 봐요.':'연못 친구들도 차근차근 만나 봐요.')+' 오늘은 쉬거나 어른과 함께 배워도 괜찮아요.','vh-story');
    const browse=waterBrowse[world];
    const toolbar=label('nav','','vh-water-filters');
    toolbar.setAttribute('aria-label','물속 친구 탐색');
    const list=label('div','','vh-pond-species');
    const paging=label('nav','','vh-water-paging');
    paging.setAttribute('aria-label','물속 친구 페이지');
    const counts=label('p','','vh-water-count');
    const filters=[['all','전체'],['owned','만난 친구'],['available','새로 만날 친구']];
    const renderPage=()=>{
      const visible=fishInWorld.filter(f=>browse.filter==='owned'?f.owned:browse.filter==='available'?!f.owned&&f.canAdopt:true);
      const pages=Math.max(1,Math.ceil(visible.length/10));
      browse.page=Math.min(browse.page,pages-1);
      counts.textContent='친구 '+visible.length+'종 · '+(browse.page+1)+' / '+pages+'쪽';
      for(const control of toolbar.querySelectorAll('button'))control.setAttribute('aria-pressed',String(control.dataset.filter===browse.filter));
      list.replaceChildren();
      for(const fish of visible.slice(browse.page*10,browse.page*10+10))list.append(buildFishCard(fish));
      if(!visible.length)list.append(label('p','아직 해당하는 친구가 없어요. 다른 분류도 살펴보세요.','vh-water-empty'));
      paging.replaceChildren();
      const prev=button('← 이전',()=>{browse.page--;renderPage();},'vh-water-page-button');
      prev.disabled=browse.page===0;
      const next=button('다음 →',()=>{browse.page++;renderPage();},'vh-water-page-button');
      next.disabled=browse.page>=pages-1;
      paging.append(prev,label('span',(browse.page+1)+' / '+pages,'vh-water-page-number'),next);
    };
    for(const [value,title] of filters){
      const filter=button(title,()=>{browse.filter=value;browse.page=0;renderPage();},'vh-water-filter');
      filter.dataset.filter=value;
      toolbar.append(filter);
    }
    ui.body.append(toolbar,counts);
    function buildFishCard(fish){
      const article=label('article','','vh-pond-fish');
      article.dataset.species=fish.id;
      const imageWrap=!ocean&&fish.owned?button('',()=>pondExperience?.focusFish(fish.id),'vh-fish-emoji vh-fish-art vh-fish-art-button'):label('span','','vh-fish-emoji vh-fish-art');
      if(!ocean&&fish.owned)imageWrap.setAttribute('aria-label',fish.name+'와 함께 헤엄치기');
      if(!ocean&&fish.owned){imageWrap.dataset.pondAction='available';imageWrap.disabled=!pondExperience?.running;}
      const art=document.createElement('img');art.src=marineArt(fish.id)||fish.art;art.addEventListener('error',()=>{art.src=fish.art;},{once:true});art.alt=fish.name+' 일러스트';art.width=144;art.height=116;art.loading='lazy';art.decoding='async';
      imageWrap.append(art);article.append(imageWrap);
      const copy=label('div','','vh-fish-copy');
      copy.append(label('strong',fish.name,'vh-fish-name'));
      copy.append(label('p',fish.description||(fish.careMode==='observe'?'안전한 거리에서 바라보는 야생 동물':'연못에서 만나 볼 물고기'),'vh-small'));
      if(fish.owned){
        copy.append(label('p',(fish.careMode==='observe'?'관찰한 날 ':'돌본 날 ')+fish.feedDays+'번'+(who==='se'?'':' · 발견 '+(fish.growth+1)+'단계'),'vh-fish-growth'));
        const feed=button(fish.fedToday?'오늘 돌봄 완료 ✓':fish.careMode==='observe'?'🔭 멀리서 관찰하기':'🫧 오늘 먹이 주기',()=>request(ocean?'OCEAN_FEED':'POND_FEED',{itemId:fish.id}),'vh-pond-action');
        feed.disabled=fish.fedToday;
        if(!ocean){feed.dataset.pondAction=fish.fedToday?'blocked':'available';feed.disabled=fish.fedToday||!pondExperience?.running;}
        copy.append(feed);
      }else{
        if(who==='se'){
          copy.append(label('p','다른 배움터도 천천히 둘러보다 보면 새로운 친구가 찾아와요.','vh-fish-milestone'));
        }else{
          copy.append(label('p','만날 준비: 새 문제 '+fish.minSolved+'개 · 여러 과목을 배워 본 날 '+fish.minBalancedDays+'일','vh-fish-milestone'));
          if(fish.remainingSolved||fish.remainingBalanced)copy.append(label('p','앞으로 천천히 만나 볼 새 문제 '+fish.remainingSolved+'개'+(fish.remainingBalanced?' · 여러 과목을 배워 볼 날 '+fish.remainingBalanced+'일':'') ,'vh-fish-growth'));
          const tokens=currencies.map(([id,emoji])=>emoji+(fish.cost[id]||0)).join(' · ');
          copy.append(label('p',tokens,'vh-fish-cost'));
        }
        const adopt=button(fish.canAdopt?(ocean?'🌊 바다 보호구역 살펴보기':'🐟 연못에 초대하기'):fish.meetsLearning?'배움 재료를 모으고 있어요':'새로운 배움 뒤에 만나요',()=>request(ocean?'OCEAN_ADOPT':'POND_ADOPT',{itemId:fish.id}),'vh-pond-action');
        adopt.disabled=!fish.canAdopt;copy.append(adopt);
        if(!ocean){adopt.dataset.pondAction=fish.canAdopt?'available':'blocked';adopt.disabled=!fish.canAdopt||!pondExperience?.running;}
      }
      article.append(copy);return article;
    }
    renderPage();
    ui.body.append(list,paging);
    if(!ocean)pondRefresh=(nextWallet,message='')=>{
      data=nextWallet;fishInWorld.splice(0,fishInWorld.length,...data.fish.filter(f=>f.world==='pond'));
      ui.counter.textContent=fishInWorld.filter(f=>f.owned).length+' / '+fishInWorld.length+'종 만났어요';
      for(const [id] of currencies){const amount=resources.querySelector('[data-pond-resource="'+id+'"]');if(amount)amount.textContent=String(data.available?.[id]??0);}
      renderPage();if(message)ui.note.textContent=message;
    };
    if(Object.values(data.deficits||{}).some(v=>v>0))
      paragraph('다른 기기의 기록이 합쳐져 배움 재료의 수가 달라졌어요. 보호자와 기록을 확인한 뒤 다시 이용해 주세요.','vh-small');
    ui.title.focus({preventScroll:true});
  }
  const showPond=(data,notice='',session=null,action='',itemChanged='')=>showWaterHabitat(data,notice,'pond',session,action,itemChanged);
  const showOcean=(data,notice='')=>showWaterHabitat(data,notice,'ocean');
  function showShop(shop) {
    if (!shop || !Array.isArray(shop.items)) {announce('별 상점에 다시 들어와 주세요.');return;}
    shopData=shop;phase='shop';open();resetBody();
    theme('market');
    root.dataset.mode='shop';
    ui.title.textContent='🎁 모은 별로 선물 사기';
    ui.counter.textContent='⭐ '+shop.available+'개';
    ui.hint.hidden=true;ui.listen.hidden=true;
    ui.note.textContent=banner?'고른 장식은 마을로 돌아가면 볼 수 있어요.':'착용한 꾸미기는 마을의 요정과 별빛에 바로 반영돼요.';
    paragraph(banner?'모은 별로 마음에 드는 선물을 골라 봐요.':'모은 별을 써서 나만의 요정을 꾸며요. 선물을 선택하면 바로 입어 볼 수 있어요.','vh-story');
    ui.body.append(scenicBanner('shop'));
    const categories=[
      ['light','✨ 별빛'],['background','🌈 마을 하늘'],['friend','🐰 친구'],
      ['mark','🎀 응원 마크'],['title','🏷️ 이름표']
    ];
    const nav=label('div','','vh-shop-tabs');
    for(const [category,title] of categories){
      const control=button(title,()=>{shopCategory=category;showShop(shopData);},'vh-shop-tab');
      control.setAttribute('aria-pressed',String(shopCategory===category));
      nav.append(control);
    }
    contentTarget.append(nav);
    const active=shop.look?.[shopCategory]?.id||'';
    const selected=shop.items.filter(item=>item.category===shopCategory);
    const gallery=label('div','','vh-shop-grid');
    for(const item of selected){
      const card=label('article','','vh-shop-item');
      const icon=label('span','','vh-shop-icon');
      icon.setAttribute('aria-hidden','true');
      const object=document.createElement('img');object.className='v45-shop-object';object.alt='';object.width=64;object.height=64;
      object.src=badgeArt?.(item.id)||rewardArt(item.id)||contentArt('props','chest');
      icon.prepend(object);
      card.append(icon,label('strong',item.title,'vh-shop-name'));
      card.append(label('p',item.description||'','vh-shop-description'));
      const command=item.equipped?'SHOP_UNEQUIP':item.owned?'SHOP_EQUIP':'SHOP_BUY';
      const text=item.equipped?'✓ 착용 중 · 해제':item.owned?'장착하기':'⭐ '+item.cost+'개로 받기';
      const action=button(text,()=>request(command,command==='SHOP_UNEQUIP'?
        {category:item.category}:{itemId:item.id}),'vh-shop-buy');
      action.disabled=!item.equipped&&!item.owned&&!item.canPurchase;
      card.dataset.owned=String(Boolean(item.owned));
      card.dataset.equipped=String(Boolean(item.equipped));
      card.append(action);gallery.append(card);
    }
    contentTarget.append(gallery);
    if(active)contentTarget.append(button('이 종류의 장식을 해제하기',()=>{
      request('SHOP_UNEQUIP',{category:shopCategory});
    },'vh-shop-clear'));
    ui.title.focus({preventScroll:true});
  }
  function showFriends(data){
    if(!Array.isArray(data.relationships)){announce('친구 관계를 다시 불러와 주세요.');return;}
    phase='friends';open();resetBody();theme('garden');root.dataset.mode='friends';
    ui.title.textContent='💞 친구와 쌓은 추억';
    ui.counter.textContent='함께한 기억';ui.hint.hidden=true;ui.listen.hidden=true;
    ui.note.textContent='친구 관계는 방문과 오래 기억한 배움으로만 자라요. 점수나 순위는 없어요.';
    paragraph('친구들은 내가 전에 왔는지, 며칠 뒤에도 배운 것을 기억했는지를 알아봐요.','vh-story');
    const meta={
      bunny:['🐰','토끼 친구'],cat:['🐱','별 가게 고양이'],squirrel:['🐿️','다람쥐 탐험가'],
      owl:['🦉','부엉이 친구'],tutor:['📚','뱁수 선생님']
    };
    const levels={new:'처음 만나는 사이',familiar:'익숙한 사이',friend:'친구',special:'특별한 친구',guardian:'기억을 지키는 친구'};
    const grid=label('div','','vh-friend-grid');
    for(const relation of data.relationships){
      const [emoji,name]=meta[relation.id]||['✨',relation.id];
      const card=label('article','',`vh-friend-card ${relation.level||'new'}`);
      const portrait=label('span','','vh-friend-icon');const friendImage=document.createElement('img');friendImage.src=characterArt(relation.id==='tutor'?'npc_teacher':'npc_'+relation.id);friendImage.alt='';friendImage.width=76;friendImage.height=88;portrait.append(friendImage);card.append(portrait);
      const copy=label('div','','vh-friend-copy');
      copy.append(label('strong',name,'vh-friend-name'));
      copy.append(label('span',levels[relation.level]||levels.new,'vh-friend-level'));
      copy.append(label('p',relation.line1||'반가워!','vh-friend-line'));
      if(relation.memory30>0)copy.append(label('small','🌳 한 달의 기억이 수호수로 자라는 걸 함께 본 친구','vh-friend-memory'));
      else if(relation.memory14>0)copy.append(label('small','🌠 오래 기억한 배움을 함께 본 친구','vh-friend-memory'));
      else if(relation.memory7>0)copy.append(label('small','🦋 기억나비를 함께 본 친구','vh-friend-memory'));
      card.append(copy);grid.append(card);
    }
    ui.body.append(grid);
    const residents=label('section','','vh-resident-panel');
    residents.append(label('h3','마을에 머무는 특별한 친구','vh-learning-loop-title'));
    if(data.residents?.memoryButterfly)residents.append(label('p','🦋 기억나비 · 7일 이상 지난 배움을 스스로 다시 기억해 마을에 머물기 시작했어요.','vh-story-detail'));
    if(data.residents?.starlightOwl)residents.append(label('p','🦉✨ 별빛 기억 부엉이 · 14일 이상 지난 배움을 다시 기억해 별빛 언덕에 정착했어요.','vh-story-detail'));
    if(data.residents?.memoryGuardian)residents.append(label('p','🌳 기억 수호수 · 한 달 이상 지난 배움을 다시 기억해 마을에 깊게 뿌리내렸어요.','vh-story-detail'));
    if(!data.residents?.memoryButterfly&&!data.residents?.starlightOwl&&!data.residents?.memoryGuardian)residents.append(label('p','아직 희귀 친구가 정착하지 않았어요. 오래 지난 배움을 다시 떠올리면 자연스럽게 찾아와요.','vh-story-detail'));
    ui.body.append(residents);ui.title.focus({preventScroll:true});
  }
  function showEcology(data){
    if(!Array.isArray(data.ecology)){announce('복습 기록를 다시 불러와 주세요.');return;}
    phase='ecology';open();resetBody();theme('garden');root.dataset.mode='ecology';
    ui.title.textContent='🌿 오래 기억한 문제 보기';ui.counter.textContent='기억이 자라는 곳';
    ui.hint.hidden=true;ui.listen.hidden=true;ui.note.textContent='문제를 많이 푼 양이 아니라, 며칠 뒤에도 다시 기억한 배움만 자라요.';
    paragraph('오래 기억한 배움의 종류가 꽃·숲·길로 남아요. 아직 싹트지 않은 곳도 천천히 기다려요.','vh-story');
    const grid=label('div','','vh-ecology-grid');
    for(const habitat of data.ecology){
      const active=(habitat.events||0)>0,tier=habitat.tier||'';
      const card=label('article','',`vh-ecology-card ${active?'active':''} ${tier}`);
      card.append(label('span',habitat.emoji||'🌱','vh-ecology-icon'));
      const copy=label('div','','vh-ecology-copy');copy.append(label('strong',habitat.name||'배움터','vh-ecology-name'));
      copy.append(label('span',!active?'아직 씨앗을 기다리는 중':tier==='memory-30'?'30일 기억 · 깊게 뿌리내림':tier==='memory-14'?'14일 기억 · 환하게 자람':'7일 기억 · 새싹이 남음','vh-ecology-level'));
      if(active&&Array.isArray(habitat.skills)&&habitat.skills.length)copy.append(label('p',habitat.skills.slice(0,2).join(' · '),'vh-ecology-skills'));
      card.append(copy);grid.append(card);
    }
    ui.body.append(grid);
    const guardian=label('section','','vh-resident-panel');guardian.append(label('h3','🌳 기억 수호수','vh-learning-loop-title'));
    guardian.append(label('p',data.ecologyGuardian?'한 달 이상 지난 배움을 스스로 다시 기억해 수호수가 마을에 뿌리내렸어요.':'30일 이상 지난 배움을 다시 기억하면 수호수가 자라기 시작해요.','vh-story-detail'));
    ui.body.append(guardian);ui.title.focus({preventScroll:true});
  }
  function showAdaptive(model) {
    if (!model || !Array.isArray(model.routes)) {announce('적응형 문항 추천을 확인할 수 없어요.');return;}
    phase='adaptive';open();resetBody();
    theme('crystal');root.dataset.mode='adaptive';
    ui.title.textContent='🔮 오늘의 맞춤 문제';
    ui.counter.textContent='맞춤 탐험';
    ui.listen.hidden=true;ui.hint.hidden=true;
    ui.note.textContent='추천은 잠정 IRT 정보로 계산하며 학년을 자동 변경하지 않아요.';
    paragraph('최근에 푼 문제를 보고 복습할 내용과 새 문제를 골랐어요.','vh-story');
    if(Array.isArray(model.learningPlan?.missions)&&model.learningPlan.missions.length){
      const loop=label('section','','vh-learning-loop');
      loop.append(label('h3','🧠 오늘의 맞춤 문제','vh-learning-loop-title'));
      loop.append(label('p',model.learningPlan.principle||'다시 떠올리기 → 알맞은 도전 → 다른 맥락에 적용','vh-small'));
      const labels={review:'🔁 다시 떠올리기',foundation:'🌱 내 힘으로 시작',challenge:'🎯 알맞은 도전',transfer:'🧭 다른 곳에 써보기'};
      for(const mission of model.learningPlan.missions){
        const card=label('article','','vh-learning-step');
        card.append(label('strong',(mission.order||'')+' · '+(labels[mission.kind]||'✨ 오늘의 배움'),'vh-route-title'));
        card.append(label('p',mission.title+' · '+mission.reason,'vh-small'));
        card.append(button(mission.kind==='review'?'기억 꺼내기':'이 단계 시작',()=>{
          if(root.dataset.lite==='true'){
            gameId=mission.gameId;request('START',{gameId:mission.gameId,strategy:mission.strategy||'adaptive',purpose:mission.kind||''});
          }else travelToDistrict(mission.subject||'math',mission.gameId);
        },'vh-wide'));
        loop.append(card);
      }
      contentTarget.append(loop);
    }
    const controls=label('div','','vh-route-controls');
    const subject=document.createElement('select'),grade=document.createElement('select');
    subject.className=grade.className='vh-challenge-select';
    subject.setAttribute('aria-label','추천 과목');
    grade.setAttribute('aria-label','추천 학년');
    for(const [id,title] of [['math','수학'],['korean','국어'],['english','영어']]){
      const option=label('option',title);option.value=id;subject.append(option);
    }
    for(const [id,title] of [['K','유아·기초'],['G1','초1'],['G2','초2'],['G3','초3'],
      ['G4','초4'],['G5','초5'],['G6','초6'],['M1','중1'],['M2','중2'],['M3','중3']]){
      const option=label('option',title);option.value=id;grade.append(option);
    }
    subject.value=model.subject;grade.value=model.grade;
    const changed=()=>{
      adaptiveSubject=subject.value;adaptiveGrade=grade.value;
      request('ADAPTIVE_OFFER',{subject:adaptiveSubject,grade:adaptiveGrade});
    };
    subject.addEventListener('change',changed);grade.addEventListener('change',changed);
    controls.append(subject,grade);contentTarget.append(controls);
    const evidence=label('div',
      '추천의 불확실성 '+(model.ability?.uncertainty??'?')+
      ' · 서로 다른 첫 풀이 '+(model.ability?.evidence??0)+'문항',
      'vh-irt-disclaimer');contentTarget.append(evidence);
    const gallery=label('div','','vh-route-grid');
    for(const route of model.routes){
      const card=label('article','','vh-route');
      card.append(label('strong',(route.emoji||'🧩')+' '+route.title,'vh-route-title'));
      card.append(label('p','새 문항 '+route.unseenCount+
        '개 · 예상 정답확률 약 '+Math.round(route.predictedSuccess*100)+'%', 'vh-small'));
      card.append(button('🔮 이 정원에 도전',()=>{
        if(root.dataset.lite==='true'){
          gameId=route.gameId;request('START',{gameId:route.gameId});
        }else travelToDistrict(route.subject||'math',route.gameId);
      },'vh-wide'));
      gallery.append(card);
    }
    if(!model.routes.length)gallery.append(label('p',
      '이 학년의 새로운 문제를 모두 만났어요. 다른 과목이나 학년의 모험도 선택해 보세요.',
      'vh-story'));
    contentTarget.append(gallery);
    paragraph(model.explanation||'난도는 통계적으로 검증되지 않은 잠정 추정입니다.','vh-small');
    ui.title.focus({preventScroll:true});
  }

  // About 40% of eligible non-exam questions are presented as touchable
  // world actions; IDs, source answers, scoring and IRT evidence stay unchanged.
  function useSpatialInteraction(q) {
    if(q.gameId?.startsWith('hanja-')||q.total===25||!['choice','build'].includes(q.interactionType||'choice'))return false;
    if(q.interactionType==='choice'&&(!q.choices?.length||q.choices.length>5))return false;
    const hash=[...(q.questionId||'')].reduce((value,char)=>
      (Math.imul(value,31)+char.charCodeAt(0))>>>0,2166136261);
    return hash%5<2;
  }
  function spatialStage(q){
    const stage=label('section','','vh-spatial-stage');
    stage.setAttribute('aria-label','마법마을 안에서 직접 움직이는 학습');
    const scenery=label('div','','vh-spatial-landscape');
    const guide=document.createElement('img');
    guide.src=characterArt('npc_bunny');guide.alt='토끼 친구';guide.className='vh-spatial-guide';
    scenery.append(guide);
    scenery.append(label('span',q.gameId==='kind-dialogue'?'📚 국어 낱말과 문장 읽기':
      '✨ 마법마을 체험 학습','vh-spatial-place'));
    stage.append(scenery);
    contentTarget.append(stage);
    return stage;
  }
  function choiceQuestion(q, spatial) {
    const host=spatial?spatialStage(q):contentTarget;
    const options=label('div','',spatial?'vh-spatial-gates':'vh-options');
    options.setAttribute('role','group');
    options.setAttribute('aria-label','보기 고르기');
    let selected=null;
    const check=button('내 답 확인',()=>{if(selected!==null)submit(selected);},'vh-wide vh-choice-check');
    check.disabled=true;
    const order=q.choiceOrder?.length===q.choices.length?q.choiceOrder:q.choices.map((_,i)=>i);
    for (const [position,index] of order.entries()) {
      const option=button('',()=>{
        if(busy)return;
        selected=index;
        updatePlayfulSelection(ui.body,index);
        for(const item of options.children)item.setAttribute('aria-pressed',String(item===option));
        check.disabled=false;
      },spatial?'vh-spatial-gate':'vh-option');
      option.setAttribute('aria-pressed','false');
      option.dataset.answerIndex=String(index);
      const marker=label('span',position+1,'vh-choice-position');
      marker.setAttribute('aria-hidden','true');
      const choice=q.choices[index];
      option.setAttribute('aria-label',(position+1)+'번, '+(q.choiceLabels?.[index]||choice));
      option.append(marker,label('span',choice,'vh-choice-label'));
      options.append(option);
    }
    host.append(options,check);
  }
  function spatialBuild(q){
    const stage=spatialStage(q);
    stage.append(label('p','마법 열매를 장바구니에 하나씩 넣어 보세요.','vh-spatial-instruction'));
    let total=0;
    const basket=label('div','','vh-spatial-basket');
    const value=label('output','0','vh-spatial-count');value.setAttribute('aria-live','polite');
    const items=label('div','','vh-spatial-collected');
    const icon=q.emoji||'🍎';
    const refresh=()=>{
      value.textContent=total+(q.unit||'개');
      remove.disabled=total===0;
      add.disabled=total===(q.max??20);
      items.textContent=(Array(Math.min(16,total)).fill(icon).join(' ')||'비어 있어요')+
        (total>16?' 외 '+(total-16)+'개':'');
    };
    basket.append(label('strong','🧺 마법 바구니','vh-spatial-basket-title'),value,items);
    stage.append(basket);
    const controls=label('div','','vh-spatial-controls');
    const add=button('➕ '+icon+' 담기',()=>{total=Math.min(q.max??20,total+1);refresh()},'vh-spatial-add');
    const remove=button('➖ 한 개 꺼내기',()=>{total=Math.max(0,total-1);refresh()},'vh-spatial-remove');
    add.setAttribute('aria-label','바구니에 하나 넣기');remove.setAttribute('aria-label','바구니에서 하나 빼기');
    controls.append(add,remove);
    stage.append(controls,button('🌟 이만큼 모았어요 · 정답 확인',()=>submit(total),'vh-wide'));
    refresh();
  }

  function showQuestion(q) {
    if (!q) return;
    phase='question'; question=q; gameId=q.gameId;
    root.dataset.questionId=q.questionId;root.dataset.gameId=q.gameId;root.dataset.questionSubject=q.subject||'';
    open(); resetBody();
    const skin=q.total===25?'tome':(q.gameId==='kind-dialogue'||q.gameId?.startsWith('hanja-'))?'scroll':'crystal';
    theme(skin);root.dataset.mode='question';
    ui.title.textContent=(q.gameId?.startsWith('hanja-')?'📜 ':'🧩 ')+(q.title || '생각해 볼까요?');
    ui.counter.textContent=q.paperRetry?'다시 연습 · '+q.index+'번':(q.index || 1)+' / '+(q.total || 3);
    if(q.pondGuided)paragraph('🌿 배움 산책 · '+({math:'수학',korean:'국어',english:'영어',hanja:'한자'}[q.subject]||'새로운 배움')+'에서 만난 이야기','pond-learning-progress');
    showRoundCue(Math.max(0,(q.index||1)-1),q.total||3);
    const order=q.choiceOrder??(q.choices||[]).map((_,i)=>i);
    const spoken=order.map((index,position)=>(position+1)+'번, '+(q.choiceLabels?.[index]||q.choices[index]));
    const recall=['meaning','sound'].includes(q.hanjaTask);
    const story=q.story, prompt=q.prompt;
    const narration=[story,prompt].filter(Boolean);
    const authored=q.narration?[q.narration.story,q.narration.prompt].filter(Boolean):[];
    const readOptions=order.flatMap((index,position)=>{
      const text=q.choiceLabels?.[index]||q.choices[index];
      return [{text:(position+1)+'번',lang:'ko-KR'},{text,lang:/^[a-zA-Z][a-zA-Z .,!?'-]*$/.test(text)?'en-US':'ko-KR'}];
    });
    narrationParts=authored.length?(recall?authored:[...authored,...readOptions]):null;
    voiceText=(recall?narration:[...narration,...spoken]).join('. ');
    if(skin==='tome'){
      const book=label('section','','vh-book-spread');
      const left=label('section','','vh-book-page vh-book-left');
      const right=label('section','','vh-book-page vh-book-right');
      book.append(left,right);ui.body.append(book);
      contentTarget=left;
    }
    if (story) paragraph(story,'vh-story');
    showOriginalImage(q.problemImage,'경시대회 '+(q.index||1)+'번 문제 그림');
    if (skin==='tome' && q.subject==='math') {
      const pad=document.createElement('math-scratchpad');
      pad.dataset.key=q.workspaceKey || [who,q.gameId,q.questionId].join('/');
      contentTarget.append(pad);
    }
    if(skin==='tome')contentTarget=ui.body.querySelector('.vh-book-right');
    paragraph(prompt || '무엇을 선택할까요?','vh-prompt');
    const scene=playfulScene({...q,id:q.questionId},q.gameId);
    if(scene){
      const experiment=label('div','','vh-play-activity');
      experiment.innerHTML=scene;contentTarget.append(experiment);
    }else showVisual(q.visual);
    if(q.cue){
      const listen=button('소리 듣기',()=>readLesson([q.cue]),'vh-secondary');
      listen.dataset.cue='audio';
      const scaffold=button('생각 힌트',()=>askForHint(scaffold),'vh-secondary');
      scaffold.dataset.cue='thinking';
      contentTarget.append(listen,scaffold);
    }
    if(q.gameId?.startsWith('hanja-'))ui.body.querySelector('.vh-visual-word')?.classList.add('vh-hanja-character');
    const mode=q.interactionType || 'choice';
    if(mode==='choice' && recall) {
      const reveal=button('보기를 펼쳐 고르기',()=>{
        reveal.remove();
        voiceText=[...narration,...spoken].join('. ');
        if(authored.length)narrationParts=[...authored,...readOptions];
        choiceQuestion(q,false);
        const first=ui.body.querySelector('[data-answer-index]');
        questionPages?.refresh();questionPages?.show(first);
        first?.focus({preventScroll:true});
      },'vh-secondary vh-recall-choices');
      contentTarget.append(reveal);
    } else if(mode==='choice')choiceQuestion(q,useSpatialInteraction(q));
    else if(mode==='build' && useSpatialInteraction(q))spatialBuild(q);
    else if(mode==='build' || mode==='numeric')numericQuestion(q,mode);
    else if (mode==='match') matchQuestion(q);
    else if (mode==='sequence'||mode==='memory'){
      const host=label('div','','vh-ordered-activity');
      contentTarget.append(host);
      const showAgain=mountOrderedActivity(host,q,{submit,requestHint:()=>request('HINT')});
      if(mode==='memory')revealOrder=showAgain;
    }
    else paragraph('아직 지원하지 않는 학습 유형이에요. 반짝 배움터에서 이어서 풀 수 있어요.','vh-story');
    contentTarget=ui.body;
    ui.listen.hidden = false;
    ui.note.hidden=true;
    ui.hint.textContent=q.cue?'글자로 보기 · 도움':'생각 힌트';
    ui.hint.hidden=!q.hintAvailable;
    ui.hint.disabled=false;
    pageLesson();
    ui.exit.hidden = false;
    ui.title.focus({preventScroll:true});
  }
  function showRoundCue(answered,total) {
    const stage=nativeProgressArt(answered,total),image=document.createElement('img');
    image.src=contentArt('props',({seed:'seed',sprout:'sprout',bud:'sprout',bloom:'flower'})[stage.split('/').pop()]||'seed');image.alt='';image.width=20;image.height=20;image.className='vh-round-image';
    ui.counter.dataset.stage=stage;ui.counter.setAttribute('aria-label',Math.min(total,Math.max(0,answered))+' / '+total+'개 답 확인');
    ui.counter.prepend(image);
  }
  function showRewardArt(id) {
    const holder=label('div','','vh-reward-art');
    const img=document.createElement('img');
    img.src=contentArt('props',id.includes('star')?'star':id==='bloom'?'flower':id==='sprout'?'sprout':'chest'); img.alt=''; img.width=88; img.height=88;
    holder.append(img);ui.body.append(holder);
  }
  let practiceStyles;
  function loadPracticeStyles() {
    if (!practiceStyles) {
      practiceStyles = new Promise((resolve,reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = new URL('../lesson-play.css?v=53b', import.meta.url).href;
        link.onload = resolve;
        link.onerror = () => {link.remove();practiceStyles = null;reject(new Error('Practice styles unavailable'));};
        document.head.append(link);
      });
    }
    return practiceStyles;
  }
  async function offerPractice(result, next) {
    if (typeof result.getPractice !== 'function') return;
    try {
      const [challenge, lesson] = await Promise.all([
        result.getPractice(), import('../lesson-play.js?v=59'), loadPracticeStyles()
      ]);
      if (challenge && phase === 'feedback' && next.isConnected) {
        lesson.addPracticeAction(next, challenge, ui.dialog, stopVoice);
      }
    } catch {
      // Graded feedback and navigation can still be used when offline.
    }
  }
  function showFeedback(result) {
    phase='feedback'; open();resetBody();
    theme(question?.total===25?'tome':gameId==='kind-dialogue'?'scroll':'crystal');
    root.dataset.mode='feedback';
    contentWorld?.pulse(result.correct?'correct':'learn');
    ui.title.textContent=result.correct?'맞았어요!':'풀이를 함께 볼까요?';
    ui.counter.textContent='이번 문제';
    showRoundCue(question?.index||1,question?.total||3);
    const comparison=label('dl','','vh-answer-comparison');
    const addAnswer=(title,value)=>{
      if(!value)return;
      const row=label('div','','vh-reviewed-answer');
      row.append(label('dt',title),label('dd',value));
      comparison.append(row);
    };
    if(!result.correct)addAnswer('내 답',result.submittedText);
    addAnswer(result.correct?'내가 맞힌 답':'알맞은 답',result.expectedText);
    if(comparison.children.length)ui.body.append(comparison);
    if(result.explanation)paragraph(result.explanation,'vh-explanation');
    showOriginalImage(question?.solutionImage,'경시대회 '+(question?.index||1)+'번 풀이 그림');
    const coins=gainedFromAnswer.map(gain=>resourceMeta[gain.subject][0]+' '+resourceMeta[gain.subject][1]+' +'+gain.amount).join(' · ');
    if(result.correct && result.earned>0)showRewardArt(gameId==='kind-dialogue'?'star_purple':'star_yellow');
    if(coins)paragraph('모은 재료 '+coins,'vh-answer-reward');
    if((result.recoveryEarned??0)>0)paragraph('다시 풀어서 찾은 답이에요.','vh-learning-bonus');
    voiceText=[result.correct?'맞았어요.':'풀이를 함께 봐요.',result.expectedText?'알맞은 답은 '+result.expectedText+'입니다.':'',result.explanation].filter(Boolean).join(' ');
    if(result.reviewNarration)narrationParts=[result.correct?'맞았어요.':'풀이를 함께 봐요.',...result.reviewNarration];
    if(result.pondGuided)showPondLearningProgress(result.pondSession);
    const next=question?.paperRetry?
      button('내 시험지로 돌아가기',()=>request('AREA_OPEN',{district:'bebsu'}),'vh-wide'):
      button(result.pondGuided&&result.pondSession?.allowed?'연못에 다시 가기 →':'다음 이야기 →',()=>request('NEXT'),'vh-wide');
    ui.body.append(next);
    if(!question?.paperRetry)offerPractice(result, next);
    ui.note.hidden=true;
    ui.listen.hidden = !voiceText;
    pageLesson();
    ui.title.focus({preventScroll:true});
  }
  function complete(result) {
    phase='complete';open();resetBody();
    theme('celebrate');root.dataset.mode='complete';
    contentWorld?.pulse('complete');
    const isChallenge=question?.total===25&&
      (gameId.startsWith('bebsu-')||gameId.startsWith('magic-'));
    ui.title.textContent=isChallenge?
      (gameId.startsWith('magic-')?'🧩 수학 이야기를 끝까지 만났어요!':'🏆 25개의 수학 이야기를 만나 봤어요!'):
      '🌷 오늘도 새로 발견했어!';
    ui.counter.textContent='완료';
    showRoundCue(question?.total||3,question?.total||3);
    showRewardArt(isChallenge?'star_rainbow':'bloom');
    if(result.gardenAdded!==false)sessionRounds++;
    paragraph(result.gardenAdded===false?'이 이야기의 꽃은 이미 정원에 피어 있어요.':'마을에 새로운 꽃이 피었어요!','vh-feedback');
    if(['memory-30','memory-14','memory-7'].includes(result.memoryMoment)){
      const memory=label('section','',`vh-memory-moment ${result.memoryMoment==='memory-30'?'guardian':result.memoryMoment==='memory-14'?'rare':''}`);
      memory.append(label('span',result.memoryMoment==='memory-30'?'🌳':result.memoryMoment==='memory-14'?'🌠':'🦋','vh-memory-icon'));
      memory.append(label('strong',result.memoryMoment==='memory-30'?'기억 수호수가 자랐어요!':result.memoryMoment==='memory-14'?'별빛 기억축제!':'기억나비가 찾아왔어요!','vh-memory-title'));
      memory.append(label('p',`${result.memoryDays||7}일 이상 지난 내용을 힌트 없이 다시 기억했어요. ${result.memoryItems||1}개의 기억이 오래 남아 있어요.`,'vh-memory-copy'));
      ui.body.append(memory);
    }
    // Completion art is shown ONLY after host COMPLETE_WORLD acknowledgement.
    const storyResult=activeStory?.learner===who?
      storyCompletionText(activeStory,result.gardenAdded):'';
    if(storyResult) {
      const scene=label('section','','vh-story-success');
      scene.append(label('span',activeStory.emoji,'vh-story-success-icon'));
      scene.append(label('strong',storyResult,'vh-story-success-text'));
      ui.body.append(scene);
    }
    if(isChallenge)paragraph((result.challengeBonus||0)>0?
      '🎁 오늘의 탐험 선물이 도착했어요!':
      '🌱 전에 만난 문제도 다시 살펴봐도 좋아요.','vh-challenge-bonus');
    paragraph('내 마을의 꽃 '+(result.flowers ?? 0)+'송이 · 가족 광장 '+(result.familyFlowers ?? 0)+'송이','vh-prompt');
    paragraph('어떤 단서를 보고 답을 골랐나요? 가족에게 내 생각을 한 문장으로 들려주세요.','vh-explanation');
    if(sessionRounds>=3)paragraph('세 번의 이야기를 마쳤어요. 눈과 몸도 잠깐 쉬어볼까요?','vh-small');
    mostRecentRoundId=result.roundId||'';
    voiceText=result.memoryMoment==='memory-30'?'한 달 전 배운 것을 스스로 다시 기억했어요. 기억 수호수가 마을에 뿌리내렸어요.':result.memoryMoment==='memory-14'?'오래 지난 기억을 스스로 다시 꺼냈어요. 별빛 기억축제가 열렸어요.':result.memoryMoment==='memory-7'?'며칠 전 배운 것을 스스로 다시 기억했어요. 기억나비가 찾아왔어요.':'오늘도 새로운 것을 배웠어요. 마법마을이 조금 더 자랐어요.';
    if(mostRecentRoundId)ui.body.append(button('💬 배운 방법을 말로 설명하고 기록하기',()=>showReflection(mostRecentRoundId),'vh-reflect-cta'));
    // Keep optional next learning available without forcing more play or changing the grade.
    const nextSteps=label('div','','vh-completion-actions');
    const nextSubject=['math','korean','english'].includes(question?.subject)?question.subject:'math';
    nextSteps.append(
      button('🧠 다음 배움 3걸음',()=>request('ADAPTIVE_OFFER',{
        subject:nextSubject,grade:who==='se'?'K':'G1'
      }),'vh-wide vh-next-learning'),
      button('🏡 마을로 돌아가기',close,'vh-secondary vh-completion-home')
    );
    ui.body.append(nextSteps);
    ui.exit.hidden=true;
    ui.listen.hidden=false;
    ui.title.focus({preventScroll:true});
  }
  function showReflection(roundId){
    phase='reflecting';open();resetBody();theme('scroll');root.dataset.mode='reflection';
    ui.title.textContent='📣 내 생각 이야기하기';ui.counter.textContent='내 방법 돌아보기';
    ui.hint.hidden=true;ui.listen.hidden=false;
    voiceText='가족이나 요정에게 내가 어떻게 했는지 말해 볼까요? 마음에 드는 방법을 하나 골라요.';
    paragraph('어떤 방법으로 생각했나요? 말하고 싶으면 가족에게 들려줘도 좋아요.','vh-story');
    const choices=[['count','🔢 하나씩 세어 보기'],['compare','⚖️ 서로 비교하기'],
      ['pattern','🧠 규칙 찾아보기'],['draw','✏️ 그림 그려보기'],['explain','💡 다른 말로 설명하기']];
    const grid=label('div','','vh-strategy-grid');let selected='';
    const confirm=button('✨ 생각한 방법 남기기',()=>{
      if(!selected)return;
      request('REFLECT',{roundId,strategy:selected});
    },'vh-wide');confirm.disabled=true;
    for(const [code,text] of choices){
      const choice=button(text,()=>{
        selected=code;confirm.disabled=false;
        for(const b of grid.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===choice));
      },'vh-strategy');choice.setAttribute('aria-pressed','false');grid.append(choice);
    }
    ui.body.append(grid,confirm);
    paragraph('설명하는 모습은 점수로 평가하지 않아요. 지금 말하기 싫으면 쉬어도 괜찮아요.','vh-small');
    ui.note.textContent='실제 설명 내용을 검사하거나 음성을 저장하지 않아요.';
    ui.title.focus({preventScroll:true});
  }
  function showReflectionResult(result){
    phase='reflection-result';open();resetBody();theme('celebrate');
    ui.title.textContent=result.reflectionEarned>0?'🌟 생각을 설명했어요!':'🌱 오늘의 생각을 기억해요';
    ui.counter.textContent='나의 이야기';showRewardArt(result.reflectionEarned>0?'star_blue':'sprout');
    paragraph(result.reflectionEarned>0?'내가 생각한 방법을 나눴어요!':
      result.reflectionReason==='daily-cap'?'오늘은 충분히 이야기했어요. 내일 또 만나 봐요.':
      '전에 나눈 이야기예요. 같은 생각도 다시 말해도 좋아요.','vh-learning-bonus');
    ui.body.append(button('🏡 마을로 돌아가기',close,'vh-wide'));
    ui.listen.hidden=true;ui.exit.hidden=true;
    ui.title.focus({preventScroll:true});
  }
  function showPondLearningProgress(status){
    const learning=status?.completedLearning||status?.learning;if(!learning)return;
    const box=label('div','','pond-learning-progress');
    box.append(label('strong','새 문제 '+(learning.done||0)+' / '+(learning.total||status.requiredItems||3)+'개를 만나 봤어요.'));
    const subjects=label('div','','pond-learning-subjects');
    for(const [id,n] of Object.entries(learning.counts||{}))if(n>0)subjects.append(label('span',(resourceMeta[id]?.[0]||'🌱')+' '+({math:'수학',korean:'국어',english:'영어',hanja:'한자'}[id]||id)+' '+n+'개'));
    box.append(subjects,label('p','맞았는지와 관계없이 새로운 생각을 해 본 기록이 쌓여요.'));
    ui.body.append(box);
  }
  function showPondLearningComplete(data){
    phase='pond-learning-complete';open();resetBody();theme('garden');root.dataset.mode='pond-learning-complete';
    ui.title.textContent='🌿 여러 배움터를 산책했어요';ui.counter.textContent='다시 만날 준비';
    showRewardArt('bloom');
    paragraph('여러 가지 새로운 생각을 만나 봤어요. 물고기에게 인사하러 갈까요? 지금 쉬어도 좋아요.','vh-story');
    paragraph('다음 연못 방문에 필요한 배움 재료도 준비했어요.','vh-small');
    ui.body.append(button('🐠 연못으로 돌아가기',()=>request('POND_OPEN'),'vh-wide'),button('🏡 마을에서 쉬기',close,'vh-secondary'));
    ui.note.textContent='배움과 돌봄을 천천히 이어가요.';ui.listen.hidden=true;ui.hint.hidden=true;
    ui.title.focus({preventScroll:true});
  }
  function update(data) {
    if (!data || typeof data !== 'object') return;
    // Heartbeats have their own channel: they never steal focus or retire a
    // child's answer request, and never rebuild the animated scene every second.
    if(data.requestId?.startsWith('pond-runtime-')){
      if(!data.requestId.startsWith(pondRuntimePrefix))return;
      if(data.pondRunning){$('vh-first-visit').hidden=true;ui.body.querySelector('.vh-first-visit-inline')?.remove();window.clearTimeout(firstVisitTimer);}
      if(data.pondSession)pondSession=data.pondSession;
      if(data.resources?.available)for(const [id,value] of Object.entries(data.resources.available)){
        if(!Number.isSafeInteger(value)||value<0)continue;
        const hud=root.querySelector('[data-hud-resource="'+id+'"]');if(hud)hud.textContent=String(value);
        const wallet=root.querySelector('[data-pond-resource="'+id+'"]');if(wallet)wallet.textContent=String(value);
      }
      pondExperience?.receive(data);syncPondActions();return;
    }
    if(retiredRequests.has(data.requestId)||data.action==='CANCEL')return;
    if((data.action==='SUBMIT'||data.action==='HINT')&&phase!=='question')return;
    if(data.action==='NEXT'&&phase!=='feedback'&&phase!=='waiting')return;
    if(data.action==='REFLECT'&&phase!=='reflecting')return;
    if(data.action==='COMPLETE_WORLD'&&phase!=='waiting')return;
    if(data.requestId?.startsWith('webui-') && pendingRequest && data.requestId!==pendingRequest)return;
    if(data.requestId===pendingRequest)pendingRequest='';
    busy = false;
    ui.dialog.setAttribute('aria-busy','false');
    if (!data.ok) {
      ui.home.disabled=ui.plaza.disabled=ui.quest.disabled=ui.bebsu.disabled=false;
      announce(data.error || '문제가 발생했어요. 다시 시도해 주세요.');
      return;
    }
    if(data.pondSession)pondSession=data.pondSession;
    announce('');
    if (data.action === 'INIT') root.dataset.ready = 'true';
    if(data.action==='INIT'||data.action==='START'||data.action==='SHOW_BEBSU'||
      data.action==='SHOW_PRACTICE'||data.action==='AREA_OPEN'||!data.ok)
      ui.home.disabled=ui.plaza.disabled=ui.quest.disabled=ui.bebsu.disabled=false;
    if (data.who === 'tae' || data.who === 'se') {
      if(who!==data.who){zone='home';activeStory=null;ui.area.textContent='나의 마을';ui.home.setAttribute('aria-current','page');ui.plaza.setAttribute('aria-current','false');}
      who=data.who;
      root.dataset.who=who;
      ui.name.textContent=(children[who]||'요정')+'의 마법마을';
      if(data.action==='INIT')syncAvatarStyle();
    }
    // Four subject resources are the primary child-facing currency.
    gainedFromAnswer=[];
    if(data.resources?.available && typeof data.resources.available==='object'){
      const next={};
      for(const subject of Object.keys(resourceMeta)){
        const value=Number(data.resources.available[subject]);
        next[subject]=Number.isSafeInteger(value)&&value>=0?value:0;
        const node=root.querySelector('[data-hud-resource="'+subject+'"]');
        if(node)node.textContent=String(next[subject]);
      }
      const previous=resourceBalancesByWho[who];
      if(data.action==='SUBMIT'&&previous)
        gainedFromAnswer=Object.keys(resourceMeta).map(subject=>({
          subject,amount:Math.max(0,next[subject]-previous[subject])
        })).filter(gain=>gain.amount>0);
      resourceBalancesByWho[who]=next;
    }
    showFirstVisitBonus(data.firstVisitBonus);
    ui.stars.textContent=String(data.available??0);
    if(data.cosmetics&&typeof data.cosmetics==='object'){
      const equipped=Object.values(data.cosmetics).filter(Boolean);
      ui.outfit.textContent=equipped.length?
        '🎀 요정 꾸미기 '+equipped.length+'종 적용 중':'✨ 선물 가게에서 요정을 꾸며요';
      root.dataset.outfit=equipped.length?'equipped':'plain';
      root.dataset.light=data.cosmetics.light||'';
      root.dataset.friend=data.cosmetics.friend||'';
      root.dataset.background=data.cosmetics.background||'';
    }
    if(Number.isFinite(data.reinforcementStars))reinforcementStars=data.reinforcementStars;
    if (Number.isFinite(data.flowers) && Number.isFinite(data.familyFlowers)) {
      ui.progress.textContent='배움 꽃 '+data.flowers+'송이 · 가족 꽃 '+data.familyFlowers+'송이'+
        (data.garden?' · 가꾸는 식물 '+data.garden.plants.length+'개':'')+
        (reinforcementStars>0?' · 생각·복습 별 '+reinforcementStars+'개':'');
    }
    if(data.action.startsWith('GARDEN_'))showGarden(data);
    else if(data.action==='AREA_OPEN'){
      root.dataset.district=data.district||'';
      if(data.district==='career')showCareer(data.career);
      else if(data.district==='pond')showPond(data.pondShop,data.pondNotice,data.pondSession,data.action,data.itemChanged);
      else if(data.district==='ocean')showOcean(data.pondShop,data.pondNotice);
      else if(data.district==='bebsu')showPaperShelf(data.shelf);
      else if(data.district==='kma'||data.district==='practice')showChallengePicker(data);
      else if(data.district==='shop')showShop(data.shop);
      else if(data.district==='garden')showGarden(data);
      else if(data.district==='growth')showGrowthTower(data.growth);
      else showAreaMissions(data.missions);
    }
    else if(['CAREER_OPEN','CAREER_TOGGLE','CAREER_UNLOCK'].includes(data.action))showCareer(data.career);
    else if(['POND_OPEN','POND_ADOPT','POND_FEED'].includes(data.action))showPond(data.pondShop,data.pondNotice,data.pondSession,data.action,data.itemChanged);
    else if(['OCEAN_OPEN','OCEAN_ADOPT','OCEAN_FEED'].includes(data.action))showOcean(data.pondShop,data.pondNotice);
    else if(data.action==='SHOW_BEBSU'||data.action==='SHOW_PRACTICE')showChallengePicker(data);
    else if(data.action==='AREA_SET_STAGE')showGrowthTower(data.growth);
    else if(['SHOP_OPEN','SHOP_BUY','SHOP_EQUIP','SHOP_UNEQUIP'].includes(data.action))showShop(data.shop);
    else if(data.action==='ADAPTIVE_OFFER')showAdaptive(data.adaptive);
    else if(data.action==='RELATIONSHIP_OPEN')showFriends(data);
    else if(data.action==='ECOLOGY_OPEN')showEcology(data);
    else if(data.pondLessonComplete)showPondLearningComplete(data);
    else if (data.action==='START' || data.action==='PAPER_RETRY'||data.action==='NEXT'||data.action==='POND_LEARN') {
      if (data.finished) {
        phase='waiting';
        ui.dialog.setAttribute('aria-busy','true');
        // Unity normally sends COMPLETE_WORLD after its celebration. The 2D
        // fallback has no Unity instance, so finish through the SAME host
        // transaction and idempotent completion ledger, not a client reward.
        if(root.dataset.lite==='true'&&data.action==='NEXT'&&data.roundId){
          queueMicrotask(()=>request('COMPLETE_WORLD',{roundId:data.roundId}));
        }
        return;
      }
      if(data.answered){question=data.question;gameId=data.question.gameId;showFeedback(data);}
      else if (data.question) showQuestion(data.question);
    } else if(data.action==='HINT' && phase==='question') {
      // Only open a strategy after the bridge has recorded assistance.
      const trigger=stepHintTrigger;
      stepHintTrigger=null;
      if(trigger && question) {
        const active=question;
        stopVoice();
        import('../platform/step-hints.js?v=54').then(({showStepHints})=>{
          if(phase==='question' && question===active && trigger.isConnected)
            showStepHints(trigger,active,{id:active.gameId,subject:active.subject});
        }).catch(()=>{
          if(phase!=='question' || question!==active)return;
          // The bridge's listening hint contains the transcript. Keep it
          // behind the original, explicitly labelled transcript control.
          if(active.cue)announce('힌트를 불러오지 못했어요. 소리를 다시 들어 봐요.');
          else {
            const hint=ui.body.querySelector('.vh-hint-text')||paragraph(data.hint,'vh-explanation vh-hint-text');
            hint.tabIndex=-1;
            questionPages?.refresh();questionPages?.show(hint);hint.focus({preventScroll:true});
          }
        });
        return;
      }
      if(revealOrder)revealOrder();
      const old=ui.body.querySelector('.vh-hint-text');
      if(!old){
        const hint=paragraph(data.hint,'vh-explanation vh-hint-text');
        hint.setAttribute('role','status');
        hint.tabIndex=-1;
        if(!revealOrder){questionPages?.refresh();questionPages?.show(hint);hint.focus({preventScroll:true});}
      }
      ui.hint.disabled=true;
      contentWorld?.pulse('hint');
      voiceText=data.hint||voiceText;
      if(data.hintNarration)narrationParts=[data.hintNarration];
      ui.note.textContent='힌트를 보고 내 힘으로 답을 골라요.';
    } else if(data.action==='SUBMIT') {
      showFeedback(data);
    } else if(data.action==='COMPLETE_WORLD') {
      complete(data);
    } else if(data.action==='REFLECT') {
      showReflectionResult(data);
    }
  }
  // A dot village already supplies the setting behind its dialog.
  // Native rooms own their own material props and their renderer.
  if(!banner)contentWorld=mountContentWorld({root,sendToUnity,getContext:()=>({
    subject:question?.subject||root.dataset.questionSubject||'',
    gameId:question?.gameId||gameId||'',total:question?.total||0,visual:question?.visual||null,
    district:root.dataset.district||''
  })});
  function visit(id){
    if(!safeExplore())return;
    switch(id){
      case 'quest':return storyChoice(recommendedStories(who)[0]);
      case 'garden':return request('GARDEN_OPEN',{slot:-1});
      case 'friends':return request('RELATIONSHIP_OPEN');
      case 'ecology':return request('ECOLOGY_OPEN');
      case 'shop':return request('SHOP_OPEN');
      case 'ocean':return request('OCEAN_OPEN');
      case 'adaptive':
        adaptiveGrade=who==='se'?'K':'G1';adaptiveSubject='math';
        return request('ADAPTIVE_OFFER',{subject:adaptiveSubject,grade:adaptiveGrade});
      case 'bebsu':return request('AREA_OPEN',{district:'bebsu'});
      default:return travelToDistrict(id);
    }
  }
  return {update,announce,close,visit,
    syncMotion:()=>sendToUnity(reducedMotion?'MOTION_LOW':'MOTION_FULL'),
    syncAvatarStyle};
}
