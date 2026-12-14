import { mathWorkshop } from './playful-math.js';
import { languageTransfer } from './transfer-language.js';

// The optional transfer task gets a practice history, separate from scores, IRT and rewards.
const numberInId = q => Number(q.id.match(/-(\d+)(?:-[a-z]+)?$/)?.[1] || 1);
function hash(text) {
  let n = 0;
  for (const character of text) n = (31 * n + character.codePointAt(0)) >>> 0;
  return n;
}

function card(context, prompt, right, explanation, ...alternatives) {
  return {
    context, prompt, answer: 0, explanation,
    choices: [String(right), ...alternatives.map(([choice]) => String(choice))],
    feedback: [explanation, ...alternatives.map(([,reason]) => reason)]
  };
}

// Show what the chosen amount would produce when put back into the story.
function amount(context, prompt, value, unit, explanation, check, wrong = []) {
  if (!Number.isSafeInteger(value) || value < 0) return null;
  const delta = hash(context) % 3;
  const suggestions = [...wrong, value - 1 - delta, value + 1, value + 2, value + 3];
  const misses = [...new Set(suggestions)].filter(n => Number.isSafeInteger(n) && n >= 0 && n !== value).slice(0, 2);
  return card(context, prompt, value + unit, explanation, ...misses.map(n => [n + unit, check(n)]));
}

function combine(a, b, subtract = false) {
  if (subtract) {
    return amount('기차에 ' + a + '명이 탔어요. 다음 역에서 ' + b + '명이 내렸어요.',
      '기차에는 몇 명이 남았을까요?', a-b, '명',
      a + ' − ' + b + ' = ' + (a-b) + '. 내린 사람을 빼요.',
      n => '남은 ' + n + '명에 내린 ' + b + '명을 더하면 ' + (n+b) + '명이에요. 처음 인원과 비교해요.', [a+b, a]);
  }
  return amount('연못에 오리 ' + a + '마리가 있어요. ' + b + '마리가 더 왔어요.',
    '지금 오리는 모두 몇 마리일까요?', a+b, '마리',
    a + ' + ' + b + ' = ' + (a+b) + '. 두 무리를 모아서 세요.',
    n => n < a ? '처음부터 오리가 ' + a + '마리예요. 새로 온 무리도 세어 봐요.'
      : '처음 ' + a + '마리에서 ' + n + '마리가 되려면 ' + (n-a) + '마리가 더 와야 해요.', [Math.abs(a-b), a+b+1]);
}

function missing(total, visible) {
  const value = total - visible;
  return amount('과자 ' + total + '개를 두 봉지에 담았어요. 한쪽에는 ' + visible + '개가 있어요.',
    '다른 봉지에 몇 개가 있을까요?', value, '개',
    visible + ' + ' + value + ' = ' + total + '. 두 봉지를 합쳐서 확인해요.',
    n => '두 봉지를 합치면 ' + visible + ' + ' + n + ' = ' + (visible+n) + '개예요. 처음엔 ' + total + '개였어요.',
    [total, value-1]);
}

function share(n, plates) {
  const total = n * plates;
  return amount('쿠키 ' + total + '개를 접시 ' + plates + '개에 똑같이 나눠요.',
    '한 접시에 몇 개씩 놓을까요?', n, '개',
    total + ' ÷ ' + plates + ' = ' + n + '. ' + n + '개씩 담으면 남김없이 나눌 수 있어요.',
    x => x < n ? x + '개씩 담으면 쿠키가 ' + (total-x*plates) + '개 남아요.'
      : x + '개씩 담으려면 쿠키가 ' + (x*plates-total) + '개 더 필요해요.', [plates,n+1]);
}

function rows(width, count) {
  const total = width * count;
  return amount('화분을 한 줄에 ' + width + '개씩 ' + count + '줄 놓아요.',
    '화분은 모두 몇 개일까요?',total,'개',width + '개씩 ' + count + '줄이니 ' + width + ' × ' + count + ' = ' + total + '예요.',
    x => x === width+count ? '한 줄의 수와 줄 수를 더했어요. 같은 줄이 몇 번 반복되는지 생각해요.'
      : count + '줄을 채우면 ' + (x < total ? (total-x) + '개 모자라요.' : (x-total) + '개 남아요.'), [width+count,total+width]);
}

