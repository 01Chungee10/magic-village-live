import {freshAtStage,responseTrend} from './irt.js';
import {schoolArt} from '../pixel/school-art.js';
import * as Progress from './progress.js';
import {SUBJECTS} from './catalog.js';
import {MODE_LABELS} from './activity-ui.js';
import {featuredGame,lessonFor,renderWorkedExample} from './lesson-book.js';

const art = {
  'clue-library':'npc_owl', 'kind-dialogue':'npc_fox', 'growth-english-1':'npc_cat',
  'fairy-baskets':'strawberry', 'sharing-kitchen':'npc_bunny','snack-count':'strawberry',
  'unit-garden':'balance','school-shop':'chest','word-forest':'npc_squirrel',
  'measure-lab':'balance','time-day':'hourglass','day-order':'hourglass','classroom-bag':'book',
  'listening-missions':'listen','phonics-train':'globe','word-builder':'scroll',
  'number-picnic':'abacus','block-patterns':'crystal','story-sequence':'book',
  'sound-workshop':'listen','picture-pairs':'rabbit','english-rainbow':'globe'
};
// Only published activity names change. Keep catalog IDs and original
// assessment titles so archived answers still reference the same items.
const activityTitle=game=>({
 'clue-library':'두 단서로 사건 풀기',
 'snack-count':'간식 세기',
 'growth-korean-1':'듣고 그림 찾기',
 'growth-math-3':'생활 속 수와 길이',
 'growth-math-4':'묶음과 단위 계산하기',
 'growth-korean-4':'글에서 근거 찾기',
 'growth-english-3':'영어 문장 완성하기',
 'kind-dialogue':'친구에게 해 줄 말 고르기',
 'unit-garden':'길이와 무게 재기',
 'fairy-baskets':'딸기를 두 바구니에 나누기',
 'sharing-kitchen':'간식 똑같이 나누기',
 'growth-english-1':'영어 듣고 동물 찾기'
})[game.id]||game.title;
const pickArt = game => art[game.id] || game.subject;
const description = game => ({
  'clue-library':'두 단서를 골라 사건을 해결해요.',
  'snack-count':'딸기를 세어 바구니에 담아요.',
  'growth-math-3':'덧셈과 뺄셈을 하고 시계도 읽어 봐요.',
  'growth-math-4':'같은 수씩 묶어 세고, 길이와 무게의 단위를 바꿔 봐요.',
  'growth-korean-4':'글을 읽고 일이 일어난 까닭을 찾아봐요.',
  'growth-english-3':'알맞은 낱말을 골라 짧은 문장을 완성해요.',
  'kind-dialogue':'내가 한 말에 친구가 뭐라고 답할까요?',
  'unit-garden':'리본을 자르고 과일의 무게를 재요.',
  'fairy-baskets':'딸기를 옮기면 모두 몇 개가 될까요?',
  'sharing-kitchen':'친구마다 똑같이 간식을 나눠요.',
  'growth-english-1':'소리를 듣고 숨어 있는 동물을 찾아요.'
})[game.id] || lessonFor(game.id)?.goal || game.description;

