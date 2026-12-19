// Four early English play pathways. The renderer shuffles choices, not the authored answer key.
export default [
  {
    id: 'en-sound',
    title: '소리 탐정',
    future: ['소리와 철자를 연결해 낱말 읽기', '어구와 문장을 끊어 읽기', '강세와 억양으로 뜻 짐작하기', '발표에서 강조할 말과 말투 고르기'],
    nodes: [
      {
        title: '첫소리에 귀 쫑긋',
        items: [
          {q: '두 낱말의 첫소리를 비교하세요.', spoken: '모모가 말한 두 낱말의 첫소리를 비교하세요.', text:'Moon. Milk.', choices:['첫소리가 같아','첫소리가 달라'], hint:'두 낱말을 시작할 때 입술을 붙여 봐.', why:'moon과 milk는 모두 입술을 붙여 내는 소리로 시작해.'},
          {q: '두 낱말은 첫소리가 같나요?', spoken: '토리가 고른 두 말은 첫소리가 같을까요?', text:'Fish. Sun.', choices:['첫소리가 달라','첫소리가 같아'], hint:'첫 낱말을 말할 때만 아랫입술에 윗니가 닿아.', why:'fish는 입술과 이 사이로, sun은 이 사이로 바람을 내보내.'},
          {q:'첫소리가 다른 낱말은 몇 번째인가요?', text:'Bear. Ball. Moon.', choices:['세 번째','첫 번째','두 번째'], hint:'입술을 톡 떼는 소리 두 개가 이웃해 있어.', why:'bear와 ball은 입술을 톡 떼고, moon은 입술을 붙인 채 울려.'},
          {q: '세 낱말 중 첫소리가 다른 낱말은 몇 번째인가요?', spoken: '보리의 암호에서 첫소리가 다른 낱말은 몇 번째인가요?', text:'Sun. Moon. Sock.', choices:['두 번째','세 번째','첫 번째'], hint:'바람이 새는 듯한 소리가 두 번 들려.', why:'sun과 sock은 같은 소리로 시작해. 가운데 moon만 달라.'}
        ]
      },
      {
        title: '소리와 첫 글자',
        items: [
          {q: 'moon의 첫 글자를 대문자로 고르세요.', spoken: '달을 영어로 쓰면 첫 글자를 고르세요.', text:'moon', choices:['M','N','B'], hint:'두 개의 산봉우리가 나란히 있는 모양을 찾아봐.', why:'moon의 첫 글자는 m이야. 대문자로는 M이야.'},
          {q: 'Book의 첫 글자를 소문자로 고르세요.', spoken: '토리의 책에 찍을 첫 글자의 소문자를 고르세요.', text:'Book', choices:['b','d','p'], hint:'긴 기둥이 위로 올라가고 둥근 배가 오른쪽에 있어.', why:'Book은 B로 시작해. B의 소문자는 b야.'},
          {q: 'fox와 첫소리가 같은 낱말을 두 개 고르세요.', spoken: 'fox와 첫소리가 같은 낱말 두 개를 고르세요.', text:'Fox', choices:['fan','fish','sun','box'], pick:2, hint:'끝소리가 비슷해도 맨 앞에서 나는 바람 소리를 들어 봐.', why:'fan과 fish는 fox처럼 f로 시작해. box는 끝부분만 닮았어.'},
          {q: '두 낱말의 첫 글자에 알맞은 소문자를 고르세요.', spoken: '두 낱말의 첫 글자를 소문자로 바꾸세요.', text:'Sun. Sock.', choices:['s','c','z'], hint:'두 낱말의 첫 글자는 뱀이 구불구불 가는 모양이야.', why:'Sun과 Sock은 S로 시작해. 대문자 S와 소문자 s는 모양이 닮았어.'}
        ]
      },
      {
        title: '끝이 닮은 말놀이',
        items: [
          {q: 'cat과 모음부터 끝까지 같은 소리가 나는 낱말을 고르세요.', spoken: '모모가 부른 말과 끝부분이 똑같이 들리는 말을 고르세요.', text:'cat', choices:['hat','cup','car'], hint:'맨 앞소리만 바꾸고 나머지는 그대로 남겨 봐.', why:'cat과 hat은 앞소리가 달라도 뒤의 at이 똑같이 들려.'},
          {q:'모음부터 끝까지 같은 소리가 나는 말을 고르세요.', text:'Pig, wig, ...', choices:['big','pin','bag'], hint:'마지막 글자 하나보다 그 앞의 모음까지 들어 봐.', why:'pig, wig, big은 모두 ig로 끝나. bag은 모음이 달라.'},
          {q: 'light와 모음부터 끝까지 소리가 같은 낱말을 두 개 고르세요.', spoken: '들은 말과 끝소리가 비슷한 두 낱말을 고르세요.', text:'light', choices: ['night', 'right', 'leaf', 'lake'], pick:2, hint:'처음에 나는 소리만 달라지는 두 낱말을 찾아봐.', why:'light, night, right는 ight의 소리가 같아.'},
          {q: '끝부분의 소리가 다른 낱말을 고르세요.', spoken: '셋 중 끝부분의 소리가 혼자 다른 낱말을 고르세요.', text:'Cake. Lake. Cat.', choices:['cat','lake','cake'], hint:'같은 글자로 시작하는 말에 속지 말고 끝까지 들어 봐.', why:'cake와 lake는 ake로 끝나고, cat은 at으로 끝나.'}
        ]
      }
    ]
  },
  {
    id: 'en-words',
    title: '낱말 보물창고',
    future: ['친숙한 낱말과 그림 연결하기', '관련 낱말을 묶어 대상 묘사하기', '문맥으로 낱말 뜻 추론하기', '글의 주제와 어휘의 관계 파악하기'],
    nodes: [
      {
        title: '듣고 그림 찾기',
        items: [
          {q: '영어를 듣고 그림을 고르세요.', text:'A star.', choices:['@star','@moon'], hint:'밤하늘에서 반짝이는 뾰족한 모양을 찾아봐.', why:'star는 별이야. 초승달은 moon이라고 해.'},
          {q: '토리가 부른 동물을 고르세요.', spoken: '토리가 누구를 부르고 있을까요?', text:'A cat.', choices:['@cat','@bunny','@owl'], hint:'야옹 하고 대답할 친구야.', why:'cat은 고양이야. 마을의 모모도 고양이지.'},
          {q: '꽃밭에서 말한 친구를 고르세요.', spoken: '꽃밭에서 들린 이 친구의 목소리를 따라가세요.', text:'I am a butterfly.', choices:['@butterfly','@flower','@leaf'], hint:'꽃과 잎 사이를 날아다닐 수 있어.', why:'butterfly는 나비야. 꽃은 flower, 잎은 leaf야.'},
          {q: '모모의 가방에 든 물건을 고르세요.', spoken: '모모의 가방에 무엇이 들어 있을까요?', text:'A book.', choices:['@book','@letter','@clock'], hint:'여러 장의 종이를 넘기며 이야기를 읽어.', why:'book은 책이야. 소식을 적어 보내는 편지는 letter야.'}
        ]
      },
      {
        title: '낱말끼리 모이기',
        items: [
          {q: '영어 낱말에 알맞은 그림을 고르세요.', spoken: '영어를 듣고 그림을 고르세요.', text:'An animal.', choices: ['@bear', '@tree', '@flower'], hint:'숨을 쉬고 먹이를 찾아 걸어 다니는 친구야.', why:'animal은 동물이야. 곰인 bear가 이 수첩에 들어가.'},
          {q: '부탁한 것에 맞는 그림을 두 개 고르세요.', spoken: '영어를 듣고 그림을 고르세요.', text:'Fruit, please.', choices:['@strawberry','@cherry','@flower','@leaf'], pick:2, hint:'케이크 위에 올릴 달콤한 열매를 찾아봐.', why:'fruit는 과일이야. 딸기와 체리는 둘 다 과일이지.'},
          {q: '영어 표현에 맞는 동물을 두 마리 고르세요.', spoken: '영어를 듣고 그림을 고르세요.', text:'Two birds.', choices:['@owl','@penguin','@butterfly','@whale'], pick:2, hint:'날 수 있는지보다 부리와 깃털이 있는지 생각해 봐.', why:'bird는 새야. 부엉이와 펭귄은 새고, 나비는 곤충이야.'},
          {q: '영어를 듣고 알맞은 그림을 두 개 고르세요.', spoken: '영어를 듣고 그림을 고르세요.', text:'Two plants.', choices:['@tree','@flower','@fox','@book'], pick:2, hint:'뿌리를 내리고 물을 마시며 자라는 것을 찾아봐.', why:'plant는 식물이야. 나무와 꽃은 모두 식물이야.'}
        ]
      },
      {
        title: '두 단서로 추리하기',
        items: [
          {q: '눈밭을 지나간 동물을 고르세요.', spoken: '눈밭에 발자국이 남았습니다. 누가 지나갔을까요?', text:'I am a bird. I can swim, but I cannot fly.', choices:['@penguin','@owl','@whale'], hint:'새라는 단서와 날지 못한다는 단서를 함께 써 봐.', why:'새이면서 수영하고 날지 못하는 친구는 펭귄이야.'},
          {q: '밤에 숲에서 우는 동물을 고르세요.', spoken: '밤숲에서 말한 친구는 누구인가요?', text:'I have wings. I hoot at night.', choices:['@owl','@butterfly','@fox'], hint:'wings는 날개야. 밤에 부엉부엉 우는 친구를 찾아봐.', why:'부엉이는 날개가 있고 밤에 부엉부엉 울어. 나비는 그렇게 울지 않아.'},
          {q: '두 단서에 모두 맞는 물건을 고르세요.', spoken: '마법사가 잃어버린 물건을 두 단서로 찾으세요.', text:'I have hands but no fingers. I tell you the time.', choices:['@clock','@book','@crown'], hint:'여기서 hands는 빙글빙글 도는 바늘을 뜻할 수도 있어.', why:'시계에는 손가락 대신 시곗바늘이 있어. time은 시간이야.'},
          {q:'두 가지 설명에 모두 맞는 과일을 고르세요.', text:'I am red. I have tiny dots on the outside.', choices:['@strawberry','@cherry','@flower'], hint:'outside는 바깥쪽이야. 과일의 겉을 살펴봐.', why:'dots는 작은 점들이야. 딸기 겉에는 점처럼 보이는 알갱이가 콕콕 박혀 있어.'}
        ]
      }
    ]
  },
  {
    id: 'en-action',
    title: '마법 주문 따라가기',
    future: ['짧은 안내 듣고 행동하기', '장소와 순서를 나타내는 지시 이해하기', '절차와 조건이 있는 설명 따라가기', '복합 지시를 요약해 전달하기'],
    nodes: [
      {
        title: '듣고 몸으로 해 보기',
        items: [
          {q: '영어를 듣고 알맞은 동작을 고르세요.', spoken: '토리의 주문을 듣고 해 볼 동작을 고르세요.', text:'Clap your hands.', choices:['손뼉 치기','발 구르기'], hint:'손 두 개를 마주 대면 어떤 소리가 날까?', why:'clap your hands는 손뼉을 치라는 말이야. 짝짝 해 볼까?'},
          {q: '보리가 짚으라고 한 곳을 고르세요.', spoken: '보리의 주문이 들리면 어디를 짚어야 할까요?', text:'Touch your nose.', choices:['코','귀','입'], hint:'꽃향기를 맡을 때 쓰는 곳을 찾아봐.', why:'touch는 만져 보라는 말이고 nose는 코야. 코를 톡 짚어 봐.'},
          {q: '펼쳐 놓은 책을 어떻게 하라고 했나요?', spoken: '인형이 책을 펼쳐 놓았습니다. 모모는 무엇을 부탁했나요?', text:'Close the book.', choices:['책 덮기','책 펼치기','책 건네기'], hint:'책 표지가 다시 보이게 하려면 어떻게 할까?', why:'close는 닫는 거야. close the book은 책을 덮어 달라는 말이야.'},
          {q:'영어를 듣고 토리가 해야 할 동작을 고르세요.', text:'Stand up.', choices:['일어서기','앉기','손 흔들기'], hint:'의자에서 몸을 위로 쭉 펴 봐.', why:'stand up은 일어서라는 말이야. 앉으라는 말은 sit down이야.'}
        ]
      },
      {
        title: '어디에 숨었을까',
        items: [
          {q: '고양이 모모가 있는 위치를 고르세요.', spoken: '모모를 찾으려면 상자의 어느 쪽을 살펴봐야 하나요?', text:'The cat is in the box.', choices:['상자 안','상자 위','상자 옆'], hint:'뚜껑을 열어야 보이는 곳이야.', why:'in the box는 상자 안이야. 모모가 쏙 들어가 있네.'},
          {q: '편지가 있는 곳을 고르세요.', spoken: '다람쥐가 숨긴 편지는 어디 있을까요?', text:'The letter is under the book.', choices:['책 아래','책 위','책 속'], hint:'책을 번쩍 들어 올리면 보이는 곳이야.', why:'under는 아래라는 뜻이야. 책 아래에 편지가 있어.'},
          {q: '책 위에 있는 물건을 고르세요.', spoken: '시계, 책, 왕관 중 책이 받치고 있는 물건을 고르세요.', text:'The clock is on the book. The crown is on the floor.', choices:['@clock','@crown','@book'], hint:'on 다음에 책이 오는 쪽과 바닥이 오는 쪽을 구별해 봐.', why:'시계가 책 위에 있어. 왕관은 바닥에 있으니 책이 받치는 건 시계야.'},
          {q: '토끼 토리가 있는 곳을 고르세요.', spoken: '토리가 있는 곳을 찾으세요.', text:'The bunny is between the tree and the box.', choices:['나무와 상자 사이','상자 안','나무 위'], hint:'나무와 상자가 토리의 양쪽에 있어.', why:'between은 둘 사이를 가리켜. 토리는 나무와 상자 사이에 있어.'}
        ]
      },
      {
        title: '차례와 조건 맞추기',
        items: [
          {q: '동작을 들은 순서대로 놓으세요.', spoken: '토리의 마법 주문을 들은 순서대로 누르세요.', text:'Clap. Touch your nose. Wave.', order:['손뼉 치기','코 짚기','손 흔들기'], hint:'처음에는 소리가 나고, 마지막에는 손으로 인사해.', why:'clap은 손뼉 치기, touch your nose는 코 짚기, wave는 손 흔들기야.'},
          {q: '책으로 할 동작을 들은 순서대로 놓으세요.', spoken: '보리가 말한 순서대로 책 마법을 완성하세요.', text:'Pick up the book. Open it. Read it.', order:['책 집어 들기','책 펼치기','책 읽기'], hint:'처음 손에 든 물건을 it이라고 다시 불러.', why:'책을 집어 들고, 펼치고, 읽어. 두 번 나온 it은 모두 그 책이야.'},
          {q: '달이 보일 때 해야 하는 동작을 고르세요.', spoken: '상자를 열었더니 달이 나왔습니다. 어떤 동작을 해야 할까요?', text:'If you see a star, clap. If you see a moon, wave.', choices:['손 흔들기','손뼉 치기','둘 다 하기'], hint:'if는 어떤 일이 생길 때라는 뜻이야. 달이 나온 쪽만 들어 봐.', why:'moon은 달이고 wave는 손을 흔드는 거야. 별이 나와야 손뼉을 쳐.'},
          {q: '세 동작을 해야 하는 순서대로 놓으세요.', spoken: '시작과 끝이 적힌 쪽지입니다. 세 동작을 순서대로 누르세요.', text:'Wave last. Clap first. Jump in the middle.', order:['손뼉 치기','뛰어오르기','손 흔들기'], hint:'들은 차례와 할 차례가 달라. first와 last를 먼저 찾아봐.', why:'first는 처음, last는 마지막이야. 가운데는 jump가 들어가.'}
        ]
      }
    ]
  },
  {
    id:'en-story',
    title:'친구의 말과 이야기',
    future:['상황에 맞는 인사와 질문 주고받기','친숙한 이야기의 인물과 사건 파악하기','말하는 이의 의도와 사건의 원인 추론하기','인물의 관점과 숨은 뜻을 근거로 해석하기'],
    nodes:[
      {
        title:'마음을 듣는 인사',
        items:[
          {q: '이 인사는 언제 하나요?', spoken: '토리의 인사는 언제 하는 말인가요?',text:'Good morning!',choices:['아침에 만날 때','밤에 잠들 때'],hint:'해가 떠오르고 새 하루가 시작됐어.',why:'morning은 아침이야. 아침에 만나면 Good morning! 하고 인사해.'},
          {q: '공을 찾아 준 친구에게 모모가 전한 마음을 고르세요.', spoken: '모모에게 잃어버린 공을 찾아 주었습니다. 어떤 마음을 전한 걸까요?',text:'Thank you!',choices:['고마워','미안해','잘 자'],hint:'친구가 도와줬을 때 어떤 마음이 들까?',why:'Thank you!는 고맙다는 말이야. 모모가 네 도움을 기뻐하네.'},
          {q: '물을 쏟은 보리가 한 말의 뜻을 고르세요.', spoken: '보리가 물을 쏟았습니다. 보리는 무엇이라고 말했나요?',text:"I'm sorry.",choices:['미안해','반가워','괜찮아'],hint:'실수한 보리가 먼저 건네는 말이야.',why:"I'm sorry.는 미안하다는 뜻이야. 다음에는 같이 닦아 줄 수도 있지."},
          {q: '들은 인사말의 뜻을 고르세요.', spoken: '별빛 항구에서 들은 말은 어떤 인사인가요?',text:'See you tomorrow!',choices:['내일 만나','처음 만나 반가워','생일 축하해'],hint:'오늘 밤 자고 일어나면 언제가 될까?',why:'tomorrow는 내일이야. 내일 다시 만나자고 약속한 거야.'}
        ]
      },
      {
        title:'질문에 맞게 답하기',
        items:[
          {q: '이름을 묻는 말에 알맞은 대답을 고르세요.', spoken: '모모가 자기 이름을 말하려고 합니다. 어떤 대답이 맞나요?',text:"What's your name?",choices:["I'm Momo.","I'm six.","I'm happy."],hint:'name은 친구를 부를 때 쓰는 이름이야.',why:"이름을 물었으니 I'm Momo.라고 해. six는 나이, happy는 기분이야."},
          {q: '일곱 살인 토리의 대답으로 알맞은 것을 고르세요.', spoken: '일곱 살 토리가 이 질문에 답하려고 합니다. 어느 말이 맞나요?',text:'How old are you?',choices:["I'm seven.","I'm Tori.","I'm hungry."],hint:'생일 케이크에 꽂을 초의 개수를 생각해 봐.',why:"How old는 나이를 물어봐. 일곱 살이면 I'm seven.이라고 해."},
          {q: '빨간 공의 색깔을 알려 주는 대답을 고르세요.', spoken: '보리가 빨간 공을 찾고 있습니다. 색깔을 알려 주는 대답을 고르세요.',text:'What color is the ball?',choices:["It's red.","It's big.","It's here."],hint:'color를 물으면 크기나 위치가 아닌 색 이름이 필요해.',why:'red는 빨간색, big은 크다는 말, here는 여기라는 뜻이야.'},
          {q:'고양이의 위치를 알려 주는 대답을 고르세요.',text:'Where is the cat?',choices:['In the box.','A black cat.','Two cats.'],hint:'where는 어디에 있는지 물을 때 쓰는 말이야.',why:'In the box.는 상자 안에 있다는 뜻이야. 색이나 수를 말한 건 아니야.'}
        ]
      },
      {
        title:'짧은 이야기의 단서',
        items:[
          {q: '지금 책을 가지고 있는 친구는 누구인가요?', spoken: '처음에는 토리가 갖고 있었습니다. 지금 책은 누구에게 있나요?',text:'Tori has a book. She gives it to Momo.',choices:['모모','토리','보리'],hint:'gives it to 뒤에 나오는 이름에 귀를 기울여 봐.',why:'토리가 책을 모모에게 건네줬어. it은 앞에 나온 책을 가리켜.'},
          {q:'보리가 우산을 가져간 까닭은 무엇인가요?',text:'It is raining. Bori takes an umbrella.',choices:['비를 피하려고','눈사람을 만들려고','물을 마시려고'],hint:'첫 문장이 날씨를 알려 줘. 우산을 언제 쓰는지 생각해 봐.',why:'raining은 비가 온다는 뜻이야. 보리는 비를 피하려고 우산을 챙겼어.'},
          {q: '두 친구가 모두 좋아하는 과일을 고르세요.', spoken: '토리와 모모가 둘 다 좋아하는 과일을 고르세요.',text:'Tori likes plums and pears. Momo likes pears but not plums.',choices:['배','자두','두 종류 모두'],hint:'not 뒤의 과일은 모모가 좋아하지 않아.',why:'pears는 배, plums는 자두야. 둘 다 좋아하는 것은 배야.'},
          {q: '여우가 옮긴 열쇠는 지금 어디에 있나요?', spoken: '여우의 물건이 옮겨졌습니다. 마지막에 열쇠는 어디에 있을까요?',text:'A key is on a box. A fox puts it in a bag. The bag is on a bed.',choices:['가방 안','상자 위','가방 밑'],hint:'it이 어떤 물건인지 찾고, 그 물건이 옮겨 간 곳을 따라가 봐.',why:'처음엔 상자 위였지만 여우가 열쇠를 가방에 넣었어. 침대 위에 놓인 건 가방이야.'}
        ]
      }
    ]
  }
];