function sequence(start, step) {
  const b = start + step, c = b + step, d = c + step;
  return amount('돌을 같은 간격으로 놓았어요. ' + [start,b,'□',d].join(' → '),
    '빈자리에 들어갈 수를 찾아요.',c,'',b + (step > 0 ? '에서 ' + step + '만큼 더 가면 ' : '에서 ' + (-step) + '만큼 뒤로 가면 ') + c + '예요.',
    n => b + '에서 ' + n + '까지는 ' + Math.abs(n-b) + '칸이에요. 첫 두 돌 사이의 간격은 ' + Math.abs(step) + '칸이에요.',
    [b,d]);
}

function difference(small,big) {
  return amount('파란 팀은 ' + small + '점, 노란 팀은 ' + big + '점을 얻었어요.',
    '파란 팀이 몇 점을 더 얻으면 동점일까요?', big-small,'점',
    big + ' − ' + small + ' = ' + (big-small) + '. 두 점수의 차이만큼 더 얻으면 돼요.',
    n => '파란 팀이 ' + n + '점을 더 얻으면 ' + (small+n) + '점이에요. 목표는 ' + big + '점이에요.',[big+small,big-small-1]);
}

function lengthSum(a,b) {
  return amount('나무 다리 ' + a + 'cm와 돌다리 ' + b + 'cm를 끝끼리 이었어요.',
    '처음부터 끝까지 몇 cm일까요?',a+b,'cm',a + ' + ' + b + ' = ' + (a+b) + 'cm. 같은 단위끼리 더해요.',
    n => n<a ? '나무 다리만 해도 ' + a + 'cm예요. 돌다리까지 더 붙였어요.' :
      '전체가 ' + n + 'cm라면 돌다리는 ' + (n-a) + 'cm여야 해요. 돌다리 길이와 비교해요.', [Math.abs(a-b),a+b+10]);
}

function convert(n, large = 'm', small = 'cm', unitSize = 100) {
  return amount('표지판의 단위를 바꿔요. ' + n + large + ' = □' + small,
    '같은 양을 나타내는 표시는 무엇일까요?',n*unitSize,small,
    '1' + large + '가 ' + unitSize + small + '이므로 ' + n + ' × ' + unitSize + ' = ' + n*unitSize + '예요.',
    x => '1' + large + '를 ' + (x/n) + small + '로 바꾼 셈이에요. 1' + large + '의 눈금을 다시 확인해요.',
    [n*unitSize/10,n*unitSize*10]);
}

