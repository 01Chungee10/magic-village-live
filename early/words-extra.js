// Each stage has a supported return and a new context for later recall.
export default {
  'en-sound-0': [
    {
      q:'돼지와 펜의 영어 이름은 첫소리가 같을까?', text:'Pig. Pen.',
      choices:['같아','달라'],
      hint:'처음에 입술을 어떻게 움직이는지 살펴봐.',
      why:'pig와 pen은 둘 다 입술을 붙였다가 바람을 톡 내보내며 시작해.'
    },
    {
      q:'귓속말 세 개 중 첫소리가 혼자 다른 건?', text:'Cat. Key. Sun.',
      choices:['Sun','Cat','Key'],
      hint:'눈을 감고 맨 앞소리만 따라 해 봐.',
      why:'cat과 key는 첫 글자가 달라도 첫소리가 같아. sun만 바람이 새는 소리야.'
    }
  ],
  'en-sound-1': [
    {
      q:'호랑이 이름표의 첫 글자를 작게 바꿔 줘.', text:'Tiger',
      choices:['t','i','g'],
      hint:'첫 글자의 가로줄과 세로줄을 찾아봐.',
      why:'Tiger의 첫 글자 T는 소문자로 t라고 써.'
    },
    {
      q:'가방과 첫소리가 같은 영어 이름 둘을 찾아봐.', text:'Bag.',
      choices:['@book','@bear','@cat','@fox'], pick:2,
      hint:'그림 이름을 영어로 말하며 첫소리만 들어 봐.',
      why:'책은 book, 곰은 bear야. 둘 다 bag과 첫소리가 같아.'
    }
  ],
  'en-sound-2': [
    {
      q:'암탉의 메아리야. 앞소리만 바뀐 말은?', text:'Hen.',
      choices:['pen','hat','net'],
      hint:'맨 앞을 빼고 모음부터 끝까지 들어 봐.',
      why:'hen과 pen은 첫소리만 달라. 뒤의 en은 똑같이 들려.'
    },
    {
      q:'파랑 요정의 말과 모음부터 끝까지 닮은 두 낱말은?', text:'Blue.',
      choices:['shoe','glue','blow','slow'], pick:2,
      hint:'철자를 가리고 길게 늘여 말해 봐.',
      why:'blue, shoe, glue는 뒤가 길게 우처럼 들려. blow와 slow는 달라.'
    }
  ],
  'en-words-0': [
    {
      q:'당근 가게에 온 손님을 찾아 줘.', text:'A rabbit.',
      choices:['@bunny','@bear'],
      hint:'두 귀가 얼마나 긴지 비교해 봐.',
      why:'rabbit은 토끼야. 곰은 bear라고 해.'
    },
    {
      q:'바람이 불러 준 그림을 차례로 눌러 봐.', text:'A leaf. A flower. A tree.',
      order:['@leaf','@flower','@tree'],
      hint:'마지막에 들린 건 줄기가 굵고 키가 커.',
      why:'leaf는 잎, flower는 꽃, tree는 나무야. 바람이 그 순서로 지나갔어.'
    }
  ],
  'en-words-1': [
    {
      q:'초대장에 적힌 손님을 찾아 줘.', text:'A bird.',
      choices:['@owl','@butterfly','@bunny'],
      hint:'날개 말고 부리도 있는지 봐.',
      why:'bird는 새야. 부엉이는 새고, 나비는 곤충이야.'
    },
    {
      q:'마을 우체부의 쪽지에 맞는 물건 두 개는?', text:'Things I can read.',
      choices:['@letter','@book','@crown','@flower'], pick:2,
      hint:'글이 적힌 물건을 모아 봐.',
      why:'read는 읽는 거야. 편지인 letter와 책인 book은 글을 읽을 수 있어.'
    }
  ],
  'en-words-2': [
    {
      q:'비밀 손님이 누구인지 맞혀 봐.', text:'I have wings. I am not a bird.',
      choices:['@butterfly','@owl','@cat'],
      hint:'날개가 있는 친구 중에서 새를 빼 봐.',
      why:'나비는 날개가 있지만 새는 아니야. not a bird가 두 번째 단서야.'
    },
    {
      q:'바다 축제의 비밀 손님은 누구일까?', text:'I live in the ocean. I feed my baby milk.',
      choices:['@whale','@penguin','@bunny'],
      hint:'ocean은 바다야. 새끼가 뭘 먹는지도 들어 봐.',
      why:'고래는 바다에 살며 새끼에게 젖을 먹여. 토끼는 젖을 먹이지만 땅에 살아.'
    }
  ],
  'en-action-0': [
    {
      q:'서 있는 곰 인형에게 무슨 주문을 걸었어?', text:'Sit down.',
      choices:['앉아','일어서'],
      hint:'의자에 쉴 때 어떤 자세를 할까?',
      why:'sit down은 앉으라는 말이야. 곰 인형을 의자에 앉혀 줘.'
    },
    {
      q:'마법 거울 앞에서 어디를 가리킬까?', text:'Point to your ears.',
      choices:['귀','눈','코'],
      hint:'작은 소리가 나면 쫑긋하는 곳이야.',
      why:'point to는 가리키라는 말이고 ears는 두 귀야. 손가락으로 가리켜 봐.'
    }
  ],
  'en-action-1': [
    {
      q:'마술 모자를 어디서 찾아야 할까?', text:'The hat is on the box.',
      choices:['상자 위','상자 안','상자 밑'],
      hint:'뚜껑을 열기 전에 잘 살펴봐.',
      why:'on the box는 상자 위야. 상자 안이라면 in the box라고 해.'
    },
    {
      q:'밑에서부터 차례로 쌓아 봐.', text:'A book is on a box. A crown is on the book.',
      order:['상자','책','왕관'],
      hint:'on 뒤에 오는 물건이 무엇을 받치는지 봐.',
      why:'상자가 책을 받치고, 책은 왕관을 받쳐. 맨 위에는 왕관이 있어.'
    }
  ],
  'en-action-2': [
    {
      q:'토끼가 먼저 시킨 동작은?', text:'Jump first. Then clap.',
      choices:['뛰어오르기','손뼉 치기','손 흔들기'],
      hint:'first는 맨 처음이라는 뜻이야.',
      why:'jump가 first와 함께 나왔어. 뛰어오른 뒤에 손뼉을 쳐.'
    },
    {
      q:'책이 보여! 순서대로 눌러 줘.', text:'Jump first. Then nod. If you see a book, wave last.',
      order:['뛰어오르기','고개 끄덕이기','손 흔들기'],
      hint:'first와 last가 붙은 동작을 먼저 찾아봐.',
      why:'뛰고 고개를 끄덕여. 책이 보이니 마지막에 손을 흔들어.'
    }
  ],
  'en-story-0': [
    {
      q:'잠옷 입은 모모의 인사는 무슨 뜻일까?', text:'Good night!',
      choices:['잘 자','어서 와'],
      hint:'불을 끄기 전에 하는 인사야.',
      why:'Good night!은 밤에 헤어지거나 잠자리에 들 때 하는 인사야.'
    },
    {
      q:'모모가 이 말을 듣고 받은 카드는 뭘까?', text:'Happy birthday!',
      choices:['생일 카드','사과 편지','새해 카드'],
      hint:'케이크에 초를 꽂는 날을 떠올려 봐.',
      why:'birthday는 생일이야. Happy birthday!는 생일을 축하하는 말이야.'
    }
  ],
  'en-story-1': [
    {
      q:'별을 세어 대답해 줘.', text:'How many stars?', art:['star',3],
      choices:['Three.','Two.','One.'],
      hint:'별을 하나씩 짚으며 영어로 세어 봐.',
      why:'How many는 몇 개인지 묻는 말이야. 별이 세 개니까 Three.라고 해.'
    },
    {
      q:'사과를 좋아하는 여우는 뭐라고 답할까?', text:'Do you like apples?',
      choices:['Yes, I do.','No, I don’t.','I’m a fox.'],
      hint:'좋아하느냐는 질문에 그렇다고 답해 봐.',
      why:'좋아하면 Yes, I do.라고 답해. No, I don’t.는 좋아하지 않는다는 뜻이야.'
    }
  ],
  'en-story-2': [
    {
      q:'여우가 주운 것은 무엇일까?', text:'Bori drops a ball. A fox picks it up.',
      choices:['공','책','모자'],
      hint:'it은 보리가 떨어뜨린 물건을 가리켜.',
      why:'보리가 떨어뜨린 건 ball이야. 다음 문장의 it도 그 공을 가리켜.'
    },
    {
      q:'마지막에 두 친구는 펜을 몇 자루씩 가졌을까?', text:'Momo has no pens. Tori has two. Tori gives one to Momo.',
      choices:['각각 한 자루','각각 두 자루','모모만 두 자루'],
      hint:'펜을 준 친구와 받은 친구의 수가 어떻게 바뀔까?',
      why:'모모에게 펜이 한 자루 생겼어. 토리는 두 자루 중 한 자루가 남아.'
    }
  ],
  'hj-world-0': [
    {
      q:'나무 도장과 똑같은 짝을 찾아 줘.', text:'나무 목  木',
      choices:['木','十','山'],
      hint:'아래로 뻗은 두 선도 살펴봐.',
      why:'나무 목 木은 가지가 양쪽으로 뻗었어. 十에는 비스듬한 두 선이 없어.'
    },
    {
      q:'나무 사이에 산이 보이는 띠는?', text:'木 나무  ·  山 산',
      choices:['木 山 木','山 木 山','木 木 山'],
      hint:'양쪽 끝에 어떤 글자가 있어야 할까?',
      why:'양쪽 끝은 나무 목 木, 가운데는 산 산 山이야.'
    }
  ],
  'hj-world-1': [
    {
      q:'친구 없이 한 그루만 서 있는 나무는?', text:'木 모양이 몇 개인지 세어 봐.',
      choices:['木','林','森'],
      hint:'꼭대기와 양옆을 천천히 살펴봐.',
      why:'木은 한 그루야. 林에는 두 그루, 森에는 세 그루가 모였어.'
    },
    {
      q:'나무가 네 그루씩 숨은 간판 두 개는?', text:'각 간판에서 木 모양을 모두 세어 봐.',
      choices:['森 木','林 林','林 木','森 林'], pick:2,
      hint:'글자마다 나무를 센 다음 두 수를 더해 봐.',
      why:'森과 木은 셋과 하나, 林과 林은 둘과 둘이야. 둘 다 네 그루야.'
    }
  ],
  'hj-world-2': [
    {
      q:'물방울에 새길 글자는 어느 걸까?', text:'물 수 水  ·  불 화 火  ·  산 산 山',
      choices:['水','火','山'],
      hint:'물방울이 모이면 무엇이 되는지 생각해 봐.',
      why:'水는 물 수야. 물속 친구들이 있는 수족관의 첫 글자이기도 해.'
    },
    {
      q:'마법 학교의 수업일 두 개를 읽어 봐.', text:'火요일과 木요일  ·  火 불 화  ·  木 나무 목',
      choices:['화요일, 목요일','목요일, 금요일','화요일, 수요일'],
      hint:'뜻보다 글자를 읽는 소리에 귀를 기울여 봐.',
      why:'불 화 火는 화, 나무 목 木은 목으로 읽어. 수업은 화요일과 목요일이야.'
    }
  ],
  'hj-way-0': [
    {
      q:'나비 수와 줄 수가 같은 도장을 찍어 줘.', art:['butterfly',3],
      choices:['三','一','二'],
      hint:'나비를 짚을 때마다 가로줄을 하나씩 세어 봐.',
      why:'나비는 세 마리야. 가로줄이 세 개인 석 삼 三이 딱 맞아.'
    },
    {
      q:'토끼 한 마리가 뛰어갔어. 남은 수는?', text:'처음 토끼 수를 도장으로 찍었어.  三',
      choices:['二','三','一'],
      hint:'토끼가 떠나면 줄은 늘어날까, 줄어들까?',
      why:'三은 셋이야. 하나가 떠나면 둘이라서 두 이 二가 남아.'
    }
  ],
  'hj-way-1': [
    {
      q:'땅속으로 가는 단추를 눌러 봐.', text:'上 위  ·  下 아래',
      choices:['下','上'],
      hint:'가장 긴 가로줄을 땅이라고 생각해 봐.',
      why:'下는 아래 하야. 긴 가로줄 아래로 선이 내려가 있어.'
    },
    {
      q:'아래층에서 위층까지 한 층씩 올라가 봐.', text:'上 위  ·  下 아래  ·  中 가운데',
      order:['下','中','上'],
      hint:'출발하는 층부터 눌러 봐.',
      why:'아래층 下에서 출발해 가운데 층 中을 지나 위층 上으로 올라가.'
    }
  ],
  'hj-way-2': [
    {
      q:'오른손 장갑에 어느 글자를 수놓을까?', text:'왼 좌 左  ·  오른 우 右',
      choices:['右','左','下'],
      hint:'장갑에 들어갈 글자에는 작은 네모가 있어.',
      why:'오른 우 右의 아랫부분은 네모난 口 모양이야.'
    },
    {
      q:'별에서 한 칸씩 움직이면 어디에 멈출까?', text:'왼쪽부터 숲, 별, 달  ·  명령은 左 右 右',
      choices:['달','별','숲'],
      hint:'左면 왼쪽, 右면 오른쪽으로 한 칸씩 가.',
      why:'별에서 왼쪽 숲으로 간 뒤 오른쪽으로 두 칸 가면 별을 지나 달에 닿아.'
    }
  ],
  'hj-life-0': [
    {
      q:'모모처럼 두 다리로 선 도장을 골라 봐.', text:'사람 인  人',
      choices:['人','口'],
      hint:'어느 쪽이 두 발을 벌린 모습일까?',
      why:'사람 인 人은 두 다리로 서 있는 모습이야. 口는 입을 닮았어.'
    },
    {
      q:'몸짓 인형극을 순서대로 보여 줘.', text:'두 다리로 서기 → 팔 벌리기 → 네모난 입 만들기',
      order:['人','大','口'],
      hint:'팔을 벌린 모습에는 긴 가로줄이 있어.',
      why:'두 다리로 선 人, 팔도 벌린 大, 입 모양 口 순서야.'
    }
  ],
  'hj-life-1': [
    {
      q:'꼬마 곰이 가장 큰 모자를 골랐어. 표시는?', text:'大 크다  ·  小 작다',
      choices:['大','小'],
      hint:'팔과 다리를 활짝 벌린 모습을 떠올려 봐.',
      why:'큰 대 大를 붙여. 작은 모자에는 작을 소 小를 붙이면 돼.'
    },
    {
      q:'크기가 점점 작아지는 주문 두 개를 골라 봐.', text:'크기는 小, 中, 大 세 가지야.',
      choices:['大 → 中','中 → 小','小 → 中','中 → 大'], pick:2,
      hint:'화살표 뒤가 앞보다 작은지 비교해 봐.',
      why:'大에서 中으로, 中에서 小로 바꾸면 한 단계씩 작아져.'
    }
  ],
  'hj-life-2': [
    {
      q:'학교에 들어가는 길에 어느 표지판을 따라갈까?', text:'入 들어가다  ·  出 나가다  ·  口 드나드는 곳',
      choices:['入口','出口','人口'],
      hint:'움직임을 알려 주는 첫 글자를 비교해 봐.',
      why:'들 입 入과 입 구 口를 합친 入口는 들어가는 곳인 입구야.'
    },
    {
      q:'교문과 대문에서 같은 뜻을 가진 글자는?', text:'校門 교문  ·  大門 대문',
      choices:['門','校','大'],
      hint:'두 말을 천천히 읽으며 끝소리를 비교해 봐.',
      why:'문 문 門이 공통으로 들어가. 학교의 문도 집의 큰 문도 드나드는 곳이야.'
    }
  ]
};
