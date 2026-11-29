import {languageSpec} from './playful-language.js';
import {mathWorkshop} from './playful-math.js';

// These models use only the evidence and choices visible to the learner.
const movement = {
  '껑충':['jump','높이 뛰어요'], '껑충껑충':['jump','높이 뛰어요'], '펄쩍펄쩍':['jump','힘차게 뛰어요'],
  '엉금엉금':['crawl','몸을 낮추고 기어요'], '빙글빙글':['spin','제자리에서 돌아요'],
  '쿵쿵':['stomp','발을 세게 디뎌요'], '살금살금':['tiptoe','발끝으로 살살 걸어요'],
  '주룩주룩':['rain','빗줄기가 아래로 흘러요'], '꾸벅꾸벅':['nod','고개가 자꾸 숙여져요'],
  '반짝반짝':['spark','빛이 밝아졌다 어두워져요']
};

const experiments = {
  'korean-growth-1-01':['문을 열면?', '🚪', '문 열기', ['멍멍! 꼬리를 흔들어요.','야옹! 수염을 씰룩여요.','긴 귀가 쫑긋 올라가요.'], ['jump','tiptoe','jump']],
  'korean-growth-1-02':['빗방울 실험', '🌧️', '비 뿌리기', ['모자 챙에서 빗물이 떨어져요.','우산 위로 빗물이 흘러내려요.','운동화가 빗물에 젖어요.'], ['rain','rain','rain']],
  'korean-growth-1-03':['과일 단면 가게', '🔎', '속 들여다보기', ['딸기 겉에 씨가 콕콕 있어요.','사과 속에 씨앗 방이 보여요.','껍질 속에도 길쭉한 모양이에요.'], ['spark','spark','spark']],
  'korean-growth-1-04':['외출 준비실', '🧒', '입혀 보기', ['발이 쏙 들어가요.','손가락이 쏙 들어가요.','머리에 폭 얹혀요.'], ['stomp','jump','nod']],
  'korean-growth-1-05':['바람 실험실', '🌬️', '후후 불기', ['곰 인형의 털이 흔들려요.','풍선에 바람이 차올라요.','책장이 팔랑팔랑 넘어가요.'], ['nod','grow','spin']],
  'korean-growth-1-06':['숲속 발자국', '🌳', '따라가 보기', ['땅을 따라 느릿느릿 기어요.','발끝으로 사뿐히 걸어요.','날개를 펴고 가지로 날아요.'], ['crawl','tiptoe','jump']],
  'korean-growth-1-07':['물 한 방울', '💧', '물 따르기', ['물방울이 컵 안에 모여요.','모자 천을 따라 흘러요.','양말에 물이 스며들어요.'], ['grow','rain','rain']],
  'korean-growth-1-08':['이야기 탐정', '🔍', '살펴보기', ['손잡이 끝에 솔이 있어요.','종이를 넘기니 다음 장이 보여요.','보들보들한 털과 두 귀가 있어요.'], ['nod','spin','spark']]
};

const commandActs = {
  '귀를 짚어요.':['👂','귀를 톡 짚어요','nod'], '코를 짚어요.':['👃','코를 톡 짚어요','nod'], '손을 들어요.':['✋','손이 위로 올라가요','jump'],
  '박수 두 번 치기':['👏','짝, 짝!','twice'], '박수 한 번 치기':['👏','짝!','once'], '발 두 번 구르기':['🦶','쿵, 쿵!','twice'],
  '의자 위':['⚽','의자 위에 공을 놓아요','above'], '의자 아래':['⚽','의자 아래에 공을 놓아요','below'], '가방 안':['⚽','가방 안에 공을 넣어요','inside'],
  '파란 연필로 동그라미 그리기':['🔵','파란 동그라미가 생겨요','grow'], '빨간 연필로 동그라미 그리기':['🔴','빨간 동그라미가 생겨요','grow'], '빨간 연필로 네모 그리기':['🟥','빨간 네모가 생겨요','grow'],
  '책을 가져가고 공은 두기':['📕','책을 챙기고 공을 두어요','pack'], '공을 가져가고 책은 두기':['⚽','공을 챙기고 책을 두어요','pack'], '책과 공을 모두 가져가기':['📕⚽','책과 공을 함께 챙겨요','pack']
};