function challenge(q, gameId, supported) {
  const model = mathWorkshop(q, gameId);
  const stepSize = hash(q.id)%4 + 1;
  const scale = /^magic-(?:m|g[456])/.test(gameId) ? 10 : 1;
  if (!model) return null;
  switch (model.model) {
    case 'hop': {
      const {start,step,distance,target,unit} = model;
      if (target != null) {
        if (gameId==='bebsu-g1-generated') return missing(target+1,start);
        return supported ? difference(stepSize*scale,(stepSize+4)*scale) : difference(start+1,target+2);
      }
      if (q.skill==='덧셈의 역연산') return supported ? missing((6 + stepSize)*scale, 3*scale) : missing(start+2,distance+1);
      if (unit) return supported ? lengthSum(stepSize+2,4) : lengthSum(start+3,distance);
      return supported ? combine((stepSize + 4)*scale,2*scale,step<0) : combine(start+1,distance,step<0);
    }
    case 'plant': return supported ? rows(stepSize+1,2) : rows(model.perPlot,model.plots+1);
    case 'divide': return supported ? share(stepSize+1,2) : share(model.stock/model.places+1,model.places);
    case 'stones': {
      const step = model.b-model.a;
      return supported ? sequence(step>0 ? stepSize : 9+stepSize,step>0 ? 2 : -2) : sequence(model.a+1,step);
    }
    case 'ruler': return convert(supported ? stepSize+1 : model.a+1);
    case 'fence': {
      const length = supported ? 4+stepSize : model.a+1, width = supported ? 3 : model.b;
      const total = 2*(length+width);
      return amount('가로 ' + length + 'm, 세로 ' + width + 'm인 직사각형 꽃밭에 줄을 둘러요.',
        '줄을 몇 m 준비하면 한 바퀴를 꼭 맞게 두를까요?',total,'m',
        '가로와 세로가 두 번씩 나와요. (' + length + ' + ' + width + ') × 2 = ' + total + 'm예요.',
        n => n===length+width ? '가로와 세로를 한 번씩만 셌어요. 맞은편 두 변도 이어요.'
          : (n<total ? '네 변을 다 이으려면 ' + (total-n) + 'm가 더 필요해요.' : '네 변을 다 이어도 ' + (n-total) + 'm가 남아요.'),[length+width,total+2]);
    }
    case 'percent': {
      const divisor = 100/model.pct;
      const mass = supported ? 100 : model.a+divisor*10;
      return amount('견과류 ' + mass + 'g 중 ' + model.pct + '%가 호두예요.',
        '호두만 골라내면 몇 g일까요?',mass/divisor,'g',
        model.pct + '%는 전체를 똑같이 ' + divisor + '등분한 한 몫이에요. ' + mass + ' ÷ ' + divisor + ' = ' + mass/divisor + '예요.',
        n => '한 몫이 ' + n + 'g이면 ' + divisor + '몫의 무게는 ' + (n*divisor) + 'g이에요. 전체와 비교해요.',[mass,mass/divisor+10]);
    }
    case 'balance': {
      const a=supported?2:model.a, b=supported?3:model.b+1, x=supported?stepSize+1:(model.c-model.b)/model.a+1;
      const c=a*x+b;
      return amount('봉투 ' + a + '개에 구슬을 똑같이 담았어요. 밖에 있는 ' + b + '개까지 모두 ' + c + '개예요.',
        '봉투 하나에 구슬이 몇 개 있나요?',x,'개',
        '밖에 있는 ' + b + '개를 뺀 뒤 나눠요. (' + c + ' − ' + b + ') ÷ ' + a + ' = ' + x + '예요.',
        n => n===c-b ? '그건 모든 봉투에 넣은 구슬 수예요. 봉투 수로 한 번 더 나눠요.'
          : n + '개씩이라면 낱개까지 모두 ' + (n*a+b) + '개예요. 전체는 ' + c + '개여야 해요.', [c-b,x+1]);
    }
  }
  return null;
}

function countFruit(n) {
  const fruit = ['🍊','🍐','🍎','🍓'][n%4];
  const item = amount(Array(n).fill(fruit).join(' '), '과일을 하나씩 짚어 봐요. 모두 몇 개일까요?', n, '개',
    '과일 하나에 손가락 한 번씩! 마지막에 말한 수가 ' + n + '이에요.',
    x => x<n ? '고른 수보다 과일이 ' + (n-x) + '개 더 있어요. 표시를 지우고 다시 세어 봐요.' : '표시한 과일은 건너뛰고 왼쪽부터 하나씩 짚어 보세요.', [n-1,n+1]);
  return {...item, counters: Array(n).fill(fruit)};
}

function clock(hour) {
  const time=hour%12+1;
  return card('긴바늘은 12, 짧은바늘은 ' + time + '에 멈췄어요.', '시계가 가리키는 시각은 언제일까요?',
    time + '시', '긴바늘이 12를 가리키면 정각이에요. 짧은바늘이 ' + time + '를 가리켜요.',
    [time + '시 30분','30분에는 긴바늘이 시계 아래쪽의 6을 가리켜요.'],
    [time%12+1 + '시', '짧은바늘을 한 칸 더 움직여야 그 시각이 돼요.']);
}

function placeValue(n) {
  const tens=Math.floor(n/10), ones=n%10;
  return amount('엽서를 열 장씩 묶었어요. ' + tens + '묶음과 낱장 ' + ones + '장이 있어요.',
    '엽서는 모두 몇 장일까요?',n,'장',tens + '묶음은 ' + (10*tens) + '장이에요. 낱장 ' + ones + '장을 더해 ' + n + '장이 돼요.',
    x => '열 장씩 묶으면 ' + Math.floor(x/10) + '묶음과 낱장 ' + (x%10) + '장이에요. 처음과 비교해요.',
    [10*ones+tens,tens+ones]);
}

