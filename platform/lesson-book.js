// Short, unscored examples. The game still owns the questions, answers and round.
const lessons = {
  'fairy-baskets': {
    title:'요정의 두 바구니', goal:'자리를 바꾸어도 전체 수가 같은지 살펴봐요.',
    example:'왼손에 단추 두 개, 오른손에 한 개가 있어요. 왼손 단추 한 개를 오른손으로 옮기면 모두 몇 개일까요?',
    reasoning:'왼손에는 한 개, 오른손에는 두 개예요. 새로 넣거나 뺀 단추가 없어서 모두 세 개예요.',
    transfer:'장난감 자동차 네 대를 두 주차장에 나눠 놓아요. 한 대의 자리를 바꾸고도 네 대인지 어떻게 확인할까요?'
  },
  'sharing-kitchen': {
    title:'간식 나누기', goal:'똑같이 나누려면 어떻게 해야 할까요?',
    example:'접시 두 장에 귤 네 개를 나눠요. 한 접시에 한 개씩 번갈아 놓으면 몇 개씩 담길까요?',
    reasoning:'두 바퀴를 돌면 접시마다 두 개예요. 두 접시의 귤을 하나씩 짝지어 보면 같은지 확인할 수 있어요.',
    transfer:'인형 세 명에게 블록 여섯 개를 똑같이 나눠 주세요. 남는 블록이 있는지도 살펴봐요.'
  },
  'day-order': {
    title:'하루 그림 기차', goal:'먼저 한 일과 나중에 한 일을 차례로 놓아요.',
    example:'양말을 신었어요. 그 위에 신발을 신었어요. 첫 번째 그림에는 무엇을 그릴까요?',
    reasoning:'양말을 그려요. 신발을 신을 때에는 발에 이미 양말이 있었어요.',
    transfer:'오늘 집에서 나올 때 한 일을 두 장면으로 떠올려요. 먼저 한 일을 몸짓으로 보여 주세요.'
  },
  'story-sequence': {
    title:'이야기를 잇는 탐정', goal:'한 장면이 다음 장면으로 이어지는 까닭을 찾아요.',
    example:'빈 물통을 들고 갔어요. 수도에서 물을 받았어요. 친구에게 물을 따라 주었어요. 가운데 장면이 왜 필요할까요?',
    reasoning:'빈 물통으로는 물을 따라 줄 수 없어요. 물을 받는 일이 두 장면을 이어 줘요.',
    transfer:'종이비행기를 접어 날리는 과정을 세 장면으로 말해요. 가운데 장면을 빼면 무엇이 어려울까요?'
  },
  'growth-english-1': {
    title:'누가 찾아왔을까?', goal:'영어 소리를 듣고 어울리는 그림을 골라요.',
    example:'곰과 새 그림을 떠올려요. 누군가 “bear”라고 부르면 어느 그림을 가리킬까요?',
    reasoning:'곰이에요. “bear”는 곰, “bird”는 새예요. 두 소리를 천천히 말해 봐요.',
    transfer:'집에서 동물 그림 두 개를 골라요. 가족이 영어로 부르는 동물을 손으로 짚어 줘요.'
  },
  'phonics-train': {
    title:'소리를 싣는 글자 기차', goal:'단어를 듣고 첫소리와 글자 순서를 찾아요.',
    example:'입술을 가볍게 다물었다 열며 “mat”라고 말해요. 맨 앞에서 어떤 소리가 났나요?',
    reasoning:'처음에 /m/ 소리가 나요. m, a, t를 차례로 놓고 소리를 이으면 mat가 돼요.',
    transfer:'가족에게 mat와 moon을 천천히 말해 달라고 해요. 두 단어의 맨 앞에서 같은 소리가 나는지 들어 봐요.'
  },
  'sentence-picnic': {
    title:'말을 잇는 소풍', goal:'누가 무엇을 하는지 듣고 영어 낱말을 이어요.',
    example:'“We see birds.”를 말해 봐요. 새를 보는 사람을 가리키는 말은 무엇일까요?',
    reasoning:'We는 ‘우리’예요. We 다음에 행동을 나타내는 see, 마지막에 눈에 보이는 birds가 와요.',
    transfer:'창밖에서 보이는 것을 하나 정해서 “We see …”로 시작하는 말을 만들어 봐요.'
  },
  'hanja-h8': {
    title:'모양에서 뜻 찾기', goal:'글자 모양을 보고 뜻과 소리를 떠올려요.',
    example:'나무 목(木)에서 가지와 뿌리처럼 보이는 획을 손가락으로 짚어 볼까요?',
    reasoning:'가운데 긴 획을 따라 줄기를, 양옆으로 뻗은 획에서 가지를 상상해요. 木은 나무를 뜻하고 ‘목’이라고 읽어요.',
    transfer:'나무 목(木)을 공중에 그려 보세요. 가족이 뜻을 말하면 이제 소리만 대답해 봐요.'
  }
};

export function featuredGame(subject, stage) {
  if (subject === 'math') return stage >= 3 ? 'sharing-kitchen' : 'fairy-baskets';
  if (subject === 'korean') return stage >= 3 ? 'story-sequence' : 'day-order';
  if (subject === 'english') return stage >= 3 ? 'sentence-picnic' : stage === 2 ? 'phonics-train' : 'growth-english-1';
  return subject === 'hanja' ? 'hanja-h8' : null;
}
export function lessonFor(id) { return Object.hasOwn(lessons,id) ? lessons[id] : null; }

