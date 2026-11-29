// Families share a printed glyph across two targets: recalling its sound and its full reading.
const firstWords = {
  一: '일주일(一週日)은 한 주예요. 달력에서 일주일 동안의 칸을 손가락으로 짚어 보세요.',
  七: '칠월(七月)은 한 해의 일곱 번째 달이에요. 달력의 7월을 찾아보세요.',
  三: '삼각형(三角形)에서 三은 세 개를 나타내요. 세 각을 하나씩 짚어 보세요.',
  中: '중앙(中央)은 한가운데예요. 종이의 중앙에 작은 점을 찍어 보세요.',
  九: '구월(九月)은 아홉 번째 달이에요. 달력에서 8월 다음 장을 넘겨 보세요.',
  二: '이층(二層)은 두 번째 층이에요. 엘리베이터의 숫자 2를 떠올려 보세요.',
  五: '오각형(五角形)은 각이 다섯 개예요. 종이에 점 다섯 개를 놓고 이어 보세요.',
  人: '두 사람이 먹을 양을 이인분(二人分)이라고 해요. 이 말에서 人이 누구를 세는지 생각해 보세요.',
  兄: '형제(兄弟)의 兄은 형, 弟는 동생을 가리켜요. 두 글자 가운데 형을 가리켜 보세요.',
  先: '선두(先頭)는 줄이나 무리의 맨 앞이에요. 달리기에서 선두인 사람은 어디에 있을까요?',
  八: '팔각형(八角形)은 각이 여덟 개예요. 하나를 짚고 시작해 같은 자리에 돌아올 때까지 세어 보세요.',
  六: '육각형(六角形)은 각이 여섯 개예요. ‘여섯 륙’은 이 낱말의 첫머리에서 ‘육’으로 읽어요.',
  北: '북풍(北風)은 북쪽에서 불어오는 바람이에요. 나침반에서 북쪽을 가리켜 보세요.',
  十: '십원(十圓)짜리 동전의 10을 떠올려 보세요. 十은 손가락 두 손을 모두 편 수예요.',
  南: '남풍(南風)은 남쪽에서 불어오는 바람이에요. 지도에서 남쪽이 어디인지 찾아보세요.',
  四: '사계절(四季節)의 넷은 봄, 여름, 가을, 겨울이에요. 계절을 말하며 손가락을 한 개씩 펴 보세요.',
  國: '외국(外國)은 자기 나라 밖의 다른 나라예요. 지도를 펴고 가 보고 싶은 나라를 하나 짚어 보세요.',
  土: '토양(土壤)은 식물이 뿌리 내리는 흙이에요. 화분에서 土에 해당하는 것을 찾아보세요.',
  外: '야외(野外) 활동을 하려면 건물 밖으로 나가요. 지금 있는 방의 안과 밖을 손으로 가리켜 보세요.',
  大: '대형(大型) 버스는 크기가 큰 버스예요. 대형 버스와 작은 차를 나란히 떠올려 보세요.',
  女: '소녀(少女)는 어린 여자아이를 가리키는 말이에요. 낱말의 끝에서 女를 ‘녀’라고 읽어요.',
  學: '학습(學習)은 배우고 익히는 일이에요. 오늘 새로 배운 것 한 가지를 떠올려 보세요.',
  室: '교실(敎室)은 가르치고 배우는 방이에요. 음악실, 미술실에는 어떤 글자가 같을까요?',
  寸: '삼촌(三寸)에서 寸은 친척 사이의 가까운 정도를 세는 말이에요. 사촌(四寸)에서 같은 글자를 찾아보세요.',
  小: '소형(小型) 자동차의 小에는 작다는 뜻이 있어요. 대형(大型)과 소형(小型)의 첫 글자를 비교해 보세요.',
  山: '등산(登山)은 산을 오르는 일이에요. 두 글자 중 산을 가리키는 글자를 짚어 보세요.',
  年: '학년(學年)의 年은 한 해를 나타내요. 한 해가 지나 새 학년이 되는 때를 떠올려 보세요.',
  弟: '형제(兄弟)의 弟는 동생이에요. 兄과 弟 중 동생을 가리키는 글자에 손을 올려 보세요.',
  敎: '교육(敎育)은 가르치고 기르는 일이에요. 敎에는 누군가에게 가르친다는 뜻이 있어요.',
  日: '생일(生日)은 태어난 날이에요. 달력에서 내 생일을 짚고 日이 무엇을 뜻하는지 말해 보세요.',
  月: '만월(滿月)은 둥글게 찬 보름달이에요. 七月에서 月은 하늘의 달을 보고 세던 한 달을 나타내요.',
  木: '목재(木材)는 나무로 된 재료예요. 집 안에서 목재로 만든 물건을 하나 찾아보세요.',
  東: '동쪽(東쪽)은 해가 뜨는 쪽이에요. 아침에 해가 보이던 쪽을 떠올려 보세요.',
  校: '학교(學校)의 校를 ‘교’로 읽어요. 등교(登校)는 학교에 가는 일이에요. 두 낱말 끝에서 같은 글자를 찾아보세요.',
  母: '부모(父母)는 아버지와 어머니를 함께 이르는 말이에요. 둘째 글자 母는 어머니를 가리켜요.',
  民: '국민(國民)은 한 나라의 구성원인 사람들이에요. 國은 나라, 民은 사람들을 가리켜요.',
  水: '수영(水泳)은 물에서 헤엄치는 일이에요. 수족관(水族館)의 첫 글자도 물과 관계가 있어요.',
  火: '화산(火山)의 火는 불, 山은 산이에요. 불과 산을 한 글자씩 번갈아 짚어 보세요.',
  父: '부모(父母)에서 첫 글자 父는 아버지예요. 어머니를 가리키는 글자는 어느 쪽일까요?',
  王: '왕궁(王宮)은 임금이 사는 궁궐이에요. 王을 보고 그곳에 사는 사람을 떠올려 보세요.',
  生: '생일(生日)에서 生은 태어남, 日은 날을 가리켜요. 내가 태어난 날을 다시 읽어 보세요.',
  白: '백설(白雪)은 하얀 눈이에요. 눈의 빛깔을 알려 주는 글자를 짚어 보세요.',
  萬: '만원(萬圓)은 천 원이 열 개 모인 돈이에요. 10,000을 읽으며 萬을 짚어 보세요.',
  西: '서쪽(西쪽)은 해가 지는 쪽이에요. 해가 뜨는 동쪽과 지는 서쪽을 두 팔로 가리켜 보세요.',
  軍: '군인(軍人)은 군대에서 복무하는 사람이에요. 軍과 人을 각각 읽고 두 뜻을 이어 보세요.',
  金: '금속(金屬)에는 철이나 구리 같은 재료가 있어요. 금속으로 된 숟가락을 떠올려 보세요.',
  長: '장거리(長距離)는 먼 거리예요. 짧은 길과 긴 길을 그려 보고 長에 맞는 쪽을 짚어 보세요.',
  門: '정문(正門)은 건물이나 학교의 주된 출입문이에요. 대문(大門)에도 같은 글자가 있어요.',
  靑: '청색(靑色)은 푸른색이에요. 색연필에서 청색을 찾아 글자 옆에 놓는 모습을 떠올려 보세요.',
  韓: '한국(韓國)의 韓을 ‘한’이라고 읽어요. 대한민국(大韓民國)에서 같은 글자를 찾아보세요.'
};