function fairBaskets(q) {
  const {total, left, kind} = q.mission;
  if (kind==='explain') {
    return card('파란 상자에서 구슬 2개를 꺼내 노란 상자에 넣었어요.',
      '두 상자의 구슬을 모두 세면 어떻게 달라질까요?', '그대로예요', '한쪽에서 줄어든 2개가 다른 쪽에서 늘었어요.',
      ['2개 늘어요','노란 상자만 세면 2개 늘어요. 파란 상자에서도 2개가 빠졌어요.'],
      ['2개 줄어요','파란 상자에서 꺼낸 2개는 이제 노란 상자에 있어요.']);
  }
  if (kind === 'predict') {
    const moveLeft=q.mission.moveFrom==='right';
    const start=moveLeft ? left : total-left;
    return amount('빨간 통에 블록 ' + start + '개, 파란 통에 2개가 있어요. 파란 통에서 1개를 빨간 통으로 옮겨요.',
      '빨간 통에는 몇 개가 됐을까요?',start+1,'개',
      '빨간 통에 1개가 들어와서 ' + start + ' + 1 = ' + (start+1) + '개가 돼요.',
      n=>n===start?'옮기기 전의 수예요. 다른 통에서 한 개가 들어왔어요.':'빨간 통에는 새 블록이 한 개 들어왔어요. 수가 늘어요.', [start,start-1]);
  }
  if (kind === 'represent') {
    const a=left+1,b=total-left;
    return card('금빛 별 ' + a + '개와 은빛 별 ' + b + '개를 모아요.', '별을 모두 세는 식은 어느 것일까요?',
      a + ' + ' + b,'서로 다른 두 무리를 모으니 ' + a + ' + ' + b + ' = ' + (a+b) + '개예요.',
      [Math.max(a,b) + ' − ' + Math.min(a,b),'큰 수에서 작은 수를 빼면 두 무리의 차이를 알 수 있어요.']);
  }
  return missing(total+1, left);
}

function fraction(parts, whole, unit) {
  return amount('길이 ' + whole + unit + '인 끈을 똑같은 길이로 ' + parts + '조각 내요.',
    '한 조각의 길이는 얼마일까요?', whole/parts,unit,
    whole + ' ÷ ' + parts + ' = ' + whole/parts + '. 한 조각은 전체의 ' + parts + '분의 1이에요.',
    n => n + unit + '짜리 ' + parts + '조각을 이으면 ' + n*parts + unit + '예요. 처음 길이와 비교해요.',
    [whole,whole/parts+5]);
}

function pattern(size) {
  const chunks = ['🟢 🟡', '🟢 🟡 🟡', '🟢 🟢 🟡 🟡'];
  const colors=chunks[size-2];
  return card(colors+'   '+colors+'   □','같은 무늬가 반복돼요. 다음 칸에는 무엇을 놓을까요?',
    '🟢', '한 묶음은 ' + colors + '예요. 새 묶음은 초록색으로 시작해요.',
    ['🟡','노란색으로 한 묶음이 끝났어요. 다시 첫 칸으로 돌아가요.']);
}

function firstGrade(q) {
  const original=q.interaction.target;
  const [a,b,c]=((q.story + ' ' + q.prompt).match(/\d+/g)||[]).map(Number);
  switch (q.title) {
    case '상자 안을 세어요':return countFruit(original<=5?original+1:original-1);
    case '묶음과 낱개':return placeValue(original+1);
    case '시계 읽기':return clock(original);
    case '더 긴 끈':return difference(Math.min(a,b)+1,Math.max(a,b)+2);
    case '두 수 사이':return sequence(a+1,1);
    case '다음 수':return sequence(a,1);
    case '수 사이 거리':return difference(Math.min(a,b)+1,Math.max(a,b)+2);
    case '더 큰 수':return card('두 수 카드가 있어요. ' + (a+1) + ', ' + (b+1), '더 작은 수는 무엇일까요?',
      Math.min(a,b)+1,'수직선에서 왼쪽에 있는 ' + (Math.min(a,b)+1) + '이 더 작아요.',
      [Math.max(a,b)+1, '더 큰 수를 골랐어요. 수를 셀 때 먼저 나오는 쪽을 찾아요.']);
    case '도형을 한 바퀴':return card('삼각형의 꼭짓점마다 불빛을 하나씩 달아요.',
      '불빛을 몇 개 준비할까요?','3개','삼각형의 모서리가 만나는 꼭짓점은 세 개예요.',
      ['4개','처음 불빛을 달았던 자리로 돌아오면 멈춰요.'], ['2개','꼭짓점 한 곳에 불빛이 없어요.']);
    case '같은 수의 봉지':return rows(a,b+1);
    case '두 번 바뀐 수':return amount('유리구슬 ' + (a+1) + '개에 ' + b + '개를 보태고 ' + c + '개를 선물했어요.',
      '남은 구슬은 몇 개일까요?',a+1+b-c,'개',
      (a+1) + ' + ' + b + ' − ' + c + ' = ' + (a+1+b-c) + '. 받은 것부터 더해요.',
      n => '남은 것에 나눠 준 구슬을 더하면 ' + (n+c) + '개예요. 나눠 주기 직전엔 ' + (a+1+b) + '개였어요.',[a+1+b,a+1+b+c]);
    case '수를 모아요':return combine(a+1,b+(c||0));
    default:return challenge(q,'bebsu-g1-generated',false);
  }
}

