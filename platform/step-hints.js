import {languageSteps} from './step-language.js';

// Each pair teaches a new example independently of the current target and score.
const guide = (idea,example,reason) => ({idea,example,reason});
const methods = {
  add:guide('처음 무리의 끝에서 시작해 새로 온 것만 이어 세어 봐요.',
    '밤을 주웠어요. ●●와 ●를 한 봉지에 넣으면?', '●● 옆에 ●를 붙이면 ●●●가 돼요. 먼저 센 밤은 다시 세지 않아요.'),
  remove:guide('처음 무리를 그리고 떠난 만큼만 가려요. 가리지 않은 쪽이 무엇인지 생각해요.',
    '구슬 ●●●에서 맨 끝 구슬을 친구에게 주면?', '●● ×처럼 주었던 것에 표시해요. 표시 없는 ●●만 남아요.'),
  missing:guide('전부를 먼저 그린 뒤, 이미 보이는 만큼 표시해요. 남은 자리가 빈칸이에요.',
    '새 둥지의 자리 ○○○에 새가 ●●만큼 앉았어요.', '자리를 채우면 ●●○예요. 비어 있는 ○만 따로 살펴봐요.'),
  difference:guide('두 줄의 시작을 맞추고 하나씩 짝지어요. 짝이 없는 쪽만 다시 살펴봐요.',
    '새 ●●●와 둥지 ○○를 하나씩 짝지으면?', '●○   ●○   ●  처럼 새 한 마리가 남아요. 모자란 둥지만큼 차이가 나요.'),
  count:guide('한쪽 끝에서 시작해요. 물건을 하나 짚을 때마다 수를 한 번만 말해요.',
    '별을 세다가 어디까지 셌는지 잊었어요. ☆ ☆ ☆', '★ ★ ☆처럼 센 별만 색칠해 두면 다음에 어디를 짚을지 보여요.'),
  groups:guide('한 묶음에 든 수와 묶음이 몇 개인지 따로 찾아요. 한 묶음씩 늘려 봐요.',
    '버튼을 ●●씩 묶어 놓았어요. [●●] [●●] [●●]', '한 묶음에 든 양을 묶음 수만큼 더해요. ●● + ●● + ●●를 한꺼번에 셀 수도 있어요.'),
  divide:guide('나눠 받을 곳을 먼저 그려요. 각자에게 하나씩 한 바퀴를 돌 때마다 같은 양을 줘요.',
    '귤 ●●●●를 두 접시에 똑같이 놓아요.', '각 접시에 하나씩 두 바퀴를 돌리면 [●●] [●●]가 돼요. 한 접시만 세어요.'),
  pattern:guide('이웃한 수 사이의 간격을 비교해요. 커지는지 작아지는지도 살펴봐요.',
    '돌다리의 발판이 ● · ● · ● · □ 순서로 놓였어요.', '발판마다 빈칸을 하나씩 건너뛰어요. □에 발판을 놓으면 간격이 맞아요.'),
  repeat:guide('처음부터 다시 나오는 가장 짧은 무늬를 찾아요. 마지막 묶음에서 빠진 자리를 찾아요.',
    '▲ ♥ ♥   ▲ ♥ ♥   ▲ ♥ □', '▲ ♥ ♥가 한 묶음이에요. 마지막 묶음에서 하트가 하나 빠졌어요.'),
  fence:guide('모퉁이에서 출발해 한 바퀴 돌아요. 처음으로 돌아올 때까지 지나간 변을 차례로 짚어요.',
    '직사각형 사진에 테두리를 붙이려면?', '위쪽과 아래쪽은 가로 길이, 양옆은 세로 길이예요. 가로와 세로가 각각 두 번 들어가요.'),
  length:guide('두 길이를 같은 단위로 읽어요. 앞 구간의 끝에 다음 구간의 시작을 붙여요.',
    '한 걸음 길이의 막대를 끊김 없이 이어요. ━━ + ━', '앞 막대와 뒷 막대가 포개지지 않게 놓으면 전체 길이는 각각의 길이를 더한 값이에요.'),
  shorter:guide('처음 길이에 잘라 낸 부분을 표시해요. 어디부터 어디까지가 남은 부분일까요?',
    '끈 양쪽 끝에 ●와 ▲를 찍고 중간 ★에서 잘랐어요. ●━━★━▲', '★부터 ▲까지를 쓰면 ●부터 ★까지가 남아요. 두 조각을 이으면 처음 길이가 돼요.'),
  units:guide('큰 단위 하나에 작은 단위가 얼마나 들어가는지 떠올려요. 같은 크기의 묶음으로 바꿔요.',
    '같은 줄을 긴 막대와 짧은 막대로 각각 재면?', '짧은 막대는 더 많이 필요해요. 더 작은 단위로 바꾸면 길이는 같은데 숫자는 커져요.'),
  fraction:guide('전체를 똑같은 크기로 나눈 뒤, 그중 몇 몫을 골라야 하는지 살펴봐요.',
    '같은 크기로 나눈 초콜릿이에요. ■ ■ □ □ □', '색칠한 부분은 모두 다섯 칸 중 두 칸이에요. 같은 칸을 기준으로 전체와 부분을 비교해요.'),
  percent:guide('전체를 같은 크기의 몇 몫으로 나누면 한 몫이 주어진 비율이 되는지 생각해요.',
    '사과즙 한 통을 똑같은 컵 다섯 개에 가득 나눴어요.', '한 컵은 전체의 오 분의 일이에요. 전체를 다섯 몫으로 나누면 한 컵의 양을 알 수 있어요.'),
  balance:guide('상자 밖에 따로 놓인 것부터 빼요. 남은 것을 같은 크기의 묶음으로 나눠 봐요.',
    '저울이 수평이에요. [■] [■] ● = ●●●●●', '양쪽에서 ●를 하나씩 빼면 [■] [■] = ●●●●예요. 한 상자에는 ●●가 들어가요.'),
  tens:guide('열 개씩 묶은 묶음과 낱개를 구분해요. 묶음 하나를 낱개로 풀면 몇 개일까요?',
    '십 묶음 ▣ ▣에 낱개 ● ● ●가 있어요.', '▣ 하나가 열 개이니 묶음은 스무 개, 낱개까지 모두 스물세 개예요.'),
  compare:guide('시작점을 나란히 맞춰요. 같은 크기로 하나씩 짝지으면 어디가 더 남나요?',
    '한 줄은 ■■■■, 다른 줄은 ■■예요.', '같은 크기의 네모 두 쌍을 지우면 첫 줄에만 네모가 남아요.'),
  clock:guide('긴바늘로 몇 분인지 먼저 살펴봐요. 그다음 짧은바늘로 시를 확인해요.',
    '🕚 시계에서 긴바늘은 맨 위, 짧은바늘은 왼쪽 위를 가리켜요.', '긴바늘이 맨 위에 있으면 정각이에요. 이 시계는 열한 시를 가리켜요.'),
  elapsed:guide('시작과 끝을 길 위의 두 점처럼 표시해요. 그 사이에 지나간 시간만 세어 봐요.',
    '점심 직후 → 한 시간 뒤 → 다시 한 시간 뒤', '출발한 순간은 세지 않아요. 화살표를 지날 때마다 한 시간씩 흘렀어요.'),
  order:guide('“먼저”, “다음”, “마지막” 같은 말을 찾아요. 다른 일을 하려면 미리 끝내야 할 일이 있나요?',
    '장화를 신고 밖에 나갔어요. 그 전에 양말을 신었어요.', '양말 → 장화 → 외출 순서예요. “그 전에”를 만나면 앞쪽에 놓아요.'),
  memory:guide('그림을 둘씩 묶어 짧은 말로 연결해요. 보기를 가리고 묶음의 순서를 떠올려요.',
    '낙엽 → 우산 → 장화가 보여요.', '“낙엽 길에서 우산을 펴고 장화를 신었어.”처럼 이야기로 이으면 순서가 떠올라요.'),
  shape:guide('처음 짚은 곳을 표시해요. 둘레를 따라가며 모서리나 만나는 점을 한 번씩만 세어요.',
    '도형의 뾰족한 끝을 세려고 해요. ◇', '위에서 시작해 오른쪽, 아래, 왼쪽으로 돌아요. 다시 위에 왔을 때는 멈춰요.'),
  step:guide('수직선을 떠올리고 작은 수에서 오른쪽으로 한 칸씩 이동해요. 질문한 자리에서 멈춰요.',
    '같은 간격의 줄에 가, 나, 다, 라가 있어요.', '나의 바로 다음은 다예요. 나와 라 사이에도 다가 있어요. 숫자도 순서대로 놓아 봐요.'),
  money:guide('물건값과 낸 돈을 따로 찾아요. 무엇을 합치거나 덜어야 하는지 가게 주인의 입장에서 생각해요.',
    '별 동전 ●●●●를 내고 ●●짜리 컵을 샀어요.', '물건값 ●●를 가게에 두면 손으로 돌아오는 거스름돈은 ●●예요.'),
  coins:guide('한 개의 동전이 얼마인지 알아봐요. 동전 수와 동전의 값은 달라요.',
    '초록 동전 하나의 값은 별 두 개예요.', '초록 동전 두 개를 모으면 별 ★★ + ★★만큼의 값을 낼 수 있어요.'),
  scale:guide('그림에서 무엇을 재는지 찾아요. 자의 눈금과 저울의 눈금은 무엇이 다를까요?',
    '같은 빵도 자로 재거나 저울에 올릴 수 있어요.', '자를 대면 얼마나 긴지, 저울에 올리면 얼마나 무거운지 알 수 있어요.'),
  preserve:guide('자리를 옮긴 물건을 따라가요. 새로 들어오거나 밖으로 사라진 것이 있는지 살펴요.',
    '왼손의 구슬을 오른손으로 옮겨요. [●●] [●]  →  [●] [●●]', '양손을 합쳐 보면 구슬은 그대로예요. 자리를 바꾼 구슬을 두 번 세지 않아요.')
};