export function renderWorkedExample(id, esc) {
  const lesson = lessonFor(id);
  if (!lesson) return '';
  return '<details class="worked-example"><summary>함께 해 보는 예시</summary><p>'+esc(lesson.example)+'</p>'+
    '<details><summary>생각하는 방법 보기</summary><p>'+esc(lesson.reasoning)+'</p></details></details>';
}

export function renderFeatured(entry, {size, resume, art, esc}) {
  const lesson = lessonFor(entry.id);
  return '<section class="lesson-feature" data-subject="'+esc(entry.subject)+'"><img src="'+esc(art)+'" width="100" height="110" alt="">'+
    '<div><h2>'+esc(lesson.title)+'</h2><p>'+esc(lesson.goal)+'</p></div>'+
    '<button class="primary" data-action="play" data-game="'+esc(entry.id)+'">'+(resume?'이어서 놀기':'놀이 시작')+
    '</button><small>한 판 '+size+'문제</small></section>';
}

// Revised child-facing directions for the existing spelling bank. IDs, modes,
// targets and cue text stay stable across the learning room and village.
const spellingDirections = {
  assemble:'단어를 듣고, 들린 순서대로 글자를 놓아요.',
  initial:'단어를 듣고, 맨 앞 소리를 나타내는 글자를 골라요.',
  match:'단어를 듣고, 같은 첫소리로 시작하는 다른 단어를 골라요.'
};
const initialSoundMatches = new Set(['phonics-train-08','phonics-train-10','phonics-train-12']);
export function prepareLesson(game) {
  if (game.id === 'growth-korean-2') {
    const clues = {
      'korean-growth-2-01':'과일 가게에 빨갛고 둥근 과일이 있어요. 꼭지에는 작은 잎이 달렸어요.',
      'korean-growth-2-02':'친구가 귀를 쫑긋 세우고 “야옹” 해요.'
    };
    return {...game, questions:game.questions.map(q => {
      if (!Object.hasOwn(clues,q.id)) return q;
      const story=clues[q.id], prompt='그림과 이야기에 어울리는 이름표를 골라요.';
      const readText=[story,prompt,...q.choices.map((c,i)=>(i+1)+'번, '+c)].join(' ');
      return {...q, title:'누구의 이름표일까?', story, prompt, readText};
    })};
  }
  if (game.id !== 'phonics-train') return game;
  const questions = game.questions.map(q => {
    if (q.interaction?.type === 'sequence') return {...q, prompt:spellingDirections.assemble};
    if (initialSoundMatches.has(q.id)) return {...q, title:'첫소리가 같은 친구', story:'요정이 첫소리가 같은 두 단어를 기차에 태우려고 해요.', prompt:spellingDirections.match};
    return {...q, prompt:spellingDirections.initial};
  });
  return {...game, questions};
}

export function thinkingHint(item, game) {
    if(game.id==='phonics-train')return '단어를 천천히 다시 들어요. 입에서 맨 먼저 나는 소리를 짧게 따라 해 봐요.';
    if(game.id==='day-order'||game.id==='story-sequence')return '이야기에서 맨 먼저 일어난 일을 한 장면으로 떠올려요. 그다음에야 할 수 있는 일을 찾아요.';
    if(typeof item.hint==='string'&&item.hint.trim())return item.hint;
    if(game.id==='measure-lab')return '무엇을 재는지와 숫자 뒤의 단위를 먼저 살펴봐요. 단위가 다르면 같은 단위로 바꾼 뒤 비교해요.';
    if(game.id==='kind-dialogue')return '이야기의 친구가 원하는 일을 먼저 생각해요. 각 말이 어떤 뜻을 전하는지 하나씩 비교해요.';
    if(game.subject==='hanja')return '먼저 한자의 모양을 보고 뜻과 소리를 스스로 떠올려 봐요. 모르겠으면 학습카드를 다시 보아도 괜찮아요.';
    const mode=item.interaction?.type??'choice';
    if(mode==='memory')return '카드가 놓인 순서를 다시 보아요. 준비되면 가리고, 처음부터 차례로 놓아요.';
    if(mode==='sequence')return '처음에 올 낱말이나 장면을 먼저 정하고, 그 뒤에 올 것을 하나씩 이어 봐요.';
    if(mode==='match')return '왼쪽에서 한 가지를 골라요. 오른쪽 보기 중 같은 뜻이나 특징이 있는 짝을 찾아요.';
    if(mode==='build')return '이야기에서 필요한 개수를 찾아요. 하나씩 담거나 덜면서 손가락으로 세어 봐요.';
    if(item.visual?.kind==='groups')return '그림의 물건을 하나씩 짚어 세어요. 물어본 것이 전체 개수인지, 더 많은 쪽인지도 확인해요.';
    if(item.visual?.kind==='counters')return '처음에 몇 개였는지 찾아요. 더하는지 덜어 내는지 살펴보고 한 개씩 세어 봐요.';
    return '이야기에서 물어본 것을 찾아요. 그림과 보기를 하나씩 살펴보고 내 생각을 말해 봐요.';
  }