function earlyMath(q, gameId) {
  const id=numberInId(q);
  const v=q.visual;
  if (v?.kind==='counters') return combine(v.left+1,v.right,v.operator==='-');
  if (gameId==='growth-math-1') {
    if (id<=3) return countFruit([0,4,3,2][id]);
    if (id<=5) return card(id===4?'🍎 🍎 🍎   |   🍐 🍐':'🍏 🍏   |   🍐 🍐','두 무리에서 하나씩 짝지어요. 어느 쪽이 남나요?',
      id===4?'왼쪽':'없어요',id===4?'사과 세 개와 배 두 개를 짝지으면 사과 하나가 남아요.':'양쪽이 두 개씩이라 짝을 지으면 모두 만나요.',
      ['오른쪽','오른쪽의 배 두 개는 둘 다 왼쪽 사과와 짝을 지을 수 있어요.'],
      [id===4?'없어요':'왼쪽',id===4?'배는 두 개지만 사과는 세 개예요.':'사과와 배가 각각 두 개씩 있어요.']);
    return pattern(2);
  }
  if (gameId==='growth-math-2') {
    if(id<=4) return missing(id===3?9:10,id===3?4:7);
    if(id<=6) return card('같은 크기의 블록을 이었어요. 위에는 4개, 아래에는 6개예요.',
      '시작점을 맞추면 어느 줄이 더 짧나요?','윗줄','아래에 놓은 블록이 두 개 더 많아 아래쪽이 더 길어요.',
      ['아랫줄','6개를 연결한 줄은 4개를 연결한 줄보다 더 길어요.']);
    return share(id===7?4:3,2);
  }
  if (gameId==='growth-math-3') {
    if(id<=5)return clock(id===4?3:9);
    if(id===6)return convert(3);
    if(id===7)return amount('18cm 꼬리를 단 종이 용에서 7cm를 잘랐어요.','꼬리는 몇 cm 남았을까요?',11,'cm',
      '18 − 7 = 11cm예요. 잘라낸 조각을 다시 붙이면 18cm가 돼요.',
      n=>'잘라낸 7cm를 붙이면 ' + (n+7) + 'cm예요. 원래는 18cm였어요.',[25,12]);
    return difference(7,12);
  }
  if (gameId==='growth-math-4') {
    switch(id) {
      case 1:return placeValue(64);
      case 2:return missing(100,70);
      case 3:return rows(3,5);
      case 4:return convert(2,'kg','g',1000);
      case 5:return convert(3,'km','m',1000);
      case 6:return card('초콜릿 한 판을 똑같이 여섯 칸으로 나눠 한 칸만 먹었어요.',
        '먹은 양은 전체의 얼마일까요?', '1/6','전체 여섯 칸 중 한 칸을 먹었으니 6분의 1이에요.',
        ['5/6','다섯 칸은 남아 있는 양이에요. 먹은 칸만 세어요.'],['1/5','처음에 나눈 칸은 모두 여섯 개예요.']);
      case 7:return fraction(2,80,'cm');
      case 8:return fraction(4,80,'cm');
    }
  }
  return null;
}