const shareDishes = {'sharing-kitchen-01':2,'sharing-kitchen-03':2,'sharing-kitchen-04':2,'sharing-kitchen-07':4,'growth-math-2-07':2,'growth-math-2-08':2};
const int = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const simpleGlyph = s => typeof s === 'string' && /^\p{Script=Han}$/u.test(s);

export function playSpec(q, gameId = q?.gameId) {
  if (!q || q.problemImage || gameId === 'fairy-baskets') return null;
  const language = languageSpec(q,gameId);
  if (language) return language;
  const id = q.questionId || q.id;
  const v = q.visual || {}, options = q.choices || [];
  if (['meaning','sound'].includes(q.hanjaTask) && simpleGlyph(v.text)) {
    return {kind:'ink', glyph:v.text};
  }
  if (v.kind === 'counters' && ['+','-'].includes(v.operator) && int(v.left,20) && int(v.right,20)
      && (v.operator === '+' ? v.left + v.right <= 20 : v.right <= v.left)) {
    return {kind:'transfer', operation:v.operator, emoji:v.emoji, left:v.left, right:v.right};
  }
  const math = mathWorkshop(q,gameId);
  if (math) return math;
  if (v.kind === 'groups' && Array.isArray(v.groups) && v.groups.length && v.groups.every(g=>int(g.count,12))) {
    const [first, second] = v.groups;
    if (shareDishes[id] && !second) return {kind:'share', emoji:first.emoji, total:first.count, dishes:shareDishes[id]};
    if (gameId === 'growth-math-1' || gameId === 'snack-count') {
      if (!second && /몇/.test(q.prompt || '')) return {kind:'collect', emoji:first.emoji, total:first.count};
      if (v.groups.length === 2 && /많|적|똑같/.test(q.prompt || '')) return {kind:'pair', groups:v.groups.map(({label,count,emoji})=>({label,count,emoji}))};
    }
  }
  if (!options.length) return null;
  if (v.kind === 'word' && v.text?.includes('?') && options.every(o=>/\p{Extended_Pictographic}/u.test(o)) && v.text.length < 55) {
    return {kind:'pattern', line:v.text, options};
  }
  if (v.kind === 'word' && /^_[a-z]{1,4}$/i.test(v.text) && options.every(o=>/^[a-z]$/i.test(o))) {
    return {kind:'spell', line:v.text, options};
  }
  if (options.every(o=>Object.hasOwn(movement,o))) {
    return {kind:'actor', title:'낱말 인형극', set:'🌳', action:'연기하기', cards:options.map(o=>[v.emoji || '🐰',movement[o][1],movement[o][0]]), options};
  }
  if (options.every(o=>Object.hasOwn(commandActs,o))) {
    return {kind:'actor', title:'영어 지휘소', set:options.includes('의자 위')?'🪑':'🎪', action:'해 보기', cards:options.map(o=>commandActs[o]),options};
  }
  const experiment = Object.hasOwn(experiments,id) && experiments[id];
  if (experiment && options.length === experiment[3].length) {
    const [title,set,action,observations,motions] = experiment;
    return {kind:'actor', title,set,action, cards:options.map((o,i)=>[o,observations[i],motions[i]]),options:q.choiceLabels?.length?q.choiceLabels:options};
  }
  if (['growth-english-1','picture-pairs'].includes(gameId) && options.every(o=>/\p{Extended_Pictographic}/u.test(o))) {
    const paint = options.every(o=>['🔵','🔴','🟡','🟢'].includes(o));
    const cards = options.map((o,i)=>[o,(q.choiceLabels?.[i] || o)+(paint?' 물감을 찍었어요.':' 카드를 우편함에 넣었어요.'),paint?'grow':'pack']);
    return {kind:'actor',theme:paint?'flag':'post',title:paint?'깃발 염색소':'그림 우체국',set:paint?'🏳️':'📮',action:paint?'물감 찍기':'보내 보기',cards,options:q.choiceLabels?.length?q.choiceLabels:options};
  }
  return null;
}
