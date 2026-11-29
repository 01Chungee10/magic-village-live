// Teaching copy is applied after the original item has been loaded. Scoring still
// uses the original response, ID, choice order, interaction and calibration.
import {prepareLanguageQuestion} from './language-practice.js';
import {prepareHanjaPractice} from './hanja-practice.js';

function values(text) {
  return (text.match(/\d+/g) || []).map(Number);
}

function itemText(title, story, prompt, hint, explanation, check) {
  return {title, story, prompt, hint, explanation:[explanation, check]};
}

// The original challenge contains twelve arithmetic schemas. Keep the operation
// and unknown in each item, but put both the model and a way to check it in reach.
const challengeLessons = {
  '수의 합': ([a,b], n, alternate) => itemText('화단의 두 무리',
    alternate ? `화병을 채우려고 노란 꽃 ${a}송이와 분홍 꽃 ${b}송이를 한데 모았어요.` : `왼쪽 화단에 꽃 ${a}송이, 오른쪽 화단에 꽃 ${b}송이가 피었어요.`,
    '꽃을 한 송이씩 세면 모두 몇 송이일까요?', '두 무리를 합치는 상황이에요. 한쪽 수에서 시작해 다른 쪽만큼 더 세어 보아요.',
    `두 무리를 모두 세는 식은 ${a} + ${b} = ${n}이에요.`, `전체 ${n}송이에서 ${b}송이를 빼면 처음 센 ${a}송이가 남아요.`),
  '뺄셈': ([a,b], n, alternate) => itemText('남은 표 찾기',
    alternate ? `극장에 빈자리 ${a}개가 있었어요. 손님이 와서 그중 ${b}자리에 앉았어요.` : `축제 표 ${a}장을 준비했어요. 친구들에게 ${b}장을 나눠 주었어요.`,
    alternate ? '지금 빈자리는 몇 개일까요?' : '아직 나눠 주지 않은 표는 몇 장일까요?',
    '처음 수에서 한 부분이 빠졌어요. 남은 부분과 빠진 부분을 다시 모으면 처음 수가 돼요.',
    `처음 ${a}에서 ${b}만큼 덜면 ${a} − ${b} = ${n}이에요.`, `남은 ${n}에 빠진 ${b}를 더하면 처음 수 ${a}가 되는지 확인해요.`),
  '덧셈의 역연산': ([a,b], n, alternate) => itemText('처음 수를 되찾아요',
    alternate ? `책장에 새 책 ${b}권을 꽂았더니 모두 ${a}권이 되었어요.` : `구슬을 ${b}개 더 담은 뒤 세어 보니 모두 ${a}개였어요.`,
    alternate ? '책을 꽂기 전에는 몇 권이 있었을까요?' : '더 담기 전에는 구슬이 몇 개였을까요?',
    '마지막에 보탠 것만 잠깐 꺼낸다고 생각해요. 그러면 처음에 있던 것이 남아요.',
    `□ + ${b} = ${a}에서 보탠 ${b}를 빼면 ${a} − ${b} = ${n}이에요.`, `처음 수 ${n}에 ${b}를 다시 보태면 ${a}가 돼요.`),
  '차이 구하기': ([a,b], n, alternate) => itemText('짝짓고 남는 수',
    alternate ? `왼쪽 줄에 어린이 ${a}명, 오른쪽 줄에 ${b}명이 섰어요. 양쪽에서 한 명씩 짝을 지어요.` : `작은 바구니의 도토리 ${a}개를 큰 바구니의 도토리 ${b}개와 하나씩 짝지어요.`,
    alternate ? '오른쪽 줄에는 짝을 못 찾은 어린이가 몇 명일까요?' : '큰 바구니에는 짝이 없는 도토리가 몇 개일까요?',
    '양쪽에서 하나씩 짝을 지으면 작은 쪽은 모두 짝을 찾아요. 큰 쪽에 남은 수를 생각해요.',
    `큰 수 ${b}에서 짝을 지은 ${a}를 빼면 ${b} − ${a} = ${n}이에요.`, `작은 쪽 ${a}에 ${n}을 보태면 큰 쪽 ${b}와 같아져요.`),
  '규칙성': ([a,b,c], n, alternate) => itemText('다음 발판',
    alternate ? `자동차가 일정한 간격으로 멈춘 자리의 번호는 ${a}, ${b}, ${c}예요.` : `돌다리의 발판에 차례로 ${a}, ${b}, ${c}가 적혀 있어요. 번호는 같은 수만큼 커져요.`,
    '같은 간격으로 한 번 더 가면 어떤 수가 나올까요?', '첫째 수에서 둘째 수까지, 둘째 수에서 셋째 수까지 얼마나 움직였는지 비교해요.',
    `${b} − ${a}와 ${c} − ${b}는 모두 ${b-a}예요. 마지막 수에 한 번 더 보태면 ${c} + ${b-a} = ${n}이에요.`,
    `${n}에서 ${b-a}만큼 뒤로 가면 바로 앞 수 ${c}가 나와요.`),
  '곱셈': ([a,b], n, alternate) => itemText('같은 수씩 여러 묶음',
    alternate ? `작은 화분 ${b}개에 씨앗을 ${a}개씩 심어요.` : `열매 상자 ${b}개에 열매가 각각 ${a}개씩 들어 있어요.`,
    alternate ? '필요한 씨앗은 모두 몇 개일까요?' : '상자 속 열매는 모두 몇 개일까요?',
    '한 묶음에 든 수와 묶음의 개수를 찾아요. 한 묶음씩 늘릴 때 전체 수가 얼마나 늘까요?',
    `한 묶음에 ${a}개씩, ${b}묶음이므로 ${a} × ${b} = ${n}이에요.`, `전체 ${n}개를 ${b}곳에 똑같이 나누면 한 곳에 ${a}개가 돌아가요.`),
  '나눗셈': ([a,b], n, alternate) => itemText('한 곳에 몇 개씩?',
    alternate ? `구슬 ${a}개를 주머니 ${b}개에 남김없이 똑같이 나누어요.` : `사탕 ${a}개를 친구 ${b}명에게 남김없이 똑같이 나누어요.`,
    alternate ? '주머니 하나에 몇 개씩 들어갈까요?' : '한 친구에게 사탕이 몇 개씩 돌아갈까요?',
    '한 번에 하나씩 모든 곳에 돌려요. 모든 곳이 같은 수를 받았을 때 한 곳의 수를 생각해요.',
    `전체 ${a}개를 ${b}곳에 똑같이 나누면 ${a} ÷ ${b} = ${n}개예요.`, `각각 ${n}개씩 ${b}곳에 놓으면 ${n} × ${b} = ${a}개가 돼요.`),
  '직사각형 둘레': ([a,b], n, alternate) => itemText('한 바퀴의 길이',
    alternate ? `가로 ${a}m, 세로 ${b}m인 직사각형 무대의 네 가장자리에 줄을 두르려고 해요.` : `직사각형 화단이 있어요. 가로는 ${a}m, 세로는 ${b}m예요. 가장자리 한 바퀴에 울타리를 세워요.`,
    '네 변을 모두 이은 길이는 몇 m일까요?', '손가락으로 네 변을 돌아보아요. 가로와 같은 길이의 변, 세로와 같은 길이의 변이 각각 몇 개인가요?',
    `가로, 세로, 가로, 세로를 차례로 더해요. ${a} + ${b} + ${a} + ${b} = ${n}m예요.`, `한 쌍의 길이 ${a+b}m를 두 번 더해도 ${n}m가 돼요.`),
  '길이 단위 환산': ([a], n, alternate) => itemText('같은 길이, 다른 눈금',
    alternate ? `줄자의 한쪽에 ${a}m라고 적혀 있어요. 다른 쪽에는 cm 눈금이 있어요.` : `리본 길이는 ${a}m예요. 포장지에는 cm로 적기로 했어요.`,
    '같은 길이를 cm로 쓰면 얼마일까요?', '1m짜리 줄 하나에는 1cm가 100개 들어가요. 1m짜리 줄이 몇 개 이어졌는지 생각해요.',
    `100cm짜리 ${a}묶음이므로 ${a} × 100 = ${n}cm예요.`, `${n}cm를 100cm씩 다시 묶으면 ${a}묶음, 곧 ${a}m예요.`),
  '길이의 덧셈': ([a,b], n, alternate) => itemText('끝과 끝을 이어서',
    alternate ? `길이 ${a}cm인 끈과 ${b}cm인 끈을 겹치지 않게 끝끼리 이었어요.` : `개미가 일직선으로 ${a}cm 걸었어요. 같은 방향으로 ${b}cm 더 걸었어요.`,
    alternate ? '이은 끈은 모두 몇 cm일까요?' : '처음 자리에서 지금까지 모두 몇 cm 걸었을까요?',
    '두 길이를 같은 단위로 읽어요. 앞 길이의 끝에 다음 길이의 시작을 붙여 보아요.',
    `두 구간을 이으면 ${a}cm + ${b}cm = ${n}cm예요.`, `전체에서 뒤 구간 ${b}cm를 가리면 첫 구간 ${a}cm가 남아요.`),
  '백분율': ([a,p], n, alternate) => itemText('전체 중 한 부분',
    alternate ? `요리 재료 전체 ${a}g 중 ${p}%가 쌀가루예요.` : `씨앗 봉지의 무게는 모두 ${a}g이에요. 그중 ${p}%를 오늘 심기로 했어요.`,
    alternate ? '쌀가루는 몇 g일까요?' : '오늘 심을 씨앗은 몇 g일까요?',
    `${p}%는 전체를 같은 크기의 ${100/p}몫으로 나눈 것 중 한 몫이에요. 전체 무게를 그 수로 나누어 보아요.`,
    `전체 ${a}g의 ${p}%는 ${a} ÷ ${100/p} = ${n}g이에요.`, `같은 무게 ${n}g을 ${100/p}몫 모으면 전체 ${a}g이 돼요.`),
  '일차방정식': ([a,b,c], n, alternate) => itemText('상자 속 같은 수',
    alternate ? `같은 수의 구슬이 든 상자 ${a}개와 낱개 구슬 ${b}개가 있어요. 합하면 ${c}개예요.` : `어떤 수에 ${a}를 곱하고 ${b}를 더했더니 ${c}가 되었어요.`,
    alternate ? '상자 하나에는 구슬이 몇 개 들어 있을까요?' : '처음 수는 얼마일까요?',
    '더한 것을 먼저 되돌리고, 그다음 같은 크기의 묶음으로 나누어요.',
    `${a} × □ + ${b} = ${c}에서 양쪽에 ${b}를 빼면 ${a} × □ = ${c-b}예요. 양쪽을 ${a}로 나누면 □ = ${n}이에요.`,
    `찾은 수를 넣어 ${a} × ${n} + ${b} = ${c}인지 확인해요.`)
};