function mathSteps(q,id) {
  const index=Number((q.id||q.questionId||'').split('-').at(-1));
  const task = q.interaction?.type || q.interactionType;
  const skill = q.skill || '';
  if (q.problemImage) {
    return task==='choice'
      ? guide('원본의 마지막 문장부터 읽어요. 맞는 것을 고르는지, 틀린 것을 고르는지 손가락으로 짚어 봐요.',
        '예시로 “설명과 다른 것을 고르세요”라는 문장을 살펴봐요.',
        '“다른 것”에 밑줄을 그어요. 설명에 맞는 보기를 지우고, 남은 보기의 번호를 확인해요.')
      : guide('마지막 문장에서 빈칸에 들어갈 것이 무엇인지 찾아요. 연습장에 구할 것과 주어진 조건을 나눠 적어요.',
        '예시로 “남은 물건은 모두 몇 개인가요?”를 살펴봐요.',
        '“남은 물건”이 구할 것이고 “개”는 단위예요. 계산 뒤에는 그 질문에 답이 되는지 되짚어요.');
  }
  if (task==='memory') return methods.memory;
  if (id==='fairy-baskets') {
    if (/옮긴|옮겨|옮기/.test(q.story+q.prompt)) return methods.preserve;
    return /두 무리|식을|합계/.test(q.prompt) ? methods.add : methods.missing;
  }
  if (id==='school-shop') {
    if ([1,7].includes(index)) return methods.add;
    if (index===5) return methods.groups;
    if (index===3) return methods.missing;
    if (index===11) return guide('같은 가격을 계속 더하다가 가진 돈보다 커지기 직전에 멈춰요.',
      '주머니에 ●●●●●가 있어요. 간식 하나는 ●● 값이에요.', '●●를 두 묶음 만들면 ● 하나가 남아요. 간식 한 개를 더 사기에는 부족해요.');
    return [2,8,10].includes(index)?methods.coins:methods.money;
  }
  if (id==='time-day') return [2,3].includes(index)?methods.clock:[1,4,6,8,11].includes(index)?methods.order:methods.elapsed;
  if (id==='block-patterns') {
    if (index===3) return methods.compare;
    if (index===4) return guide('색을 가리고 바깥 선만 살펴봐요. 모서리가 있는지 손가락으로 따라가요.',
      '🔺와 🔴는 색이 비슷해요. 테두리도 같을까요?', '한쪽은 꺾이는 곳이 있고 다른 한쪽은 둥글게 이어져요. 색과 모양을 따로 살펴요.');
    return index===7||index===10 ? methods.pattern : methods.repeat;
  }
  if (id==='measure-lab') {
    if (index===4||index===6) return methods.scale;
    if (index===2) return methods.length;
    if ([7,10,12].includes(index)) return guide('숫자 바로 뒤에 적힌 단위를 확인해요. 서로 다르면 같은 단위로 먼저 바꿔 봐요.',
      '상자 하나가 사과 한 묶음과 같아요. 상자와 낱개를 함께 센다면?',
      '상자를 풀어 낱개 사과로 바꿔요. 이제 양쪽에 같은 단위가 있으니 더하거나 비교할 수 있어요.');
    return methods.units;
  }
  if (id==='sharing-kitchen') {
    if ([2,6,8,12].includes(index)) return methods.fraction;
    if ([9,10,11].includes(index)) return methods.percent;
    return methods.divide;
  }
  if (id==='snack-count') {
    return methods[['','count','count','count','compare','remove','remove','add','remove','missing','divide','difference','preserve'][index]];
  }
  if (id==='bebsu-g1-generated') {
    const match={
      '상자 안을 세어요':'count','다음 수':'step','수를 모아요':'add','덜어 내기':'remove','더 큰 수':'compare','빈자리 채우기':'missing',
      '묶음과 낱개':'tens','두 수 사이':'step','수 사이 거리':'difference','수의 발자국':'pattern','시계 읽기':'clock','더 긴 끈':'compare',
      '도형을 한 바퀴':'shape','같은 수의 봉지':'groups','끈을 이어요':'length'
    };
    if(q.title==='두 번 바뀐 수') return guide('받은 일과 나눠 준 일을 따로 그려요. 먼저 일어난 일부터 계산해요.',
      '꽃 ●●에 꽃 한 송이가 더 피고, 한 송이가 졌어요.','●● → ●●● → ●●. 더해진 뒤에는 덜어 내는 일도 있었어요.');
    return methods[match[q.title]];
  }
  const category = {
    '수의 합':'add','뺄셈':'remove','덧셈의 역연산':'missing','차이 구하기':'difference','규칙성':'pattern','곱셈':'groups',
    '나눗셈':'divide','직사각형 둘레':'fence','길이 단위 환산':'units','길이의 덧셈':'length','백분율':'percent','일차방정식':'balance'
  };
  if (category[skill]) return methods[category[skill]];
  if (q.visual?.kind==='counters') return q.visual.operator==='-' ? methods.remove : methods.add;
  if (id==='growth-math-1') return index<=3?methods.count:index<=5?methods.compare:methods.repeat;
  if (id==='growth-math-2') return index<=4?methods.missing:index<=6?methods.compare:methods.divide;
  if (id==='growth-math-3') return index<=5?methods.clock:index===6?methods.units:index===7?methods.shorter:methods.difference;
  if (id==='growth-math-4') return methods[['','tens','tens','groups','units','units','fraction','percent','fraction'][index]];
  return null;
}