// Several common glyphs take different readings in different words.
// The stem gives a meaning without printing the word that supplies the sound.
const wordReadings = {
  樂: ['신이 나서 즐긴다는 뜻으로 쓰였어요.', '오락(娛樂)에서는 樂을 ‘락’으로, 음악(音樂)에서는 ‘악’으로 읽어요.'],
  車: ['두 발로 페달을 밟아 가는 탈것 이름의 끝 글자예요.', '자전거(自轉車)에서는 車를 ‘거’로, 자동차(自動車)에서는 ‘차’로 읽어요.'],
  易: ['서로 다른 물건을 맞바꾼다는 뜻으로 쓰였어요.', '교역(交易)의 易은 ‘역’, 용이(容易)의 易은 ‘이’로 읽어요.'],
  茶: ['차를 내어 손님을 맞는 예절을 가리키는 말의 첫 글자예요.', '다도(茶道)의 첫 글자 茶는 ‘다’예요. 차와 과자를 이르는 다과(茶菓)도 같은 글자로 시작해요.'],
  金: ['숟가락이나 동전을 만드는 재료와 관계있는 글자예요.', '금속(金屬)에서 金은 ‘금’이에요. 사람의 성씨로 쓰인 金은 ‘김’이라고도 읽어요.'],
  說: ['자기가 생각한 바를 말로 풀어 들려준다는 뜻으로 쓰였어요.', '설명(說明)의 說은 ‘설’이에요. 유세(遊說)에서는 같은 글자를 ‘세’로 읽어요.'],
  更: ['잘못된 내용을 바로잡아 고친다는 뜻으로 쓰였어요.', '변경(變更)의 更은 ‘경’이에요. 서류를 새로 고치는 갱신(更新)에서는 ‘갱’으로 읽어요.'],
  行: ['두 발로 길을 걸어 다닌다는 뜻으로 쓰였어요.', '보행(步行)의 行은 ‘행’이에요. 집안에서 어느 세대인지 나타내는 항렬(行列)에서는 ‘항’으로 읽어요.'],
  省: ['내가 한 일을 돌이켜 살핀다는 뜻으로 쓰였어요.', '반성(反省)의 省은 ‘성’, 생략(省略)의 省은 ‘생’이에요.'],
  降: ['빗방울이 하늘에서 내려온다는 뜻으로 쓰였어요.', '강우(降雨)의 降은 ‘강’, 항복(降伏)의 降은 ‘항’이에요.'],
  復: ['아팠다가 다시 건강을 되찾는다는 뜻으로 쓰였어요.', '회복(回復)의 復은 ‘복’, 같은 일을 되풀이하는 반복(反復)의 復도 ‘복’이에요. 부활(復活)에서는 ‘부’로 읽어요.'],
  便: ['몸이나 마음이 홀가분하고 거슬리는 것이 없다는 뜻으로 쓰였어요.', '편안(便安)의 便은 ‘편’이에요. 대변(大便)에서는 ‘변’으로 읽어요.'],
  切: ['한 덩어리를 잘라 나눈다는 뜻으로 쓰였어요.', '절단(切斷)의 切은 ‘절’이에요. 일체(一切)를 ‘모든 것’이라는 뜻으로 쓸 때에는 ‘체’로 읽어요.'],
  惡: ['나쁜 일을 가리키는 뜻으로 쓰였어요.', '선악(善惡)의 惡은 ‘악’, 몹시 싫어한다는 혐오(嫌惡)의 惡은 ‘오’예요.']
};