function challenge(q, position) {
  const build=challengeLessons[q.skill];
  if (!build) return q;
  const numbers=values(q.story);
  if (q.skill==='백분율') numbers.push(values(q.prompt)[0]);
  const answer=q.interaction?.target ?? Number(q.choices[q.answer]);
  const copy=build(numbers,answer,position%2===1);
  if (q.skill==='뺄셈' && position%2===1) copy.title='남은 자리 찾기';
  return {...q,...copy};
}

function foundation(q) {
  const {left:a, right:b, operator}=q.visual;
  const n=q.interaction.target;
  const add=operator==='+';
  return {...q,...itemText(add?'사과를 함께 담아요':'사과를 나누어 줘요',
    add ? (a===0 ? `빈 그릇에 사과 ${b}개를 담았어요.` : `사과 ${a}개를 담은 그릇에 ${b}개를 더 담았어요.`) : `그릇에 있던 사과 ${a}개 중 ${b}개를 친구에게 주었어요.`,
    '지금 그릇에는 몇 개가 있을까요?',
    add ? '처음 있던 사과에서 이어서 세어 보아요. 빈 그릇에서 시작했다면 새로 담은 것만 세어요.' : '친구에게 준 사과만큼 손으로 가려 보고 남은 쪽을 세어 보아요.',
    add ? `처음 ${a}개에 ${b}개를 보태면 ${a} + ${b} = ${n}개예요.` : `처음 ${a}개에서 ${b}개를 덜어 내면 ${a} − ${b} = ${n}개예요.`,
    add ? `더 담은 ${b}개를 꺼내면 처음의 ${a}개가 남아요.` : `남은 ${n}개에 친구에게 준 ${b}개를 보태면 ${a}개가 돼요.`)};
}