function shop(id) {
  const price = (2 + id%5) * 100;
  if (id===1 || id===5 || id===7 || id===11) {
    if (id===11) return card('한 장에 200원인 엽서를 900원으로 사요.','가장 많이 사면 몇 장일까요?',
      '4장','4장은 800원이에요. 남은 100원으로 한 장을 더 살 수 없어요.',
      ['3장','3장을 사면 300원이 남아요. 한 장 더 살 수 있어요.'],['5장','5장은 1,000원이에요. 100원이 모자라요.']);
    const count=id===1?2:id===5?3:4;
    return amount('연필 한 자루에 ' + price + '원이에요. ' + count + '자루를 골랐어요.',
      '얼마를 내면 될까요?',price*count,'원',price + '원씩 ' + count + '번 더하면 ' + price*count + '원이에요.',
      n => n + '원은 연필 ' + n/price + '자루의 값이에요. 고른 건 ' + count + '자루예요.',[price,price*(count+1)]);
  }
  if (id===2 || id===8) {
    const coins=id===8?14:5;
    return amount('축제 입장권은 ' + 100*coins + '원이에요. 100원짜리 동전으로 내요.',
      '동전이 몇 개 필요할까요?',coins,'개',100*coins + '원을 100원씩 나누면 동전 ' + coins + '개예요.',
      n=>'100원짜리 ' + n + '개면 ' + 100*n + '원이에요. 입장료와 비교해요.');
  }
  const total=id===9 ? 2000 : 1000;
  const cash=id===3 || id===9;
  const change=total-price;
  const context=id===3 ? '가격은 ' + total + '원이고 지금 ' + price + '원이 있어요.' : price+'원짜리 스티커 한 장을 사고 '+total+'원을 냈어요.';
  const units=cash?1:100;
  return amount(context,id===3?'몇 원이 더 필요할까요?':cash?'거스름돈은 얼마인가요?':'거스름돈을 100원짜리로 몇 개 받아야 할까요?',
    change/units,cash?'원':'개', total+' − '+price+' = '+change+'원이에요.'+(cash?'':' 100원씩 나누면 '+change/100+'개예요.'),
    n=>price+'원에 '+n*units+'원을 더하면 '+(price+n*units)+'원이에요. 목표는 '+total+'원이에요.',[(change-100)/units,(change+200)/units]);
}

function timeOfDay(id) {
  if ([2,3].includes(id)) return clock(id+2);
  if ([1,4,6,8,11].includes(id)) {
    const t=id+1;
    return card('같은 날 오전 ' + (t%8+1) + '시 5분에 출발해서 20분에 도착하고 40분에 놀았어요.',
      '두 번째로 한 일은 무엇일까요?','도착','5분, 20분, 40분 순이에요. 가운데 시간에 도착했어요.',
      ['출발','출발은 5분이에요. 가장 먼저 한 일이에요.'],['놀이','40분은 세 시각 중 가장 늦어요.']);
  }
  if (id>=10) {
    const start=id===10?20:15, end=id===10?50:40;
    return amount('오후 3시 ' + start + '분에 출발해 오후 3시 ' + end + '분에 도착해요.',
      '몇 분 동안 걸었나요?',end-start,'분', '시간은 같은 3시예요. ' + end + ' − ' + start + ' = ' + (end-start) + '분이에요.',
      n=>'출발한 시각에 ' + n + '분을 더하면 3시 ' + (start+n) + '분이에요. 도착 시각과 비교해요.',[10,35]);
  }
  const duration=id===5?1:id===7?2:3;
  return amount('오후 2시에 연극을 시작해 ' + duration + '시간 뒤에 끝나요.',
    '끝날 때는 오후 몇 시일까요?',2+duration,'시','2시에서 시곗바늘을 ' + duration + '시간 앞으로 움직여요. 오후 ' + (2+duration) + '시예요.',
    n=>'오후 2시에서 오후 ' + n + '시까지는 ' + (n-2) + '시간이에요.',[2,3+duration]);
}