function splitLabel(label) {
  const cut = label.lastIndexOf(' ');
  return {meaning:label.slice(0,cut), sound:label.slice(cut+1)};
}

function addEntry(index, label, item) {
  if (!index.has(label)) index.set(label, []);
  index.get(label).push(item);
}

function contrastFor(task, target, selected, index) {
  const neighboring = index.get(selected) || [];
  if (task === 'meaning') {
    const choice = splitLabel(selected);
    if (choice.sound === target.sound) {
      return '두 보기는 ‘'+target.sound+'’으로 읽는 소리가 같아요. 뜻에서 ‘'+choice.meaning+'’과 ‘'+target.meaning+'’을 구별해요.';
    }
    if (neighboring.length === 1) {
      return '‘'+selected+'’은 '+neighboring[0].glyph+'의 훈음이에요. '+neighboring[0].glyph+'와 문제의 '+target.glyph+'에서 다른 획을 하나 찾아보세요.';
    }
    return '고른 보기에서는 ‘'+choice.meaning+'’을, '+target.glyph+'에서는 ‘'+target.meaning+'’을 떠올려 보세요.';
  }
  if (neighboring.length) {
    // Sounds are shared by many characters; a different glyph is one example only.
    const match = neighboring[0];
    return '‘'+selected+'’으로 읽는 글자 중에는 '+match.glyph+'('+match.label+')도 있어요. 이 카드의 '+target.glyph+'는 ‘'+target.sound+'’으로 읽어요.';
  }
  return '고른 소리는 ‘'+selected+'’이에요. '+target.glyph+'의 훈음 ‘'+target.label+'’을 천천히 말한 뒤, 마지막 소리만 다시 말해 보세요.';
}

export function prepareHanjaPractice(game) {
  if (game.subject !== 'hanja') return game;
  const targets = new Map(), byLabel = new Map(), bySound = new Map();
  for (const question of game.questions) {
    if (question.hanjaTask !== 'meaning') continue;
    const label = question.choices[question.answer];
    const entry = {glyph:question.hanjaCharacter, label, ...splitLabel(label)};
    targets.set(entry.glyph,entry);
    addEntry(byLabel,label,entry);
    addEntry(bySound,entry.sound,entry);
  }
  return {...game, questions:game.questions.map(question => {
    const target = targets.get(question.hanjaCharacter);
    if (!target || !['sound','meaning'].includes(question.hanjaTask)) return question;
    const isSound = question.hanjaTask === 'sound';
    const related = bySound.get(target.sound).find(other => other.glyph !== target.glyph);
    const reading = wordReadings[target.glyph];
    const word = firstWords[target.glyph] || reading?.[1];
    const recall = word || (related
      ? '같은 ‘'+target.sound+'’으로 읽는 '+related.glyph+'('+related.label+')도 있어요. 두 글자를 짚으며 각각의 뜻을 말해 보세요.'
      : '보기를 가리고 '+target.glyph+'를 짚어 보세요. 먼저 뜻 ‘'+target.meaning+'’, 이어서 소리 ‘'+target.sound+'’을 말해 보세요.');
    const prompt = isSound ? '이 글자를 어떻게 읽을까요?' : '이 글자의 뜻과 소리를 함께 골라요.';
    const story = isSound ? (reading?.[0] || '글자를 보고 한 음절로 읽어 보세요.') : '글자를 보고 어떤 뜻인지 먼저 떠올려 보세요.';
    return {...question, title:isSound?'글자 소리 찾기':'글자의 뜻 찾기', story, prompt,
      hint:isSound?'알고 있는 낱말에서 이 글자를 찾아 마음속으로 읽어 보세요. 그 자리에서 들리는 소리를 골라요.':'보기의 앞부분은 뜻, 마지막 한 음절은 소리예요. 잘 아는 글자에 해당하는 보기는 하나씩 빼 보세요.',
      readText:[story,prompt,...question.choices.map((text,i)=>(i+1)+'번 '+text)].join('. '),
      explanation:[target.glyph+'의 훈음은 ‘'+target.label+'’이에요.', recall],
      choiceFeedback:question.choices.map((choice,index) => index===question.answer?'':contrastFor(question.hanjaTask,target,choice,isSound?bySound:byLabel))};
  })};
}