// Hints follow the actual stem, since one imported skill label may contain
// several different tasks (e.g. both number sequences and two-step stories).
function firstGradeGuide(q) {
  const s=q.story;
  if(/\+ □ =/.test(s))
    return ['빈자리 채우기','이미 있는 수에서 마지막 수까지 한 칸씩 가요. 몇 칸을 움직였나요?','빈칸에 찾은 수를 넣어 양쪽 수가 같아지는지 살펴보아요.'];
  if(s.includes('씩 들어')) return ['같은 수의 봉지','한 봉지에 든 수만큼씩 뛰어 세어 보아요. 봉지 수만큼 뛰면 멈춰요.','전체에서 한 봉지씩 덜어 보며 처음의 봉지 수와 맞는지 확인해요.'];
  if(s.includes('나누어 주었')||s.includes('장을 냈')) return ['두 번 바뀐 수','처음 것에서 새로 받은 것을 보태요. 그 수에서 나눠 준 것을 덜어요.','마지막 수에서 마지막 행동부터 거꾸로 해 보면 처음 수를 찾을 수 있어요.'];
  if(s.includes('씩 뛰어')||s.includes('순서로 수가')) return ['수의 발자국','이웃한 두 수 사이에 몇 칸이 있는지 두 번 살펴보아요. 같은 방향으로 한 번 더 가요.','찾은 수에서 한 번 거꾸로 움직여 바로 앞 수가 나오는지 확인해요.'];
  if(s.includes('10이')||s.includes('십 모형')||s.includes('십의 자리')) return ['묶음과 낱개','십 모형 하나를 낱개 열 개로 바꿔 보아요. 묶음의 수를 먼저 읽고, 남은 낱개를 보태요.','찾은 수를 열 개짜리 묶음과 낱개로 다시 나누어 보아요.'];
  if(s.includes('긴바늘')) return ['시계 읽기','긴바늘이 꼭대기를 가리키면 정각이에요. 짧은바늘이 가리키는 수를 읽어요.','찾은 시각에 긴바늘과 짧은바늘이 각각 어디에 있는지 손가락으로 가리켜요.'];
  if(s.includes('보다 작')) return ['두 수 사이','작은 수에서 한 칸씩 앞으로 가요. 큰 수에 닿기 전에 지나는 수를 찾아요.','찾은 수가 두 끝 수 사이에 있는지 확인해요.'];
  if(s.includes('다음에 오는')) return ['다음 수','수직선에서 시작 수를 짚어요. 오른쪽으로 한 칸 움직여요.','찾은 수에서 하나 거꾸로 세면 시작 수가 돼요.'];
  if(s.includes('두 수')&&s.includes('차')) return ['수 사이 거리','작은 수와 큰 수를 수직선에서 짚어요. 작은 수에서 큰 수까지의 칸을 세어요.','작은 수에 그 차를 더하면 큰 수가 돼요.'];
  if(s.includes('두 수')) return ['더 큰 수','십의 자리를 먼저 비교해요. 같으면 일의 자리를 비교해요.','수직선에 두 수를 놓으면 오른쪽에 있는 수가 더 커요.'];
  if(s.includes('이어 붙')) return ['끈을 이어요','한 끈의 끝에 다른 끈을 바로 붙여 보아요. 두 길이를 같은 단위로 더해요.','전체 길이에서 한 끈의 길이를 빼면 다른 끈의 길이가 남아요.'];
  if(q.skill==='measurement') return ['더 긴 끈','눈금자로 잰 길이의 단위가 같은지 보아요. 두 끈의 시작점을 맞추면 어느 쪽이 더 멀리 갈까요?','더 긴 끈에서 두 끈의 길이 차이만큼 되돌아가면 짧은 끈의 끝이에요.'];
  if(q.skill==='geometry') return ['도형을 한 바퀴',s.includes('꼭짓점')?'두 변이 만나는 모서리에 점을 찍는다고 생각해요. 한 모서리에서 시작해 한 바퀴 돌아요.':'한 변의 가운데에 손가락을 대고 둘레를 따라가요. 새로운 변을 만날 때마다 하나씩 세어요.','처음 짚은 곳으로 돌아오면 세기를 멈춰요. 처음 곳을 한 번 더 세지 않도록 해요.'];
  if(q.skill==='subtraction') return ['덜어 내기','처음 수와 빠져나간 수를 구별해요. 남은 수를 구하려면 어느 방향으로 세어야 할까요?','남은 수와 덜어 낸 수를 다시 더해 처음 수를 찾아요.'];
  return ['수를 모아요','첫 수에서 이어서 세어 보아요. 보탤 수가 둘이면 하나씩 차례로 보태요.','더하는 순서를 바꾸어도 모두 모은 수가 같은지 확인해요.'];
}