export function learningHome({who,filter,modeFilter,showAll,plan,summary,games,library,esc,resources,loading}) {
  const learner = Progress.LEARNERS[who];
  const young=who==='se';
  const stats = new Map(summary.games.map(record => [record.id,record]));
  const byId = new Map(games.map(game => [game.id,game]));
  const matches = entry => entry && (filter==='all' || entry.subject===filter);
  const active = summary.games.filter(record => record.resume && matches(record))
    .map(record => ({game:byId.get(record.id), history:Progress.gameProgress(record.id,who)}))
    .filter(({game,history}) => game?.kind==='quiz' && history.round && !history.round.finished)
    .sort((a,b)=>b.history.lastPlayed-a.history.lastPlayed)[0];
  const missions = plan.missions.filter(matches);
  const review = missions.find(m => m.kind==='review');
  const subject = filter==='all' ? 'math' : filter;
  // An unfinished or due activity wins over suggestions. A change in the
  // selected or recommended stage must not send either learner back to stage 1.
  const stage=Progress.stageSelection(subject,who);
  const starterId=stage===1&&young?{math:'snack-count',korean:'growth-korean-1'}[subject]:
    !young&&subject!=='hanja'&&stage>=3?'growth-'+subject+'-'+stage:null;
  const lesson=byId.get(starterId||featuredGame(subject,stage));
  const firstLesson=lesson&&!stats.get(lesson.id)?.started?lesson:null;
  const promoted=missions.filter(m=>m.kind==='challenge').map(m=>byId.get(m.gameId))
    .find(g=>g?.growth && g.stage>Progress.stageSelection(g.subject,who));
  // A successful five-item round uses most of the eight-item core bank.
  // Follow it with a different application before offering the same set.
  // Explicit choices, unfinished work, reviews and earned previews come first.
  const bySubject={
    math:['school-shop','measure-lab','sharing-kitchen'],
    korean:['clue-library','story-sequence'],
    english:['sentence-picnic','phonics-train','classroom-bag']
  };
  const applications=[];
  let nextApplication;
  if(who==='tae'&&stage>=learner.defaultStage[subject]&&bySubject[subject]){
    const profile=Progress.exportRecords().platform.profiles[who];
    const trend=responseTrend(profile.games,subject,stage);
    if(!trend.support){
      for(const id of bySubject[subject]){
        const game=byId.get(id);
        if(!game||game.minStage>stage||game.maxStage<stage)continue;
        if(freshAtStage(game,profile.games[id]?.records,stage,trend.ceiling)>=3)applications.push(game);
      }
      const last=Object.values(profile.games).reduce((n,g)=>Math.max(n,g.lastPlayed||0),0);
      const core=profile.games[lesson?.id];
      if(core?.round?.finished&&core.lastPlayed===last&&core.round.strategy!=='review'&&
        trend.n>=3&&trend.consecutive>=2)nextApplication=applications[0];
    }
  }
  const applicationText={
    'school-shop':['거스름돈 계산하기','가진 돈으로 살 수 있는 물건과 거스름돈을 구해요.'],
    'measure-lab':['단위를 바꿔 비교하기','길이와 무게를 같은 단위로 바꾸어 비교해요.']
  };
  const title=game=>(applications.includes(game)&&applicationText[game.id]?.[0])||activityTitle(game);
  const instructions=game=>(applications.includes(game)&&applicationText[game.id]?.[1])||description(game);
  const spotlight = active?.game || byId.get(review?.gameId) || promoted || firstLesson || nextApplication ||
    byId.get(missions[0]?.gameId) || lesson || library.find(matches);
  const current = active?.history.round;
  const mission = spotlight&&spotlight===nextApplication&&!active&&!review?{kind:'transfer',strategy:'adaptive'}:
    missions.find(m=>m.gameId===spotlight?.id);
  const playProps = (game,task) => {
    const purpose = task?.kind || (game.id==='fairy-baskets'?'foundation':'');
    return 'data-action="play" data-game="'+esc(game.id)+'" data-strategy="'+esc(task?.strategy||'adaptive')+'" data-purpose="'+esc(purpose)+'" '+(loading?'disabled':'');
  };
  function tile(game) {
    const task = missions.find(m=>m.gameId===game.id);
    const pending = stats.get(game.id)?.resume;
    const image = '<img data-art46="atlas" src="'+schoolArt(pickArt(game))+'" width="68" height="68" loading="lazy" alt="">';
    const label = pending?'이어서 하기':task?.kind==='review'?'다시 풀기':SUBJECTS[game.subject].name;
    const body = '<span class="shelf-graphic">'+image+'</span><span class="shelf-copy"><small>'+label+'</small><strong>'+esc(title(game))+'</strong><span>'+esc(instructions(game))+'</span></span>';
    const attrs = 'class="shelf-story '+game.subject+'"';
    return game.kind==='external'
      ? '<a '+attrs+' href="'+esc(game.url)+'" data-external="'+esc(game.id)+'">'+body+'</a>'
      : '<button '+attrs+' '+playProps(game,task)+'>'+body+'</button>';
  }

  const controls = Object.entries(SUBJECTS).map(([id,sub]) =>
    '<button type="button" data-action="filter" data-subject="'+id+'" aria-pressed="'+(filter===id)+'">'+sub.name+'</button>').join('');
  const hero = () => {
    if (!spotlight) return '';
    const roundSize = current?.ids.length || learner.roundSize;
    const suggestion=mission?.kind==='review'?'오늘의 복습':
      spotlight===promoted?'다음 단계 도전':spotlight===nextApplication?'배운 방법 써 보기':young?'세희의 그림 놀이':'태희의 오늘 문제';
    const eyebrow = current ? '하던 놀이 · '+(current.index+1)+' / '+roundSize :
      suggestion+' · '+roundSize+'문제';
    const copy = current?.answers?.[current.index] ? '방금 푼 문제의 풀이부터 이어 봐요.' :
      mission?.kind==='review' && !current ? mission.reason : instructions(spotlight);
    return '<section class="owl-lesson" data-scene="'+esc(spotlight.subject)+'"><div><small>'+eyebrow+'</small><h1 tabindex="-1">'+esc(title(spotlight))+'</h1>'+
      '<p>'+esc(copy)+'</p><button class="owl-go" '+playProps(spotlight,current?{kind:current.purpose,strategy:current.strategy}:mission)+'>'+
      (current?'이어서 하기':mission?.kind==='review'?'다시 풀기':young?'시작하기':'문제 풀기')+' <span aria-hidden="true">›</span></button></div></section>';
  };

  const subjectKey={math:'ma',korean:'kr',english:'en',hanja:'hj'}[filter];
  const early='./early/?who='+who+(subjectKey?'&amp;subject='+subjectKey:'');
  const subjectLink='<a class="seed-tree-link" href="'+early+'"><img src="'+schoolArt('sprout')+'" alt="" width="42" height="42"><span><small>'+(young?'배움 나무':'유치 · 초1 · 초2')+'</small><strong>'+(young?'그림으로 배우기':'학년별 문제')+'</strong></span><b>주제 고르기 ›</b></a>';
  const fit='<a class="fit-link" href="'+early+'#fit/'+(subjectKey||'ma')+'/keep"><img src="'+schoolArt('crystal')+'" alt="" width="42" height="42"><span><small>'+SUBJECTS[subject].name+'</small><strong>맞춤 문제</strong></span><b>계속 풀기 ›</b></a>';
  const pictureIds=new Set();
  function pictureChoices(){
    // Stable pictures let a beginning reader select an activity without reading its title.
    const choices=[['snack-count','strawberry','수 세기'],['growth-korean-1','bunny','그림 찾기'],
      ['growth-english-1','cat','영어 듣기'],['block-patterns','crystal','규칙 찾기']];
    return '<div class="picture-games" role="group" aria-label="그림으로 고르기">'+choices
      .filter(([id])=>id!==spotlight?.id&&byId.has(id)).slice(0,3)
      .map(([id,image,title])=>{
       pictureIds.add(id);
       const game=byId.get(id);
       return '<button '+playProps(game,missions.find(m=>m.gameId===id))+'><img src="'+schoolArt(image)+'" alt="" width="54" height="54">'+title+'</button>';
      }).join('')+'</div>';
  }
  const suggestedPaths=!showAll&&!young?'<div class="primary-routes">'+subjectLink+fit+'</div>':
    (young&&!showAll&&filter==='all'?pictureChoices():'')+subjectLink;
  const eligible = library.filter(matches);
  const modes = [['all','모든 방법'],...Object.entries(MODE_LABELS).filter(([id])=>eligible.some(g=>g.modes?.includes(id)))];
  const selected = modes.some(([id])=>modeFilter===id)?modeFilter:'all';
  const catalog = eligible.filter(g=>selected==='all'||g.modes?.includes(selected));
  const display = new Map();
  const add = game => {
    if (matches(game) && game.id!==spotlight?.id && !pictureIds.has(game.id) && !/^magic-(?:g|m)\d+-challenge$/.test(game.id)) display.set(game.id,game);
  };

  const lastVisit = new Map(eligible.map(game=>[game.id,stats.get(game.id)?.started ? Progress.gameProgress(game.id,who).lastPlayed : 0]));
  const byStage = eligible.filter(g=>g.adventure && Progress.stageSelection(g.subject,who)>=g.minStage &&
      Progress.stageSelection(g.subject,who)<=g.maxStage)
    .sort((a,b)=>lastVisit.get(a.id)-lastVisit.get(b.id));
  // One option per subject on the mixed shelf. Review keeps priority over new material.
  if(filter==='all'){
    const subjects=(young?['korean','english','math']:['korean','english','math','hanja']).filter(id=>id!==spotlight?.subject);
    const wanted = review && review.gameId!==spotlight?.id ? [review.subject,...subjects] : subjects;
    for(const id of new Set(wanted)){
      const task=missions.find(m=>m.subject===id && m.gameId!==spotlight?.id);
      const stage=Progress.stageSelection(id,who);
      const starter=id==='korean'?(stage>=3?'clue-library':'kind-dialogue'):featuredGame(id,stage);
      const activity = byId.get(starter);
      const fresh=activity && !stats.get(starter)?.started;
      const next=task?.kind==='review' ? byId.get(task.gameId) :
        (fresh?activity:byId.get(task?.gameId)||byStage.find(g=>g.subject===id)||activity);
      add(next);
    }
  }
  if(filter!=='all')for(const game of applications)add(game);
  for(const task of missions) add(byId.get(task.gameId));
  if(filter==='math') add(byId.get('fairy-baskets'));
  for(const game of byStage) add(game);
  for(const game of eligible) add(game);
  const tiles = showAll?catalog:[...display.values()].slice(0,3);
  const options = modes.map(([id,name])=>'<option value="'+id+'" '+(selected===id?'selected':'')+'>'+name+'</option>').join('');
  const stories = !showAll && filter==='all' ?
    '<a class="post-flight" href="./moon-post/?who='+who+'"><img alt="" width="84" height="56" src="'+schoolArt('letter')+'">'+
    '<span><small>달빛 우체국</small><strong>선물 배달하기</strong></span><span>길 찾기 ›</span></a>' : '';
  const revisit = !showAll && summary.games.some(g=>g.started&&matches(g)&&byId.get(g.id)?.kind==='quiz')
    ? '<details class="recall-shelf" data-recall="'+who+'"><summary><img src="'+schoolArt('hourglass')+'" width="34" height="38" alt="">복습할 문제</summary><div class="recall-list" aria-live="polite"></div></details>' : '';
  // Older grade papers remain available in the full catalog. Do not feature
  // a single, fixed grade-five examination above the learner's current work.
  const practice = !young&&!showAll&&filter==='math'
    ? '<button class="grade-lab" data-action="workbooks"><img src="'+schoolArt('abacus')+'" width="45" height="45" alt="">학년별 수학 문제집 고르기 ›</button>' : '';
  return '<section class="library-home" data-track="'+(young?'preschool':'primary')+'">'+(showAll?'<h1 tabindex="-1">과목별 문제 고르기</h1>':hero())+revisit+
    (filter==='english'?'<a class="post-flight" href="./talk/?who='+who+'"><img src="./pixel/assets/shore/puffin.webp" width="58" height="58" alt=""><span><small>포구 영어회화</small><strong>영어로 대화하기</strong></span><span>말하기 ›</span></a>':'')+
    suggestedPaths+
    '<div class="shelf-heading"><h2>'+(showAll?'놀이 고르기':'다른 놀이')+'</h2>'+
    '<button data-action="all-games">'+(showAll?'오늘의 추천으로':'모두 보기')+' <span aria-hidden="true">›</span></button></div>'+
    '<div class="shelf-tools"><div role="group" class="shelf-subject" aria-label="과목 고르기">'+controls+'</div>'+
    (showAll?'<label>놀이 방법 <select id="mode-select">'+options+'</select> · '+catalog.length+'가지</label>':'')+'</div>'+
    '<div class="shelf-grid">'+tiles.map(tile).join('')+'</div>'+stories+practice+
    (!showAll?'<div class="library-extras">'+renderWorkedExample(spotlight?.id,esc)+(spotlight?.id==='fairy-baskets'?'<number-lab></number-lab>':'')+'</div>':'')+
    '<details class="library-inventory"><summary>내 별과 배움 재료</summary>'+resources+
    '<button type="button" class="secondary" data-action="collection">별 선물 고르기</button></details></section>';
}
