// Examples use independent situations. The first hint shows a strategy only.
const lessons = {
  picture:['그림을 하나씩 짚으며 모양이나 쓰임을 떠올려 봐요.', '비누 거품을 씻은 뒤 손을 말려요. 무엇을 쓸까요?', '수건은 젖은 손의 물기를 빨아들여요.'],
  action:['누가, 누구에게, 무엇을 했는지 나눠서 읽어요.', '사슴이 판다에게 꽃을 줬어요. 받은 친구는?', '‘판다에게’에서 ‘에게’가 받은 친구를 알려 줘요.'],
  reason:['일이 생기기 바로 전을 살펴요. 왜 그렇게 했을까요?', '목이 말라서 오이를 먹었어요. 왜 먹었을까요?', '‘목이 말라서’가 행동의 까닭이에요.'],
  clue:['서로 다른 단서 두 개를 찾아요. 둘 다 설명할 수 있을까요?', '얼음이 달그락거리고 잔에 물방울이 맺혀요. 음료는?', '얼음과 잔의 물방울은 차가운 음료의 단서예요.'],
  sound:['낱말을 한 글자씩 천천히 말하며 손가락을 하나씩 펴요.', '“두꺼비”를 세 박자로 나누어 볼까요?', '두·꺼·비로 나뉘어요. 가운데 소리마디는 ‘꺼’예요.'],
  order:['이야기를 머릿속에서 짧은 영화처럼 다시 재생해요.', '체리를 씻고 씨를 뺀 뒤 먹었어요. 가운데 일은?', '씻기와 먹기 사이에 씨를 뺐어요.'],
  memory:['처음 본 카드부터 이름을 붙여 짧은 이야기로 이어요.', '귤, 산, 배낭을 차례로 기억해 볼까요?', '“귤을 먹고 산에서 배낭을 멨어”로 이어서 기억해요.'],
  pair:['물건의 이름과 특징을 함께 말한 뒤 짝을 찾아요.', '자물쇠와 볼펜 중 문을 잠글 때 쓰는 것은?', '닫힌 문을 잠그는 데 자물쇠를 써요.'],
  talk:['친구가 한 말부터 떠올려요. 지금 어떤 마음을 전하고 싶나요?', '“새 반이 낯설어.” 친구가 이렇게 말하면?', '“처음 와서 어색하구나.”라고 마음을 짚어 줄 수 있어요.'],
  englishPicture:['들은 소리를 작게 따라 해요. 그림마다 영어 이름을 떠올려요.', '“A turtle.” 어떤 동물이 떠오르나요?', 'turtle은 거북이예요. 등에 있는 단단한 껍질을 그려 봐요.'],
  phonics:['낱말을 또박또박 발음해요. 맨 먼저 들린 소리에 귀를 기울여요.', 'net과 nap의 첫소리를 비교해요.', '둘 다 혀끝을 위 잇몸에 대고 내는 n 소리로 시작해요.'],
  read:['첫 글자부터 끝 글자까지 차례로 짚고 소리를 이어요.', 'r, a, t를 차례로 이어 읽어 봐요.', '이어 읽으면 쥐를 뜻하는 rat이 돼요.'],
  sentence:['누가 나오는지 찾고 그 뒤에 어떤 행동이나 설명이 붙는지 봐요.', 'A fox hides. 숨은 동물은 누구일까요?', 'hides 앞에 나온 fox가 숨은 여우예요.'],
  greet:['만날 때인지, 물어볼 때인지, 헤어질 때인지 먼저 생각해요.', '한참 만에 만난 친구에게 반가움을 전하고 싶어요.', '“Nice to see you!”는 만나서 반갑다는 말이에요.'],
  listen:['지시를 들으며 동작을 작게 흉내 내고 순서를 기억해요.', 'Nod. Then sit. 두 번째 동작은?', '고개를 끄덕이고 나서 앉아요. Then이 다음 동작을 알려 줘요.'],
  animal:['그림마다 그 동물의 소리나 걸음걸이를 흉내 내 봐요.', '“꿀꿀!” 납작하고 동그란 코가 보여요. 누굴까요?', '소리와 코 모양을 합쳐 보면 돼지가 떠올라요.'],
  shape:['크기나 모양을 나타내는 말을 찾아 손가락으로 그려 봐요.', '가운데 구멍이 있는 동그란 과자예요. 무엇일까요?', '테두리와 가운데 구멍을 그리면 도넛 모양이 돼요.'],
  use:['그림 속 물건을 쓰는 시늉을 해요. 이야기와 어울리나요?', '둘둘 말린 실이 엉켰어요. 짧게 자르려면?', '손가락으로 싹둑 자르는 시늉을 하면 가위가 떠올라요.'],
  soundEffect:['눈을 감고 장면에서 나는 소리를 흉내 내요.', '개울물이 돌 사이로 조금씩 흘러요. 어떤 소리가 날까요?', '물이 가늘게 흐르는 소리는 ‘졸졸’로 나타낼 수 있어요.'],
  motion:['그림 속 움직임을 몸으로 해 봐요. 가볍나요, 무겁나요?', '팽이가 제자리에서 빠르게 돌아요. 어떤 말이 어울릴까요?', '빙글빙글은 같은 자리를 돌고 또 도는 모습이에요.'],
  opposite:['한쪽의 뜻을 떠올리고 그와 반대인 장면을 상상해요.', '닫힌 상자를 반대로 바꾸면 어떤 모습일까요?', '닫힌 상자의 뚜껑을 열면 열린 상자가 돼요.'],
  place:['먼저 기준이 되는 물건을 찾고 손으로 자리를 표시해요.', '우체통 뒤에 담장이 있어요. 담장 앞에는 무엇이 있나요?', '뒤에 있는 담장을 기준으로 보면 우체통이 앞이에요.'],
  contrast:['두 친구와 각각의 물건을 손가락 하나씩에 짝지어 봐요.', '은비는 자두, 누리는 복숭아를 골랐어요. 자두의 주인은?', '자두를 고른 친구는 첫 번째 이름인 은비예요.'],
  fact:['눈으로 확인한 일과 그 일을 보고 떠올린 생각을 나눠 봐요.', '“새가 날아갔어. 배가 고팠나 봐.” 직접 본 건 무엇일까요?', '날아간 모습은 보였지만 배가 고팠는지는 더 알아봐야 해요.'],
  solve:['어려움이 생긴 때, 바꾼 행동, 달라진 결과를 차례로 찾아요.', '물이 새서 구멍을 막았더니 멈췄어요. 해결한 방법은?', '구멍을 막은 행동 덕분에 물이 새지 않게 됐어요.'],
  condition:['단서를 하나씩 손가락에 올려요. 조건을 빠짐없이 만족하나요?', '줄무늬가 있고 손잡이도 달린 그릇을 찾아요.', '줄무늬 접시엔 손잡이가 없어요. 줄무늬 잔은 둘 다 있어요.'],
  exception:['평소와 달라지는 날이나 조건이 있는지 한 번 더 읽어 봐요.', '평소엔 놀이터, 비 오는 날만 강당에 모여요. 비가 오면?', '비가 오는 날에는 특별히 정한 장소인 강당으로 가요.'],
  reverse:['문장에 적힌 차례와 실제 일이 일어난 차례를 따로 살펴요.', '집에 오기 전에 빵집에 들렀어요. 먼저 간 곳은?', '‘오기 전에’가 있으니 실제로 먼저 간 곳은 빵집이에요.'],
  wordStart:['낱말을 천천히 말하고 첫 박자에서 잠깐 멈춰요.', '“소나기”와 “소풍”의 첫 박자를 말해 볼까요?', '소·나·기, 소·풍. 두 낱말 모두 ‘소’로 시작해요.'],
  wordEnd:['낱말을 한 박자씩 말하다가 맨 마지막 소리만 길게 내요.', '“기린”으로 끝말잇기를 해 봐요.', '기·린의 끝은 ‘린’이에요. ‘린스’가 이어질 수 있어요.'],
  syllableSwap:['남겨 둘 글자는 손으로 가리고 바뀌는 자리만 소리 내요.', '“우물”의 첫 글자를 ‘선’으로 바꾸면?', '우·물에서 ‘물’을 그대로 두면 선·물이 돼요.'],
  sentenceBuild:['언제, 누가, 무엇을 했는지 한 가지씩 손으로 짚어 봐요.', '어제, 이모가, 케이크를, 구웠어요. 언제 구웠나요?', '‘어제’는 때를 알려 줘요. 다른 카드들은 사람, 물건, 행동이에요.'],
  gratitude:['어떤 도움을 받았나요? 누가 무엇을 해 줬는지 떠올려 봐요.', '비를 맞던 날 이웃이 차에 태워 줬어요. 뭐라고 할까요?', '“덕분에 비를 피했어요.”는 도움받은 일을 구체적으로 전해요.'],
  ask:['상대가 할 수 있는 일을 또렷하게 말하고 선택할 틈을 줘요.', '혼자서 커다란 지도를 펼치기 힘들어요. 어떻게 부탁할까요?', '“지도 한쪽을 잡아 줄 수 있어?”라면 도울 방법이 분명해요.'],
  stop:['불편한 행동을 짚고 어떻게 해 주면 좋을지 말해요.', '누가 내 그림에 자꾸 낙서해요. 어떻게 말하면 좋을까요?', '“내 그림에는 그리지 말아 줘.”는 바라는 행동을 알려 줘요.'],
  check:['어느 말이 애매한지 찾아요. 하나만 더 묻는다면 무엇일까요?', '“다음에 가져와.” 무엇을 가져올지 모르겠어요.', '“준비물 중 어떤 걸 가져올까요?”라고 물으면 물건을 알 수 있어요.'],
  color:['이름을 들으며 주변에서 같은 빛깔의 물건을 찾아봐요.', '“Purple.” 포도와 눈사람 중 어울리는 그림은?', 'purple은 보라색이에요. 잘 익은 보라색 포도를 떠올려요.'],
  food:['소리를 천천히 따라 하고 음식의 모양이나 맛을 기억해요.', '“Lemon.” 어떤 맛이 떠오르나요?', 'lemon은 새콤한 레몬이에요. 맛과 이름을 함께 기억해요.'],
  label:['그림을 보고 먼저 영어로 말해요. 이제 이름표의 글자를 살펴요.', '부엉이 그림에 붙일 이름표는 owl일까요, ox일까요?', '부엉이는 owl이에요. 같은 글자로 시작해도 끝이 달라요.'],
  count:['동작을 말하는 부분과 횟수를 알려 주는 부분을 따로 들어요.', 'Wave three times. 몇 번 손을 흔들까요?', 'three times는 세 번이에요. 손을 세 번 흔들어요.'],
  location:['물건 이름 사이에서 자리를 알려 주는 짧은 말을 찾아요.', 'A doll is beside a lamp. 인형은 어디에 있나요?', 'beside는 바로 옆이라는 뜻이에요. 램프 옆에 인형이 있어요.'],
  attributes:['물건의 이름과 색, 크기, 개수를 각각 짚어서 연결해요.', 'Six pink roses. 어떤 꽃이 몇 송이일까요?', 'pink roses는 분홍 장미, six는 여섯 송이를 뜻해요.'],
  owner:['누구의 물건인지 알려 주는 말을 찾고 물건 이름과 짝지어요.', 'Her kite is big. 누구의 연인지 알려 주는 말은?', 'Her가 그 여자아이의 것임을 알려 줘요.'],
  listenOrder:['처음 들은 행동에 손가락 하나를 펴고 끝까지 차례를 세어 봐요.', 'Smile. Wave. Bow. 맨 나중에 할 행동은?', '미소 짓고 손을 흔든 다음 마지막에 고개를 숙여 인사해요.'],
  time:['영어에서 앞뒤를 잇는 말을 듣고 먼저 한 일을 손으로 짚어요.', 'After dinner, we dance. 먼저 하는 일은?', '저녁 식사 뒤에 춤을 추니 식사가 먼저예요.'],
  missing:['행동을 말하는지, 물건 이름을 말하는지 앞의 단어로 짐작해요.', 'A bee can ___. 어떤 종류의 말이 들어갈까요?', '벌이 할 수 있는 동작을 넣어요. buzz는 윙윙거린다는 뜻이에요.'],
  cvc:['맨 먼저 들린 소리, 가운데 소리, 끝소리에 맞춰 세 칸을 짚어요.', 'mud를 소리 내어 읽고 글자 세 장을 놓아요.', 'm으로 시작하고 u를 거쳐 d로 끝나요. 세 부분을 이으면 mud예요.'],
  instruction:['한 번은 행동을 듣고, 한 번은 그 행동에 쓰는 물건을 들어요.', 'Fold the towel. 무엇을 어떻게 할까요?', 'fold는 접기, towel은 수건이에요. 수건을 접어요.'],
  politeness:['친구가 제안했는지 부탁했는지 먼저 구별해요. 내 마음은 어떤가요?', '가방을 들어 주겠다는 제안에 동의하고 싶어요.', '“That would help!”는 도움이 되겠다는 뜻으로 제안을 받아들여요.']
};