function firstGrade(q) {
  if (q.skill==='counting') {
    const count=q.interaction.target;
    const [noun,emoji]=q.story.includes('연필')?['연필','✏️']:q.story.includes('사과')?['사과','🍎']:['구슬','🔵'];
    const story='상자를 열어 보았어요. 안에 든 물건을 하나씩 짚어 보아요.';
    const prompt='상자에 모두 몇 개가 있을까요?';
    return {...q,title:'상자 안을 세어요',story,prompt,
      visual:{kind:'groups',groups:[{label:noun,emoji,count}]},
      readText:`상자에서 물건 이름이 하나씩 들려요. ${Array(count).fill(noun).join(', ')}. ${prompt}`,
      hint:'센 물건에서 다음 물건으로 손가락을 옮겨요. 마지막에 부른 수가 전체 수예요.',
      explanation:[`물건 하나에 수 하나씩 짝지어 세면 마지막 수는 ${count}예요. 상자에는 ${count}개가 있어요.`,
        '반대쪽부터 다시 세어도 같은 수가 되는지 확인해요.']};
  }
  const [title,hint,check]=firstGradeGuide(q);
  const sentences=q.story.match(/[^.?!]+[.?!]?/g)?.map(s=>s.trim()).filter(Boolean)||[];
  const prompt=sentences.pop()||q.story;
  let visual=q.visual;
  if (q.skill==='time') visual={kind:'emoji',emoji:String.fromCodePoint(0x1F550+(q.interaction.target+11)%12)};
  if (q.skill==='geometry') visual={kind:'word',text:q.story.includes('삼각형')?'△':q.story.includes('사각형')?'□':'⬠'};
  if (q.skill==='measurement'&&q.story.includes('빨간 끈')) {
    const [red,blue]=values(q.story);
    visual={kind:'bars',bars:[{label:'빨간 끈',value:red},{label:'파란 끈',value:blue}]};
  }
  return {...q,title,story:sentences.join(' '),prompt,hint,explanation:[...q.explanation,check],...(visual?{visual}:{})};
}