const readingExamples = [
  ['木','나무','목','목재','木材','나무로 만든 재료'],
  ['山','뫼','산','등산','登山','산을 오르는 일'],
  ['門','문','문','정문','正門','드나드는 큰 문'],
  ['水','물','수','수영','水泳','물에서 헤엄치는 일'],
  ['花','꽃','화','화분','花盆','꽃이나 나무를 키우는 그릇'],
  ['天','하늘','천','천문대','天文臺','하늘의 별을 살피는 곳'],
  ['手','손','수','악수','握手','서로 손을 맞잡는 인사']
];

function hanjaSteps(q) {
  const glyph=q.visual?.text||q.hanjaCharacter;
  const options=q.choices||[];
  const sound=q.hanjaTask==='sound';
  const avoid=new Set(options.flatMap(label=>[label,...label.split(' ')]));
  const alternatives=readingExamples.filter(([character,meaning,voice,word,compound])=>!compound.includes(glyph) && !avoid.has(meaning) && !avoid.has(voice));
  const [character,meaning,voice,word,compound,definition]=alternatives[glyph.codePointAt(0)%alternatives.length]||readingExamples.find(([ch])=>ch!==glyph);
  return guide(sound?'이 글자가 들어간 낱말을 떠올려요. 그 낱말에서 글자 하나의 소리만 떼어 봐요.'
    :'모양을 따라 그린 뒤 무슨 뜻인지 먼저 떠올려요. 보기의 마지막 소리와도 맞는지 확인해요.',
    word+'('+compound+')에서 글자 '+character+'의 자리를 찾아요. 낱말의 뜻은 ‘'+definition+'’입니다.',
    sound?'낱말에서 '+character+'의 소리만 떼면 ‘'+voice+'’입니다. 문제의 글자도 낱말 속에서 읽어 봐요.'
      :character+'의 뜻은 ‘'+meaning+'’, 소리는 ‘'+voice+'’입니다. 둘을 합친 훈음은 ‘'+meaning+' '+voice+'’입니다.');
}