// Ordered by the established item suffix, independent of the shuffled round.
const series = {
  'growth-korean-1':'animal use shape use motion animal use use',
  'growth-korean-2':'picture animal soundEffect wordStart sound order opposite order',
  'growth-korean-3':'action action reason place contrast motion action contrast',
  'growth-korean-4':'clue order fact clue fact reason solve reason',
  'growth-english-1':'englishPicture englishPicture englishPicture food food color color color',
  'growth-english-2':'label label label label phonics phonics phonics phonics',
  'growth-english-3':'read read read read missing missing missing greet',
  'growth-english-4':'sentence location attributes sentence missing greet sentence attributes',
  'word-forest':'motion motion motion picture order condition picture picture action shape pair place',
  'english-rainbow':'label label label label label label label label label label label label',
  'classroom-bag':'memory pair memory use memory pair memory pair memory pair memory place',
  'clue-library':'clue place order exception order condition condition reverse fact fact exception condition',
  'day-order':'order order order order order order order reverse reverse order reverse exception',
  'kind-dialogue':'gratitude talk ask ask stop stop ask talk check talk ask fact',
  'listening-missions':'instruction listenOrder count listenOrder location listenOrder attributes listenOrder instruction listenOrder location listenOrder',
  'phonics-train':'cvc phonics cvc phonics cvc phonics cvc phonics cvc phonics cvc phonics',
  'picture-pairs':'label englishPicture label food label englishPicture label attributes label attributes label attributes',
  'sentence-picnic':'sentence attributes sentence attributes owner location instruction owner attributes time time location',
  'sound-workshop':'soundEffect wordStart soundEffect sound soundEffect wordEnd sound wordStart wordStart sound wordEnd syllableSwap',
  'story-sequence':'order reason solve order solve order reverse reason order solve fact reverse',
  'word-builder':'sound sound picture sound sound use sound picture sentenceBuild sentenceBuild action sound',
  'world-greetings':'greet greet greet greet greet greet politeness politeness greet politeness greet politeness'
};

export function languageSteps(q, gameId=q?.gameId) {
  if (!q || !Object.hasOwn(series,gameId)) return null;
  const suffix=(q.id||q.questionId||'').match(/-(\d+)$/);
  const topic=suffix && series[gameId].split(' ')[Number(suffix[1])-1];
  if (!topic) return null;
  const [idea,example,reason]=lessons[topic];
  return {idea,example,reason};
}