function dailyMath(q,gameId) {
  const id=numberInId(q);
  switch (gameId) {
    case 'fairy-baskets':return q.mission ? fairBaskets(q) : null;
    case 'school-shop':return shop(id);
    case 'time-day':return timeOfDay(id);
    case 'sharing-kitchen':
      if (id<=6) return share(id+1,2);
      if (id===7 || id===10) return share(id===7?4:6,4);
      if (id===8) return card('피자를 똑같이 네 조각 내고 두 조각을 먹었어요.', '먹은 양은 피자 한 판의 몇 %일까요?',
        '50%','네 조각 중 두 조각은 절반이에요. 25%를 두 번 모으면 50%예요.',
        ['25%','25%는 네 조각 중 한 조각이에요. 지금은 두 조각을 먹었어요.'],['75%','75%는 네 조각 중 세 조각이에요.']);
      if(id===11) return card('찰흙 400g의 25%를 썼어요.', '얼마가 남았을까요?', '300g',
        '25%는 네 몫 중 하나예요. 100g을 쓰고 300g이 남아요.',
        ['100g','한 몫인 100g은 사용한 양이에요. 나머지 세 몫을 모아요.'],['200g','200g은 전체의 절반이에요. 25%만 덜어 내요.']);
      return fraction(2,id===9?120:200,'cm');
    case 'measure-lab':
      if ([1,3].includes(id))return convert(id+1);
      if (id===2) return lengthSum(25,40);
      if (id===4 || id===6) return card('저울 위에 배 한 개를 올렸어요.', '무게를 적는 단위는 무엇일까요?','g','g은 그램이에요. 과일처럼 가벼운 물건의 무게를 나타낼 수 있어요.',
        ['cm','cm는 길이를 잴 때 써요. 배의 무게를 쟀어요.'],['분','분은 걸리는 시간을 나타내요.']);
      if ([5,8].includes(id))return convert(id-2,'kg','g',1000);
      if (id===7) return card('길이가 2m인 줄에 30cm 줄을 이었어요.', '줄은 모두 몇 cm일까요?', '230cm','2m는 200cm예요. 200cm와 30cm를 더해요.',
        ['32cm','2m를 cm로 먼저 바꾸어요. 1m는 100cm예요.'],['203cm','더 이은 부분은 30cm예요. 십의 자리를 확인해요.']);
      if (id===10) return card('밀가루 1kg에서 300g을 덜었어요.', '몇 g이 남을까요?','700g','1kg은 1,000g이에요. 1,000 − 300 = 700이에요.',
        ['300g','300g은 덜어 낸 양이에요. 처음 양에서 덜어 봐요.'],['1300g','300g을 보태면 그만큼 돼요. 여기서는 줄었어요.']);
      if (id===12) return card('잎새 길은 1km, 연못 길은 750m예요.', '잎새 길이 몇 m 더 길까요?', '250m','1km를 1,000m로 바꾸고 750m를 빼요.',
        ['1750m','두 길을 모두 걸은 거리예요. 두 길의 차이를 살펴봐요.'],['750m','750m는 연못 길 자체의 길이예요.']);
      return convert(id-6,'km','m',1000);
    case 'snack-count':
      if(id<=3) return countFruit(id+1);
      if(id===4 || id===11)return difference(id===4?2:5,id===4?4:9);
      if(id===6)return combine(4,4,true);
      if(id===9)return missing(10,3);
      if(id===10)return share(3,2);
      if(id===12)return card('딸기 5개를 한 접시에서 다른 접시로 모두 옮겼어요.',
        '두 접시에 딸기가 모두 몇 개 있나요?','5개','자리가 바뀌어도 딸기의 전체 수는 같아요.',
        ['0개','처음 접시만 비었어요. 옮겨 간 접시도 살펴요.'],['10개','옮긴 딸기를 처음 접시와 새 접시에서 두 번 세지 않아요.']);
      return combine(id===5?4:6,id===5?1:3,id!==7);
    case 'block-patterns':
      if (id===7 || id===10) return sequence(id===7?3:10,id===7?2:-2);
      if (id===3)return card('세 탑의 높이는 각각 4칸, 2칸, 3칸이에요.', '낮은 탑부터 놓으면 어떻게 될까요?',
        '2 → 3 → 4','칸이 가장 적은 2칸부터 놓고 한 칸씩 높여요.',
        ['4 → 3 → 2','가장 높은 탑부터 놓았어요. 낮은 탑을 먼저 찾아요.'],['2 → 4 → 3','3칸인 탑을 4칸인 탑보다 앞에 놓아요.']);
      if (id===4) return card('각진 모양을 모으고 있어요.', '네모 상자에 넣을 모양은 무엇일까요?','🟪','네 모서리가 있는 보라색 네모를 넣어요.',
        ['🟣','색은 같지만 둥글어서 모서리가 없어요.']);
      if ([1,5,9,12].includes(id)) return card('카드가 달, 구름, 해 순서로 있어요. 첫째와 셋째 자리를 바꿔요.',
        '가운데 남는 그림은 무엇일까요?','구름','양 끝을 바꾸어도 가운데 카드는 그대로예요.',
        ['해','해는 끝에서 맨 앞으로 갔어요.'],['달','달은 맨 앞에서 맨 끝으로 갔어요.']);
      return pattern(id===11?4:id===8?3:2);
    default:return null;
  }
}