const earlyMathHints=[
  ['사과를 세어요','한 사과에 수 하나씩 말해요. 이미 센 사과는 지나가요.'],
  ['꽃밭 손님','한쪽 끝에서 시작해 한 송이에 수 하나씩 말해요.'],
  ['나뭇가지의 손님','새가 있는 자리마다 손가락으로 한 번씩 짚어 보아요.'],
  ['두 접시의 딸기','왼쪽 하나와 오른쪽 하나를 짝지어요. 어느 쪽에 짝 없는 딸기가 남나요?'],
  ['두 접시의 귤','양쪽에서 하나씩 짝을 지어 보아요. 두 쪽 모두 남는 귤이 없다면 어떻게 말할까요?'],
  ['별과 하트 길','처음 두 모양을 한 묶음으로 읽어요. 이 묶음을 반복하면 다음은 무엇인가요?'],
  ['과일 기차','처음 두 과일에서 다시 시작한다고 생각해요. 같은 자리의 과일을 찾아요.'],
  ['토끼가 찾아왔어요','먼저 있던 토끼 수에서 시작해 새로 온 토끼만큼 이어서 세어요.']
];

export function preparePool(game) {
  if (!game?.questions || game.poolRevision===51) return game;
  if (game.subject==='hanja') return {...prepareHanjaPractice(game),poolRevision:51};
  const isChallenge=game.id.startsWith('magic-')&&game.id.endsWith('-challenge');
  const questions=game.questions.map((q,index)=>{
    if (isChallenge) return challenge(q,index);
    if (game.id==='bebsu-g1-generated') return firstGrade(q);
    if (game.id==='bebsu-foundation') return foundation(q);
    if (game.id==='growth-math-1') {
      const pair=earlyMathHints[Number(q.id.split('-').at(-1))-1];
      if (pair) return {...q,title:pair[0],hint:pair[1]};
    }
    if (q.id==='growth-math-4-02') return {...q,title:'스티커판 채우기',hint:'열 개씩 한 묶음으로 생각해요. 처음 묶음에 새 묶음을 더해 보아요.'};
    return prepareLanguageQuestion(q,game.id);
  });
  return {...game,questions,poolRevision:51};
}
