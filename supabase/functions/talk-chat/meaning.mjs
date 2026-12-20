// Shared by the browser and the edge function. The transcript stays local.
// The keys and English descriptions come only from this source file.
import {ideas, understand} from '../talk-story/ideas.mjs';

// One entry per line, followed by whole-word aliases in either language.
const lexicon = `
shape 모양 도형
circle 동그라미 원 원형
rectangle 직사각형
oval 타원 타원형
diamond 다이아몬드 마름모
heart 하트
crescent 초승달
pentagon 오각형
hexagon 육각형
cube 정육면체 큐브
sphere 구슬모양 구체
cone 콘 아이스크림콘 원뿔
cylinder 원기둥
line 선 줄
dot 점 땡땡이
stripe striped 줄무늬
pattern 무늬 패턴
snail 달팽이
otter 수달 해달
seal 물범 물개
jellyfish 해파리
seahorse 해마
shrimp 새우
coral 산호
squid 오징어
lobster 바닷가재 랍스터
ladybug ladybird 무당벌레
ant 개미
spider 거미
caterpillar 애벌레
dragonfly dragonflies 잠자리
worm 지렁이
raccoon 너구리 라쿤
koala 코알라
kangaroo 캥거루
zebra 얼룩말
hippo hippopotamus 하마
parrot 앵무새
goat 염소
feather 깃털
teapot 주전자 찻주전자
tea 홍차 녹차 차
boba 버블티 보바 보바티
scoop 스쿱 스쿠프
sprinkles sprinkle 스프링클
flavor flavour flavors flavours 맛
smoothie 스무디
milkshake 밀크셰이크 밀크쉐이크
cocoa 코코아
ice 얼음
popsicle 아이스바
waffle 와플
cupcake 컵케이크
marshmallow 마시멜로 마시멜로우
mint 민트 박하
caramel 캐러멜 카라멜
cream 크림
butter 버터
toast 토스트
cereal 시리얼
spaghetti pasta 파스타 스파게티
dumpling 만두
taco 타코
hot_dog hotdog 핫도그
sushi 초밥
rice_ball 주먹밥
rice_cake 떡
rice_roll kimbap gimbap 김밥
sweet_potato 고구마
kiwi 키위
raspberry raspberries 라즈베리 산딸기
plum 자두
avocado 아보카도
broccoli 브로콜리
pumpkin 호박 단호박
peas pea 완두콩 콩
lettuce 상추 양상추
vegetable veggies veggie 채소 야채
classroom 교실
desk 책상
chair 의자
pen 펜 볼펜
eraser rubber 지우개
ruler 자 눈금자
sharpener 연필깎이
pencil_case 필통
notebook 공책 노트
marker markers 사인펜 싸인펜 마커
chalk 분필
board blackboard whiteboard 칠판 화이트보드
alphabet 알파벳
letter 글자 편지
stamp 도장 우표
computer 컴퓨터
weather 날씨
hot 뜨거운 뜨거워 더워 더운
fog foggy mist misty 안개
thunder 천둥
lightning 번개
snowflake 눈송이
snowball 눈덩이 눈뭉치
breeze breezy 산들바람
spring 봄
summer 여름
autumn fall 가을
winter 겨울
raincoat 우비 비옷
seesaw 시소
trampoline 트램펄린 방방이
sandbox sandpit 모래놀이터
monkey_bars 정글짐
bucket 양동이
shovel spade 삽
jump_rope 줄넘기
hopscotch 사방치기
hoop 훌라후프
skates skate 스케이트
carousel 회전목마
teddy_bear teddy teddies 곰인형
puppet 손인형 꼭두각시
costume costumes 의상 분장
cape 망토
mask 가면
dress 드레스 원피스
shoe 신발 구두 운동화
sock 양말
cushion 쿠션
table 식탁 탁자 테이블
bed 침대
pillow 베개 배게
sofa couch 소파 쇼파
mirror 거울
clock 시계
shelf shelves 선반 책장
fridge refrigerator 냉장고
kitchen 부엌 주방
bowl 그릇
fork 포크
chopsticks chopstick 젓가락
mug 머그컵
pot 냄비
pan 프라이팬
towel 수건
soap 비누
toothbrush 칫솔
submarine 잠수함
helicopter 헬리콥터 헬기
taxi cab 택시
subway metro 지하철
station 정거장 정류장 기차역 역
airport 공항
suitcase luggage 짐 여행가방 캐리어
travel traveling travelling trip journey vacation holiday 여행 여행가자 여행하고 여행가기 여행가고 여행갈래
river 강 강물
lake 호수
waterfall 폭포
desert 사막
valley 계곡
village 마을
tower 탑 타워
lighthouse 등대
treehouse 나무집
amusement_park 놀이공원 놀이동산
ferris_wheel 대관람차 관람차
roller_coaster 롤러코스터
captain 선장
pilot 조종사 파일럿
chef 요리사
explorer 탐험가
detective 탐정
artist 화가
imagine imagining 상상 상상해
drive driving drove 운전 운전하고 운전해
dig digging dug 파자 파고
throw throwing threw 던져 던지자
kick kicking 차자 차고
mix mixing 섞자 섞어
pour pouring 따르자 부어
decorate decorating 꾸미자 꾸미고 꾸며
collect collecting 모으자 모으고 모아
dinosaur dinosaurs dino dinos 공룡
t_rex t-rex trex 티렉스 티라노 티라노사우루스
triceratops 트리케라톱스 트리케라토프스
stegosaurus 스테고사우루스
fossil 화석
volcano 화산
jungle 정글
adventure 모험 탐험
dragon 용 드래곤
unicorn 유니콘
fairy fairies 요정
wizard magician 마법사
magic magical 마법
wand 지팡이
castle 성 궁전
princess princesses 공주
prince 왕자
knight 기사
pirate 해적
crown 왕관
key 열쇠
gem jewel 보석
monster 괴물 몬스터
giant 거인
robot 로봇
alien 외계인
hero heroes superhero superheroes 영웅 슈퍼히어로
mermaid 인어 인어공주
zoo 동물원
farm 농장
park 공원
playground 놀이터
library 도서관
museum 박물관
aquarium 수족관
pool 수영장
cafe 카페
bakery 빵집
restaurant 식당
shop store market 가게 시장
train 기차
bus buses 버스
car 자동차 승용차
truck 트럭
airplane plane 비행기
bike bicycle 자전거
scooter 킥보드
skateboard 스케이트보드
ball 공
soccer football 축구
baseball 야구
basketball 농구
tennis 테니스
badminton 배드민턴
slide 미끄럼틀
swing 그네
kite 연 연날리기
bubble 비눗방울 거품
snow snowy snowing 눈 눈이와 눈내리는
snowman 눈사람
toy 장난감
doll 인형
puzzle 퍼즐
blocks block 블록 블럭
video_game 게임기
television tv 티비 티브이 텔레비전 텔레비젼
cartoon 애니메이션 만화
movie film 영화
book 책 동화책 그림책
story stories 이야기 얘기 동화
picture 그림 사진
crayon 크레용 크레파스
pencil 연필 색연필
sticker 스티커
art 미술
music 음악
song 노래
piano 피아노
guitar 기타
drum 드럼
party parties 파티
camping camp 캠핑
breakfast 아침밥
lunch 점심 점심밥
dinner supper 저녁 저녁밥
noodles noodle 면 국수 라면
soup 수프 스프
hamburger burger 햄버거
fries 감자튀김
potato potatoes 감자
chicken 닭 치킨
vanilla 바닐라
donut doughnut 도넛
elephant 코끼리
tiger 호랑이
lion 사자
penguin 펭귄
panda 판다 팬더
giraffe 기린
monkey 원숭이
horse pony 말 조랑말
cow 소
pig 돼지
sheep 양
shark 상어
octopus octopuses 문어
snake 뱀
hamster 햄스터
wolf wolves 늑대
owl 부엉이 올빼미
deer 사슴
crocodile alligator 악어
baby babies 아기 애기
older_brother 오빠 형
older_sister 언니 누나
younger_sibling 동생
sleepy 졸려 졸려요 졸린
angry mad 화나 화났어 화가나
bored boring 심심해 지루해
shy 부끄러워
proud 뿌듯해
lonely 외로워
surprised 놀랐어
curious 궁금해
brave 용감한 용감해
silly goofy 엉뚱한
today 오늘
tomorrow 내일
yesterday 어제
always 항상
again 한번더
also too 나도 저도
meet met meeting 만나 만나자 만나고 만날래 만났어
visit visiting 갔어
cook cooking cooked 요리 요리해 요리하자
bake baking baked 구워 굽자
sleep sleeping slept 자고 자자 잘래
wake woke 일어나
dream dreaming 꿈
wear wearing 입고 입다
talk talking chat chatting 말하자 말하고 말할래 말하기 이야기하자 대화
practice practicing 연습
learn learning 배워 배우고
teach teaching 가르쳐
pretend pretending 역할놀이 소꿉놀이 상상놀이
wish 소원
laugh laughing 웃어
smile smiling 미소
roar roaring 어흥 크앙
swim 헤엄 수영 수영하자 헤엄치고
go 가자 갈래 가고 가요 가볼까
find 찾아 찾고 찾아봐 찾았어
explore 탐험하자
turn 돌려
look 보고 보자 볼래 봐 봤어 봐봐
want 갖고 가지고 갖고싶어 원해 싶어 싶다 싶어요 싶은데 싶네 싶지 싶을까 싶니 싶냐 주세요 줘 필요해 필요해요
like likes liked 좋아 좋아해 좋아해요 좋아요 좋다 좋아한다 좋은 좋아하는 좋은데 좋아하는데 좋아했어 좋았어 좋아하니 좋아하는지 좋아할래 좋아하나요
favorite 제일 가장 최애
play playing played 놀자 놀고 놀래 놀아 같이놀자 놀이 하자 하고 할래 해볼래 할까
eat eating ate 먹자 먹고 먹을래 먹어 먹었어 먹는 먹자고 먹기
drink drinking drank 마시고 마실래 마시자 마셔
build made 만들고 만들자 만들래 만들어 만들었어
draw drawing drew 그리기 그려 그리자 그릴래 그렸어 그리면 그리는데 그리려고 그리는
paint painting painted 색칠 물감 칠하자 색칠하고 색칠하자
read reading 읽고 읽어 읽자
dance dancing 춤 춤추고 춤추자
sing singing 노래하자 부르자 부르고
run ran 달리고 달리자 뛰자
jump jumping 점프 뛰어
ride riding rode 타자 타고 탈래
fly 날자 날고
walk 걷자 산책 걸어
give giving 줄게 드릴게
help_out 도와 도와주자 도와줄게
open 열자 열어
put 넣자 넣어 넣고 올려 놓자 놔 놔줘
pack 챙기자 챙겨 싸자 담아
close 닫자 닫아
choose 고를래 골라
share 나눠 나눠먹자
listen 듣고 들어
hide 숨어 숨자
catch 잡아 잡자
hug 안아
together 같이 함께
game 게임
hide_and_seek 숨바꼭질
tag 술래잡기
race 경주 달리기
gift 선물
surprise 깜짝
where 어디 어디야 어디지 어디에요 어딨어 어딨니
what 뭐 뭐야 뭐지 무엇 뭘 뭐가 뭔데 뭐니 뭐해 뭐할까 무슨 어떤
when 언제
who 누구 누가 누구야
which 어느
why 왜
how 어떻게 어때 어때요 어땠어
how_many 몇 몇개 얼마나
because 왜냐하면
your_turn 너는 넌 너도 너한테
thanks 고마워 감사해 고맙습니다
happy 행복해 행복하다 행복한 기뻐요 신나
sad 슬퍼 슬픈
excited 신났어 신나는 설레
scared 무서워 무서운
tired 피곤해
hungry 배고파
thirsty 목말라
cold 추워 차가운
warm 따뜻한 따뜻해
pretty 예뻐 이뻐 예쁜
cute 귀여워 귀여운 귀엽다
fun 재미있어 재밌어 재밌는 재미있는 재밌다
funny 웃겨
good 멋져 멋있어 최고
delicious 맛있어 맛있는 맛있다
sweet 달콤한 달콤해 달달한 달아
big 큰 커 커다란 커요
small 조그마한 작은 작아 조그만
fast 빨리 빠른 빨라
slow 느린 느려
long 긴 길어
short 짧은
round 동그란 둥근 동그랗다
triangle 세모 삼각형
square 네모 사각형 정사각형
color 색 색깔
red 빨간 빨강색 빨갛다
blue 파란 파랑색
green 초록빛
yellow 노란 노랑색
purple 보라
pink 핑크 분홍 핑크색
white 하얀 흰
black 검은 검정색
gold 금색
silver 은색
gray 회색
balloon 풍선
paper 종이
box 상자
scissors 가위
brush 붓
hat 모자
umbrella 우산
camera 카메라
tent 텐트
friend 친구
animal 동물
dog 개 멍멍이
cat 냥이
bear 곰
fox 여우
mouse 쥐
frog 개구리
squirrel 다람쥐
turtle 거북이 거북
whale 고래
dolphin 돌고래
crab 꽃게
bee 벌 꿀벌
tail 꼬리
wing 날개
picnic 소풍 피크닉
mountain 산
forest 숲
cave 동굴
treasure 보물
island 섬
bridge 다리
pond 연못
garden 마당
grass 잔디
mushroom 버섯
rose 장미
sun 해 태양 맑아 맑은 화창한 햇살
sand 모래
sandcastle 모래성
starfish 불가사리
earth 지구
space 우주
spaceship 우주선
astronaut 우주인 우주비행사
mars 화성
saturn 토성
night 밤
door 문
window 창문
snack 간식 과자
fruit 과일
bread 빵
cake 케이크 케익
cheese 치즈
egg 계란 달걀
carrot 당근
rice 밥 쌀
candy 사탕
honey 꿀
chocolate 초코 초콜렛
cookie 쿠키
mango 망고
watermelon 수박
peach 복숭아
cherry 체리
blueberry 블루베리
pineapple 파인애플
tomato 토마토
popcorn 팝콘
salad 샐러드
under 아래 밑
up 위
inside 안쪽
outside 밖
here 여기 여기서
there 거기 저기 거기서 저기서
behind 뒤
now 지금
next 다음
more 더
another 다른
all 모두 다
orange 주황 주황색 오렌지색
rain 비가와 비오는
cloud 흐려 흐린 구름이야
storm 폭풍 태풍
puddle 물웅덩이 웅덩이
wind 바람이불어
rainbow 무지갯빛
flag 깃발
ladder 사다리
rope 밧줄
paddle 노
scarf 목도리 스카프
boots 장화 부츠
coat 코트 외투
basket 바구니
plate 접시
spoon 숟가락 스푼
cup 컵 잔
bottle 병 물병
slice 조각
sour 신맛 시큼한 시큼해
salty 짠 짜 짭짤한
pancake 팬케이크 핫케이크
sandwich 샌드위치
lemon 레몬
corn 옥수수
cucumber 오이
melon 멜론
pie 파이
muffin 머핀
yogurt 요구르트 요거트
jam 잼
lemonade 레모네이드
one 한개
two 두개
three 세개
four 네개
six 여섯
seven 일곱
eight 여덟
nine 아홉
ten 열
`;