const readingIndexes = new WeakMap();
function readingIndex(questions) {
  if (!Array.isArray(questions)) return null;
  if (!readingIndexes.has(questions)) {
    const index = new Map();
    for (const q of questions) {
      if (q.hanjaTask!=='meaning' || !q.hanjaCharacter) continue;
      const label = q.choices?.[q.answer];
      if (label) index.set(q.hanjaCharacter, { glyph:q.hanjaCharacter, label, sound:label.split(' ').at(-1) });
    }
    readingIndexes.set(questions, index);
  }
  return readingIndexes.get(questions);
}

function reading(q, questions, prior) {
  const index=readingIndex(questions);
  const target=index?.get(q.hanjaCharacter);
  if (!target) return null;
  const other=[...index.values()].filter(x=>x.glyph!==target.glyph && x.label!==target.label);
  if (other.length<2) return null;
  const at=hash(q.id)%other.length;
  const selected=q.choices?.[prior?.choice ?? prior?.response];
  const first=other.find(x=>x.label===selected || x.sound===selected) || other.find(x=>x.sound===target.sound) || other[at];
  const second=other[(other.indexOf(first)+1+at%(other.length-1))%other.length];
  const word=q.explanation?.[1]?.match(/([가-힣]+)\(([\p{Script=Han}]+)\)/u);
  const knownWord=word?.[2]?.includes(target.glyph) && q.hanjaTask==='meaning';
  const meaning=target.label.slice(0,target.label.lastIndexOf(' '));
  let context='글자 카드에 적힌 훈음은 ‘' + target.label + '’입니다.';
  let prompt='뜻과 소리에 맞는 한자를 찾아요.';
  if (knownWord) {
    context='‘' + word[1] + '’의 한 글자가 지워졌어요. ' + word[2].replace(target.glyph,'□');
    prompt='뜻과 소리가 ‘' + target.label + '’인 글자는 무엇일까요?';
  } else if (q.hanjaTask==='sound') {
    context='읽을 때 나는 소리는 ‘' + target.sound + '’입니다.';
    prompt='뜻이 ‘' + meaning + '’인 한자는 어느 것일까요?';
  }
  const reason=knownWord ? word[1] + '(' + word[2] + ')에서 ' + target.glyph + '의 훈음은 ‘' + target.label + '’입니다.'
    : target.glyph + '의 뜻은 ‘' + meaning + '’, 소리는 ‘' + target.sound + '’입니다.';
  const contrast=x=>[x.glyph, x.glyph+'의 훈음은 ‘'+x.label+'’입니다. '+(x.sound===target.sound?'소리가 같으니 앞의 뜻을 비교해요.':'찾는 글자의 소리는 ‘'+target.sound+'’입니다.')];
  return card(context,prompt,target.glyph,reason,contrast(first),contrast(second));
}

export function growthChallenge(q, gameId, answer, gameQuestions, origin={}) {
  if (!q || !gameId || q.problemImage) return null;
  let item;
  if (q.hanjaCharacter) item=reading(q,gameQuestions,answer);
  else if (/^magic-(g[1-6]|m[1-3])-challenge$/.test(gameId)) item=challenge(q,gameId,answer?.correct===false);
  else if (gameId==='bebsu-g1-generated') item=firstGrade(q);
  else if (gameId==='bebsu-foundation' || gameId==='number-picnic' || gameId.startsWith('growth-math-')) item=earlyMath(q,gameId);
  else item=dailyMath(q,gameId) || languageTransfer(q,gameId);
  if (!item) return null;
  // Rotate the answers together with their own explanations, consistently across re-renders.
  const offset = hash(q.id) % item.choices.length;
  const order = item.choices.map((_,i)=>(i+offset)%item.choices.length);
  // A single source question can produce different tasks after different responses.
  const variant = hash(JSON.stringify([item.context,item.counters,item.prompt,item.choices,item.answer])).toString(36);
  const practice = {who:origin.who, subject:origin.subject, session:origin.session,
    skill:q.skill||gameId, itemId:'transfer-'+gameId+'-'+q.id+'-'+variant};
  return {...item,practice,choices:order.map(i=>item.choices[i]),feedback:order.map(i=>item.feedback[i]),answer:order.indexOf(item.answer)};
}