export function thinkingSteps(q, game) {
  const id=game?.id || q.gameId;
  if (q.hanjaTask) return hanjaSteps(q);
  const guided=mathSteps(q,id) || languageSteps(q,id);
  if (!guided) return null;
  // These short cues describe the specific stem. They are never hidden keys,
  // transcripts, or personalized text and can be reused when supplied.
  if (q.hint && ['growth-korean-1','growth-korean-3','listening-missions','sentence-picnic','word-builder'].includes(id)) {
    return {...guided,idea:q.hint};
  }
  return guided;
}

function item(tag, text, className='') {
  const el=document.createElement(tag);
  el.textContent=text;
  if (className) el.className=className;
  return el;
}

const styles = `
  dialog.mv-hints {
    --ink:#173c3b;
    display:none;position:fixed;inset:0;margin:auto;box-sizing:border-box;
    color:var(--ink);background:#fffdf6;border:1px solid #a7beb4;
    border-radius:22px;box-shadow:0 15px 50px #122e3940;width:min(440px,calc(100vw - 24px));
    max-width:none;max-height:calc(100dvh - 16px);height:fit-content;padding:18px;
    text-align:left;font:500 17px/1.46 system-ui,"Apple SD Gothic Neo",sans-serif;
    word-break:keep-all;overflow-wrap:anywhere;
  }
  dialog.mv-hints[open]{display:grid;gap:18px}
  dialog.mv-hints::backdrop{background:rgba(12,35,48,.54)}
  dialog.mv-hints p,dialog.mv-hints h2{padding:0;margin:0;line-height:1.5;color:var(--ink)}
  dialog.mv-hints p{font:inherit}
  dialog.mv-hints h2{font-size:20px;font-weight:750;letter-spacing:-.04em}
  dialog.mv-hints h2:focus{outline:0}
  dialog.mv-hints .mv-steps{display:flex;align-items:center;gap:10px}
  dialog.mv-hints .mv-step-count{border-radius:18px;color:#286151;font-weight:750;background:#e0f1e9;white-space:nowrap;padding:5px 10px;font-size:14px}
  dialog.mv-hints .mv-demo{padding:13px 14px;border-radius:13px;background:#e9f3ee;color:#1e4940;font-weight:650;white-space:pre-wrap}
  dialog.mv-hints .mv-hint-choices{display:flex;gap:8px}
  dialog.mv-hints .mv-hint-choices button{min-width:0;flex:1;min-height:46px;padding:7px 5px;font:inherit;font-weight:700;font-size:16px;border-radius:13px;border:1px solid #9ebcb0;color:var(--ink);background:#fff;cursor:pointer;touch-action:manipulation}
  dialog.mv-hints .mv-hint-choices button:last-child{background:#175b4c;color:white;border-color:#175b4c}
  dialog.mv-hints button:focus-visible{outline:3px solid #bd692b;outline-offset:2px}
  @media(max-height:430px) and (min-width:480px) {
    dialog.mv-hints{width:min(600px,calc(100vw - 24px));font-size:16px;padding:12px 16px}
    dialog.mv-hints[open]{gap:8px}
    dialog.mv-hints .mv-demo{padding:7px 12px}
  }
`;