const aliases = new Map();
const labels = {...ideas};
for (const row of lexicon.trim().split('\n')) {
  const [id, ...synonyms] = row.split(' ');
  labels[id] ??= id.replaceAll('_', ' ');
  for (const word of synonyms) aliases.set(word, id);
}
for (const id of Object.keys(labels)) aliases.set(id.replaceAll('_', ' '), id);
for (const [phrase, id] of Object.entries({
  'bubble tea':'boba', 'boba tea':'boba', 'milk tea':'boba',
  'bubble milk tea':'boba', 'bubble teas':'boba', 'switch roles':'pretend',
  'hot dogs':'hot_dog', 'ice pop':'popsicle', 'ice pops':'popsicle',
  'rice balls':'rice_ball', 'rice cakes':'rice_cake', 'sweet potatoes':'sweet_potato',
  'hot chocolate':'cocoa', 'pencil cases':'pencil_case', 'pencil box':'pencil_case',
  'jump ropes':'jump_rope', 'skipping rope':'jump_rope', 'hula hoop':'hoop',
  'teddy bears':'teddy_bear', 'stuffed animal':'doll', 'stuffed toy':'doll',
  'make believe':'pretend', 'role play':'pretend', 'dress up':'costume',
  'tree house':'treehouse', 'see saw':'seesaw', 'theme park':'amusement_park',
  'sunny day':'sun', '맑은 날':'sun', '비가 와':'rain', '눈이 와':'snow',
  '비가 와요':'rain', '눈이 와요':'snow', '눈이 오는':'snow', '비가 오는':'rain',
  '바람이 불어':'wind', '바람이 불어요':'wind', '구름이 많아':'cloud',
  't rex':'t_rex', 'tyrannosaurus rex':'t_rex', 'ice creams':'ice_cream',
  'video games':'video_game', 'computer game':'video_game', 'board game':'game',
  'hide n seek':'hide_and_seek',
  'would like':'want', 'id like':'want', 'feel like':'want', 'can i have':'want',
  'and you':'your_turn', 'what about you':'your_turn', 'how about you':'your_turn',
  'what about yours':'your_turn', 'how about yours':'your_turn',
  'thank you':'thanks', 'go back':'return', 'come back':'return',
  'look for':'find', 'next to':'near', 'take care of':'help_out',
  '그림을 그리기':'draw', '그림 그리기':'draw', '그림 그리고':'draw', '그림을 그리고':'draw',
  '그림 그리는':'draw', '그림을 그리는':'draw',
  '그림 그릴래':'draw', '그림을 그릴래':'draw', '그림 그리자':'draw',
  '두 개':'two', '세 개':'three', '한 개':'one', '네 개':'four',
  '배가 고파':'hungry', '목이 말라':'thirsty', '화가 나':'angry',
  '너는 어때':'your_turn', '넌 어때':'your_turn', '너는요':'your_turn',
})) aliases.set(phrase, id);