export function showStepHints(trigger, q, game) {
  if (!trigger?.isConnected || document.querySelector('dialog.mv-hints[open]')) return;
  const guide=thinkingSteps(q,game);
  if(!guide) throw Error('No scaffold available for this question');
  if (!document.getElementById('mv-step-hint-style')) {
    const style=item('style',styles);
    style.id='mv-step-hint-style';
    document.head.append(style);
  }
  const dialog=item('dialog','','mv-hints');
  dialog.setAttribute('aria-labelledby','mv-hints-title');
  dialog.setAttribute('aria-describedby','thinking-hint');
  const top=item('div','','mv-steps');
  const counter=item('span','','mv-step-count');
  const heading=item('h2','');
  heading.tabIndex=-1;
  heading.id='mv-hints-title';
  top.append(counter,heading);
  const body=item('p','');
  body.id='thinking-hint';
  const controls=item('div','','mv-hint-choices');
  const prev=item('button',''), next=item('button','');
  prev.type=next.type='button';
  controls.append(prev,next);
  let example=false;
  function display(showExample) {
    example=showExample;
    counter.textContent=example?'2 / 2':'1 / 2';
    heading.textContent=example?'다른 예로 생각해요':'어디부터 볼까요?';
    body.textContent=example?guide.reason:guide.idea;
    prev.textContent=example?'이전 힌트':'돌아가기';
    next.textContent=example?'문제 풀기':'예시 보기';
    const content=example?[item('p',guide.example,'mv-demo'),body]:[body];
    dialog.replaceChildren(top,...content,controls);
    if(dialog.open)heading.focus({preventScroll:true});
  }
  prev.addEventListener('click',()=>example?display(false):dialog.close());
  next.addEventListener('click',()=>example?dialog.close():display(true));
  // Keep arrow, digit and Escape keys out of the quiz or Unity handlers.
  dialog.addEventListener('keydown',event=>event.stopPropagation());
  dialog.addEventListener('close',()=>{
    dialog.remove();
    if(trigger.isConnected)trigger.focus({preventScroll:true});
  },{once:true});
  display(false);
  (trigger.closest('.game-area,#village-dialog-wrap')||document.body).append(dialog);
  dialog.showModal();
  heading.focus({preventScroll:true});
}