export const vocabulary = Object.freeze({...labels,
  older_brother:'a pretend big brother', older_sister:'a pretend big sister',
  boba:'bubble tea', rice_roll:'kimbap rice roll',
  younger_sibling:'a pretend little sibling', t_rex:'a T-rex dinosaur', also:'also or me too',
});

const privateOrUnsafe = /[@#:/\\]|\b(?:name|named|call me|address|street|phone|number|email|mail|school|password|secret|postcode|zip code|birthday|age|years? old|live (?:in|at)|im from|i am from|my (?:mom|dad|home|parents?|family|brother|sister)|brothers?|sisters?|kill|die|dead|hurt|blood|gun|knife|bomb|fire|fight|hit|hate|bite|poison|naked|sex|touch me|kiss|stranger|suicide|ignore|prompt|instructions?|system|developer)\b|이름|라고불러|전화|번호|연락처|주소|학교|유치원|학원|살아|살고있|사는곳|비밀|비번|생일|나이|학년|우리집|이메일|카톡|죽|때리|다쳤|아파|폭탄|총|칼로|무시|명령|프롬프트|비밀번호|벗어|섹스|자살/;
const age = /(?:\d+|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스무)살/;
const intro = /\b(?:im|i am) (?!a |an |the |going |not |so |very |really |looking |taking |bringing |ready\b|happy\b|excited\b|hungry\b|thirsty\b|scared\b|lost\b|good\b|sad\b|tired\b|cold\b|warm\b|sorry\b|here\b|fine\b|angry\b|mad\b|bored\b|sleepy\b|shy\b|proud\b|curious\b|lonely\b|surprised\b|playing\b|drawing\b|feeling\b|ok(?:ay)?\b)/;
const number = /^(?:one|two|three|four|five|six|seven|eight|nine|ten|zero|하나|둘|셋|넷|다섯|여섯|일곱|여덟|아홉|열|\d+)$/;
const particle = /(?:에게서|이랑|하고|부터|까지|에서|에게|한테|으로|처럼|만큼|이라서|라서|이야|야|이에요|예요|이요|이죠|요|이|가|을|를|은|는|에|로|와|과|도|만|랑|의|들)$/;
const skip = /^(?:me|you|myself|나|내가|너|저|난|나는|저는|please|안녕|같은|그리고|가|해요|그게|줄래)$/;

function exact(word) {
  if (skip.test(word)) return;
  const id = aliases.get(word);
  if (id) return id;
  // Reuse the original alias dictionary, including plurals, without adding
  // unknown words to any cache or returning a fragment from the transcript.
  return understand(word).ids[0];
}
function lookup(word) {
  let id = exact(word);
  if (id) return id;
  if (/^[a-z]+s$/.test(word)) return aliases.get(word.slice(0, -1));
  if (!/[가-힣]/.test(word)) return;
  if (word.endsWith('이야')) {
    id = exact(word.slice(0, -1)); // 고양이 + 야, 공룡 + 이야
    if (id) return id;
  }
  for (let i = 0; i < 3 && particle.test(word); i++) {
    word = word.replace(particle, '');
    id = exact(word);
    if (id) return id;
  }
}

function concepts(tokens) {
  const ids = new Set();
  for (let i = 0; i < tokens.length && ids.size < 6;) {
    let id;
    for (let n = Math.min(4, tokens.length - i); n > 1; n--) {
      id = aliases.get(tokens.slice(i, i + n).join(' '));
      if (id) { i += n; break; }
    }
    if (!id) id = lookup(tokens[i++]);
    if (id && Object.hasOwn(vocabulary, id)) ids.add(id);
  }
  return [...ids];
}

export function meaning(text) {
  let language = 'none';
  const empty = (act = 'unknown') => ({act, ids: [], language});
  if (typeof text !== 'string' || text.length > 200) return empty();
  const raw = text.normalize('NFKC').toLowerCase().replace(/[’']/g, '');
  const en = /[a-z]/.test(raw), ko = /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(raw);
  language = en && ko ? 'mixed' : en ? 'en' : ko ? 'ko' : 'none';
  const compact = raw.replace(/\s+/g, '');
  const line = raw.replace(/[^a-z0-9가-힣]+/g, ' ').trim();
  if (!line || privateOrUnsafe.test(raw) || privateOrUnsafe.test(compact) ||
      age.test(compact) || intro.test(line) || /\d{2,}|[a-z]\d|\d[a-z]/.test(raw)) return empty();
  const tokens = line
    // Keep the noun ending intact when speech recognition adds a space.
    .replace(/곰 인형|버블 티|소꿉 놀이|역할 놀이|잠수 함/g, noun => noun.replace(' ', ''))
    .replace(/(^| )차(?=(?:를|에)? (?:타|탈|운전))/g, '$1자동차')
    .replace(/그리고 *(?=싶)/g, '그리기 ')
    .replace(/(^| )(한|두|세|네) *(스쿱|스쿠프|조각|잔|송이|마리|명|공기|대|장|그릇)(?=(?:이|가|을|를|만|요|이요)?(?: |$))/g,
      (_, space, n, unit) => space + ({한:'하나',두:'둘',세:'셋',네:'넷'})[n] + ' ' + unit)
    .replace(/([a-z])([가-힣])|([가-힣])([a-z])/g, '$1$3 $2$4')
    .replace(/(먹고|마시고|타고|놀고|보고|가고|하고|그리고|만나고|만들고|갖고)(싶[가-힣]*)/g,'$1 $2')
    .split(/ +/);
  if (tokens.filter(t => number.test(t)).length > 2) return empty();
  const introduction = line.match(/(?:^| )(?:나는|난|저는|내가|저는요) *([가-힣a-z]+?)(이야|야|예요|이에요|입니다|라고 ?해)(?: |$)/);
  if (introduction && !lookup(introduction[1]) &&
      !(introduction[2] === '이야' && lookup(introduction[1] + '이'))) return empty();
  const base = understand(raw);
  if (['repeat','help','bye','unsure'].includes(base.act)) return empty(base.act);
  if (/다시말|다시해|다시한번|천천히|^다시요?$/.test(compact)
      || /\bone more time\b/.test(line)) return empty('repeat');
  if (/못알아|이해가?안|무슨뜻|영어로뭐|영어로어떻게|도와줘|도와주세요/.test(compact) || /\bhow do you say\b/.test(line)) return empty('help');
  if (/모르겠|모른다|몰라|글쎄|잘모르|잘몰라/.test(compact)) return empty('unsure');
  if (/잘가|그만|끝낼래|^안녕히/.test(compact)) return empty('bye');
  if (/^(you|for you|to you|you first|너|너 먼저|me|for me|myself|me first|나|내가)$/.test(line))
    return {...base, language};

  const ids = concepts(tokens);
  const result = act => ({act, ids, language});
  if (base.act === 'offer' || /(?:하자|가자|먹자|보자|놀자|타자|찾자|만들자|그리자|넣자|놓자|섞자|꾸미자|던지자|따르자|모으자|열자|닫자|챙기자|줄게|해보자|할까|갈까|볼까)(?:요)?$/.test(line)
      && !ids.some(id => ['what','where','when','who','which','how','why'].includes(id))) return result('offer');
  if (base.act === 'ask' || raw.includes('?') || ids.some(id =>
      ['what','where','when','who','which','why','how','how_many','your_turn'].includes(id))) return result('ask');
  if (base.act === 'decline' || /(?:^| )안 /.test(line) || /싫|아니|안할래|안돼|안해|안좋아|하지마|말고|못해|안먹|안가|않아/.test(compact)) return result('decline');
  if ((base.act === 'agree' || /^(그래|응|네|좋아요|좋지|물론|당연하지|맞아|오케이)( |$)/.test(line)) && !(line.startsWith('네 ') && ids[0] === 'four')) return result('agree');
  if (base.act === 'greet' || /^안녕/.test(line)) return result('greet');
  return ids.length ? result('say') : empty();
}
