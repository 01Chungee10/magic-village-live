// 비가 지운 길. Each pair has a first encounter and a transfer to a new setting.
const tile=(icon,label,detail)=>detail ? {icon,label,detail} : {icon,label};
const moon='@c-moon', star='@s-star', flower='@c-flower', leaf='@c-clover';
const mission=(title,subject,pairs)=>({
  title,subject,make(g,v){return JSON.parse(JSON.stringify(pairs[g][v]))}
});

const post=mission('거꾸로 온 안내문','korean',[
 [
  {
   mode:'order',prompt:'표지판을 만나는 순서대로 놓으세요.',
   clue:'꽃밭을 지나면 배가 보여요. 항구에서 기다릴게요!',
   scene:[tile('@c-rabbit','출발'),tile(flower,'먼저 지나가'),tile('⛵','여기서 만나')],
   options:[tile('⛵','배'),tile(flower,'꽃밭')],slots:['먼저','나중'],answer:[1,0],
   hint:'토끼 옆에 있는 그림을 찾아볼까?',explain:'꽃밭을 지나 배 앞에 왔어. 토끼가 손을 흔드네!',product:'꽃밭 안내판'
  },
  {
   mode:'order',prompt:'편지를 보낼 준비를 순서대로 하세요.',
   clue:'비에 편지가 젖었어요. 봉투는 말라 있어요.',
   scene:[tile('💧','젖은 편지'),tile('@post','기다리는 우체국')],
   options:[tile('✉️','봉투에 넣기'),tile('☀️','말리기'),tile('🌧️','비 맞히기')],
   slots:['먼저','나중'],answer:[1,0],
   hint:'젖은 채로 봉투에 넣으면 봉투도 젖겠지?',explain:'뽀송뽀송해진 편지를 봉투에 쏙 넣었어.',product:'햇살 편지'
  }
 ],
 [
  {
   mode:'order',prompt:'세 곳을 들르는 순서대로 고르세요.',
   clue:'우물에 들렀다가 빵집으로 와요. 거기서 다리를 건너면 돼요.',
   options:[tile('🌉','다리'),tile('🌳','나무'),tile('🪣','우물'),tile('🥖','빵집')],
   slots:['처음','가운데','마지막'],answer:[2,3,0],
   hint:'빵집에 가기 전에 어디에 들렀지?',explain:'우물에서 빵집을 거쳐 다리를 건넜더니 부엉이가 있네!',product:'세 곳을 잇는 편지'
  },
  {
   mode:'order',prompt:'배표를 얻는 순서를 고르세요.',
   clue:'꽃을 빵으로, 빵을 배표로 바꿀 수 있어요.',
   options:[tile('🎫','배표'),tile(flower,'꽃'),tile('🥐','빵')],answer:[1,2,0],
   slots:['시작','첫 교환','둘째 교환'],
   hint:'처음부터 가질 수 있는 건 뭘까? 그걸 주면 무엇을 받지?',
   explain:'꽃으로 빵을, 빵으로 배표를 바꿔 왔어. 이제 배를 탈 수 있어!',product:'꽃으로 구한 배표'
  }
 ],
 [
  {
   mode:'order',prompt:'집에서 항구까지 표지판을 순서대로 고르세요.',
   clue:'올 때는 등대, 소나무, 돌탑, 달 우물을 지났어요. 같은 길로 돌아가요.',
   options:[tile('🌲','소나무'),tile(moon,'달 우물'),tile('🪨','돌탑'),tile('🔦','등대')],
   slots:['집 근처','두 번째','세 번째','항구 근처'],answer:[1,2,0,3],
   hint:'집에 오기 바로 전에 본 표지가 돌아갈 때는 맨 처음 보여.',
   explain:'달 우물에서 돌탑과 소나무를 지나 등대까지! 오던 길을 거꾸로 잘 짚었어.',product:'돌아가는 길 지도'
  },
  {
   mode:'order',prompt:'쪽지 네 장을 일할 순서대로 놓으세요.',
   clue:'주소는 우표를 붙이기 전에 써요. 우표를 붙인 바로 다음에 도장을 찍어요. 배달은 맨 마지막이에요.',
   options:[tile('📬','배달하기'),tile('🔴','도장 찍기'),tile('✍️','주소 쓰기'),tile('🏷️','우표 붙이기')],
   slots:['처음','두 번째','세 번째','마지막'],answer:[2,3,1,0],
   hint:'붙이기와 찍기는 꼭 붙어 다니는 한 쌍이야. 그 앞뒤에 무얼 놓을까?',
   explain:'주소를 쓰고 우표를 붙인 뒤 도장까지 꾹! 이제 손님에게 편지가 갔어.',product:'우체부의 순서 쪽지'
  }
 ]
]);

const bridges=[tile(moon,'달다리'),tile(star,'별다리'),tile(flower,'꽃다리'),tile(leaf,'풀다리'),tile('🌊','물결다리')];
const library=mission('어제와 오늘의 지도','korean',[
 [
  {
   mode:'pick',prompt:'오늘 사라진 다리를 고르세요.',
   clue:'어제와 오늘의 지도를 비교해 보세요.',
   scene:[tile('🗺️','어제','🌙 달  ⭐ 별'),tile('🗺️','오늘','⭐ 별')],
   options:bridges.slice(0,3),answer:[0],
   hint:'두 지도에 다 있는 별을 손으로 가려 봐.',explain:'달다리는 어제 지도에만 있어. 새 지도엔 별다리를 그렸어.',product:'별다리 지도'
  },
  {
   mode:'pick',prompt:'두 번째 사진에 새로 나온 친구는 누구인가요?',
   clue:'같은 곳에서 두 번 찍은 사진이에요.',
   scene:[tile('📷','처음','🐇 토끼'),tile('📷','나중','🐇 토끼  🐢 거북')],
   options:[tile('@c-rabbit','토끼'),tile('@c-owl','부엉이'),tile('@item-turtle','거북')],answer:[2],
   hint:'두 사진에서 똑같이 보이는 친구는 누구야?',explain:'토끼 옆에 거북이 새로 나타났어. 둘이 함께 찍은 첫 사진이래!',product:'두 친구의 사진'
  }
 ],
 [
  {
   mode:'pick',prompt:'첫 지도에만 있는 다리를 고르세요.',
   clue:'두 지도에 그려진 다리 이름이에요. 날짜를 먼저 보세요.',
   scene:[tile('📅','7월 8일','별다리 · 꽃다리'),tile('📅','7월 6일','달다리 · 별다리')],
   options:bridges.slice(0,4),answer:[0],
   hint:'7월 6일과 8일 중 어느 날이 먼저야? 그날 보이던 두 다리부터 찾아봐.',
   explain:'6일의 달다리가 8일에는 없어. 꽃다리는 새로 그려졌네.',product:'날짜가 적힌 지도'
  },
  {
   mode:'pick',prompt:'저녁에 새로 꽂힌 책을 모두 찾으세요.',
   clue:'사서가 책꽂이를 두 번 찍었어요. 달라진 책을 알려 줄래요?',
   scene:[tile('🌆','저녁','바다 · 버섯 · 별'),tile('🌅','아침','바다 · 구름')],
   options:[tile('🌊','바다'),tile('☁️','구름'),tile('🍄','버섯'),tile(star,'별')],answer:[2,3],
   hint:'저녁에 꽂힌 책 중에서 아침에도 있던 책은 빼 봐.',
   explain:'버섯과 별이 새로 꽂혔어. 바다는 아침부터 있었지.',product:'새로 꽂힌 책 목록'
  }
 ],
 [
  {
   mode:'pick',prompt:'9월 1일에 사라진 다리를 모두 찾으세요.',
   clue:'같은 해에 그린 지도 두 장이에요. 다리 이름을 하나씩 대조해 보세요.',
   scene:[tile('📅','9월 1일','풀다리 · 물결다리 · 별다리'),tile('📅','8월 31일','달다리 · 별다리 · 꽃다리 · 풀다리')],
   options:bridges,answer:[0,2],
   hint:'9월 1일은 8월 31일 다음 날이야. 두 지도에 모두 있는 다리를 하나씩 지워 봐.',
   explain:'달다리와 꽃다리가 빠졌어. 물결다리는 9월 지도에 새로 생겼지.',product:'두 달을 잇는 지도'
  },
  {
   mode:'pick',prompt:'아침과 저녁에만 보인 친구는 누구인가요?',
   clue:'같은 창가를 찍은 사진 세 장이에요. 사진에 보인 친구의 이름을 적어 놨어요.',
   scene:[tile('🌅','아침','토끼 · 거북 · 부엉이'),tile('🌞','낮','토끼 · 부엉이 · 나비'),tile('🌆','저녁','거북 · 토끼 · 나비')],
   options:[tile('@c-rabbit','토끼'),tile('@c-owl','부엉이'),tile('@item-turtle','거북'),tile('🦋','나비')],answer:[2],
   hint:'아침과 저녁에 모두 보인 친구부터 찾고, 그중 낮에도 보인 친구는 빼 봐.',
   explain:'거북이 아침과 저녁 사진에만 보이네. 낮에 어디 있었는지는 사진만으로 모르겠어.',product:'창가의 사진첩'
  }
 ]
]);

const pieces=(values,icon,unit)=>values.map(n=>tile(icon,n+unit,'●'.repeat(n)));
// Here the positions within each bridge may swap, but the two pairs must differ.
const boards=[2,3,4,5,6];
const pairs=boards.map((n,i)=>[i,boards.indexOf(8-n)]);
const crossings=pairs.flatMap(a=>pairs.filter(b=>!a.includes(b[0])).map(b=>a.concat(b)));
const academy=mission('짧은 다리 두 개','math',[
 [
  {
   mode:'build',prompt:'판자 두 장으로 네 칸을 이으세요.',
   clue:'첫 다리는 두 칸과 두 칸이에요. 똑같이 놓아도, 다르게 놓아도 좋아요.',
   scene:[tile('🌉','첫 다리','●●  +  ●●'),tile('🌊','새 다리 자리','⭐ ⭐ ⭐ ⭐')],
   values:[1,2,3],unit:'칸',options:pieces([1,2,3],'🪵','칸'),unordered:true,solutions:[[0,2],[1,1]],
   hint:'짧은 판자 하나를 놓았어. 아직 별이 몇 개 보일까?',
   explain:'네 칸이 딱 이어졌어! 두 칸씩 놓아도, 한 칸과 세 칸을 놓아도 돼.',product:'네 칸 별다리'
  },
  {
   mode:'build',prompt:'도장 두 번으로 꽃 다섯 송이를 찍으세요.',
   clue:'점 하나에 꽃 한 송이에요.',
   scene:[tile('💐','다섯 송이','🌸🌸🌸🌸🌸')],
   values:[1,2,3,4],unit:'송이',options:pieces([1,2,3,4],flower,'송이'),unordered:true,solutions:[[0,3],[1,2]],
   hint:'먼저 찍은 꽃을 손가락으로 가려 봐. 몇 송이가 더 필요할까?',
   explain:'한 송이와 네 송이, 두 송이와 세 송이! 둘 다 다섯 송이 꽃다발이 돼.',product:'도장 꽃다발'
  }
 ],
 [
  {
   mode:'build',prompt:'길이가 다른 판자 두 장으로 여섯 칸을 이으세요.',
   clue:'옆 다리는 세 칸짜리 두 장으로 이었어요. 이번에는 다른 짝을 찾아보세요.',
   scene:[tile('🌉','옆 다리','3칸 + 3칸'),tile('🌊','놓을 자리','6칸')],
   values:[1,2,3,4,5],unit:'칸',options:pieces([1,2,3,4,5],'🪵','칸'),unordered:true,solutions:[[0,4],[1,3]],
   hint:'세 칸에서 한 칸을 덜어 다른 세 칸에 붙여 봐. 합은 그대로일까?',
   correction:'두 장의 길이가 서로 다른지, 합이 여섯인지 차례로 봐.',
   explain:'1칸과 5칸, 2칸과 4칸도 6칸이야. 다리 길이가 옆과 같아졌어.',product:'짝을 바꾼 다리'
  },
  {
   mode:'build',prompt:'상자 세 개에 비누 7개를 담으세요.',
   clue:'상자마다 적힌 수만큼 가득 넣어야 해요. 같은 크기 상자를 또 골라도 돼요.',
   values:[1,2,3,4],unit:'개',options:pieces([1,2,3,4],'📦','개'),unordered:true,solutions:[[0,1,3],[0,2,2],[1,1,2]],
   hint:'첫 상자에 한 개를 담았다면 남은 여섯 개를 어떻게 둘로 나눌까?',
   explain:'세 상자에 일곱 개를 담았어. 1과 2와 4, 1과 3과 3, 2와 2와 3이 다 돼!',product:'비누 선물 상자'
  }
 ],
 [
  {
   mode:'build',prompt:'8칸 다리를 두 가지 방법으로 만드세요.',
   clue:'다리마다 판자 두 장을 써요. 순서만 바꾸면 같은 방법이에요.',
   scene:[tile('🌉','달다리','두 장으로 8칸'),tile('🌉','별다리','두 장으로 8칸')],
   options:pieces(boards,'🪵','칸'),slots:['달 ①','달 ②','별 ①','별 ②'],solutions:crossings,
   hint:'달다리의 두 판자 중 하나를 한 칸 줄이고 다른 하나를 한 칸 늘려 봐. 길이가 같은 판자 두 장도 돼.',
   correction:'달 두 장, 별 두 장을 따로 더해 봐. 두 다리의 짝도 달라야 해.',
   explain:'2와 6, 3과 5, 4와 4 중에서 두 짝을 찾았어. 다리 둘을 나란히 건널 수 있겠네!',product:'나란히 놓인 다리'
  },
  {
   mode:'assign',prompt:'꽃 수가 같게 세 묶음씩 나누세요.',
   clue:'한 화관에 12송이씩 담아요. 묶음은 풀 수 없어요.',
   bins:['달 화관','별 화관'],options:[1,2,3,4,6,8].map(n=>tile('💐',n+'송이')),
   solutions:[[0,1,0,1,1,0],[1,0,1,0,0,1]],
   hint:'8송이 묶음에 두 묶음을 더해서 12송이를 만들어 봐.',
   correction:'한 화관에 세 묶음씩인지 먼저 세어 봐. 그런 다음 송이 수를 더해 보자.',
   explain:'1과 3과 8도, 2와 4와 6도 12야. 두 화관에 꽃이 똑같이 달렸어.',product:'쌍둥이 화관'
  }
 ]
]);

const garden=mission('발자국 실험','science',[
 [
  {
   mode:'pick',prompt:'어디에 발자국이 남았을까요?',
   clue:'같은 도장을 모래와 돌에 찍었어요.',
   scene:[tile('🐾','모래','발자국이 보여'),tile('🪨','돌','그대로야')],
   options:[tile('🪨','돌 위'),tile('🏖️','모래 위')],answer:[1],
   hint:'발가락 모양이 찍힌 그림을 찾아볼까?',
   explain:'오늘 찍은 모래에 발자국이 남았어. 깃발 덕분에 친구들이 밟지 않고 지나갔어.',product:'발자국 깃발'
  },
  {
   mode:'pick',prompt:'바퀴 자국이 두 줄인 길을 고르세요.',
   clue:'같은 수레가 두 길을 지나갔어요.',
   scene:[tile('〰️','풀길','한 줄'),tile('〰️〰️','흙길','두 줄')],
   options:[tile('🟤','흙길'),tile(leaf,'풀길')],answer:[0],
   hint:'손가락으로 한 줄씩 따라가 봐. 나란히 두 줄이 보이는 곳은 어디야?',
   explain:'흙길에 두 줄이 남았네. 두 자국 사이에 작은 꽃이 피었어!',product:'수레 길 그림'
  }
 ],
 [
  {
   mode:'pick',prompt:'바닥만 바꾸려면 어떻게 찍을까요?',
   clue:'모래에 토끼 발 도장을 한 번 찍었어요. 이번엔 진흙에 찍을 거예요.',
   scene:[tile('@c-rabbit','첫 번째','모래 · 토끼 발 한 번')],
   options:[tile('@c-owl','부엉이 발','진흙에 한 번'),tile('@c-rabbit','토끼 발','진흙에 두 번'),tile('@c-rabbit','토끼 발','진흙에 한 번'),tile('🏖️','토끼 발','모래에 한 번')],
   answer:[2],hint:'무슨 발인지, 몇 번 찍었는지 첫 번째 그림과 맞춰 봐.',
   explain:'도장과 횟수는 같고 바닥만 달라. 이제 두 발자국을 나란히 살펴볼 수 있어.',product:'나란한 발자국'
  },
  {
   mode:'pick',prompt:'바닥에 깐 천만 바꾼 실험을 고르세요.',
   clue:'처음에는 매끈한 천에서 나무 공을 낮은 선에 놓고 손을 뗐어요. 이번엔 털이 난 천이에요.',
   scene:[tile('🟤','처음','나무 공 · 낮은 선')],
   options:[tile('🟤','나무 공','낮은 선에서 놓기'),tile('🔵','유리 공','낮은 선에서 놓기'),tile('🟤','나무 공','높은 선에서 놓기')],
   answer:[0],hint:'공이 바뀌거나 출발선이 달라지면 굴러간 거리가 달라질 수도 있어.',
   explain:'같은 공을 같은 선에서 놓았어. 두 천에서 어디까지 굴러가는지 재 볼 수 있겠어.',product:'공의 출발선'
  }
 ],
 [
  {
   mode:'pick',prompt:'바닥만 다른 실험 두 개를 고르세요.',
   clue:'표시된 도장과 누른 시간이 모두 같아야 해요. 나머지 조건은 다 똑같이 맞췄어요.',
   options:[tile('@c-rabbit','토끼 발','모래 · 2초'),tile('@c-owl','부엉이 발','진흙 · 2초'),tile('@c-rabbit','토끼 발','진흙 · 3초'),tile('@c-rabbit','토끼 발','모래 · 3초'),tile('@c-owl','부엉이 발','모래 · 1초')],
   answer:[2,3],hint:'같은 도장끼리 먼저 모아 봐. 그중 시간이 같은 두 장은 어느 거야?',
   correction:'바닥이 다른 두 장에서 발 모양과 시간을 하나씩 짚어 봐.',
   explain:'토끼 발을 3초씩 찍은 두 장이야. 모래와 진흙에 남은 자국을 비교해 볼 수 있겠어.',product:'흙에 남은 토끼 발'
  },
  {
   mode:'assign',prompt:'종이 색만 바뀐 배를 찾으세요.',
   clue:'처음엔 흰 종이 한 장으로 접은 배에 구슬 두 개를 실었어요. 모양과 크기는 늘 같아요. 이번엔 모두 색종이에요.',
   scene:[tile('🚤','처음','흰 종이 1장 · 구슬 2개')],
   bins:['종이 색만 달라','더 바뀌었어'],
   options:[tile('🟩','초록 색종이','2장 · 구슬 2개'),tile('🟨','노란 색종이','1장 · 구슬 2개'),tile('🟦','파란 색종이','1장 · 구슬 3개'),tile('🟥','빨간 색종이','1장 · 구슬 2개')],
   answer:[1,0,1,0],hint:'처음 배와 종이 장수도 같고 구슬 수도 같은지 확인해 봐.',
   explain:'노란 배와 빨간 배는 종이 색만 달라졌어. 초록 배는 장수도, 파란 배는 구슬 수도 달라졌지.',product:'색종이 배 실험표'
  }
 ]
]);

const badges=[tile('⚓','닻'),tile('@c-whale','고래'),tile('🐚','조개'),tile('🌊','물결')];
const signs=[tile('➡️','앞에서 본 길','항구는 오른쪽'),tile('⬅️','뒤에서 본 길','항구는 왼쪽')];
const symbols=[tile(star,'별'),tile(flower,'꽃'),tile(moon,'달'),tile(leaf,'풀잎'),tile('💧','물방울')];
const closet=mission('뒤집힌 화살표','creative',[
 [
  {
   mode:'choose',prompt:'깃발 양쪽에 넣을 그림을 고르세요.',
   clue:'항구로 가는 화살표예요. 깃발 뒤에서도 네 그림을 보고 항구인 걸 알면 좋겠어요.',
   scene:signs,options:badges,
   hint:'배를 타러 갈 때 어떤 그림이 보이면 반가울까?',
   explain:'양쪽 화살표에 같은 그림을 달았어.',product:'바다 길 깃발',
   outcomes:['선장이 닻 그림을 보고 모자를 흔드네!','고래가 깃발 속 친구에게 인사하네!','조개 귀걸이를 한 손님이 방긋 웃어.','바람이 불자 깃발에도 파도가 일어!']
  },
  {
   mode:'design',prompt:'우산 양끝에 그림을 하나씩 다세요.',
   clue:'우산을 펴도 접어도 네 그림이 보이게 해 보세요. 같은 그림도 좋아요.',
   options:symbols,slots:['손잡이','우산 끝'],size:2,
   hint:'펼친 우산은 머리 위에서, 접은 우산은 손 가까이에서 보일 거야.',
   explain:'손잡이와 맨 위에 네 그림이 달렸어. 저기 우산꽂이에서도 잘 보이네!',product:'양쪽이 빛나는 우산'
  }
 ],
 [
  {
   mode:'design',prompt:'깃발 앞뒤를 꾸미세요.',
   clue:'앞뒤에 같은 그림을 넣어도 좋아요.',
   scene:signs,options:badges,size:2,slots:['앞면','뒷면'],
   hint:'돌아오는 길에 뒤에서 이 깃발을 만나는 손님을 떠올려 봐.',
   explain:'앞뒤 그림을 깃발에 달았어. 반대쪽으로 걸어가면 어떤 그림부터 보일까?',product:'두 얼굴 깃발'
  },
  {
   mode:'design',prompt:'터널에 불빛 세 개를 놓으세요.',
   clue:'입구와 한가운데, 출구에 등이 하나씩 있어요. 반대편 친구는 네가 고른 마지막 빛부터 만나요.',
   options:symbols,size:3,slots:['입구','가운데','출구'],
   hint:'입구와 출구에 같은 빛을 달면 돌아올 때도 같은 차례로 보일까?',
   explain:'터널에 불이 켜졌어. 오른쪽부터 읽어 봐. 어느 쪽에서 들어가고 싶어?',product:'빛나는 터널'
  }
 ],
 [
  {
   mode:'design',prompt:'깃발의 세 칸을 꾸미세요.',
   clue:'뒤에서 보면 무늬가 거꾸로 보여요.',
   scene:signs,options:badges.concat(tile('🐟','물고기')),size:3,mirror:true,slots:['왼쪽','가운데','오른쪽'],
   hint:'양 끝에 같은 그림을 고를 때와 다르게 고를 때를 떠올려 봐.',
   explain:'앞에서 본 무늬와 뒤에서 본 무늬를 나란히 펼쳤어. 거꾸로 보아도 같은 곳이 있니?',product:'거울 깃발'
  },
  {
   mode:'design',prompt:'시장과 항구 사이에 표지 네 개를 놓으세요.',
   clue:'한 친구는 시장에서, 다른 친구는 항구에서 걸어와요. 만나는 차례가 다르지요. 두 친구에게 길을 설명해 볼래요?',
   scene:[tile('🏪','시장에서 출발','오른쪽으로'),tile('@harbor','항구에서 출발','왼쪽으로')],
   options:symbols,size:4,slots:['시장 쪽','길 위','길 위','항구 쪽'],
   hint:'양쪽 끝을 서로 다르게 하면 어느 쪽에서 출발했는지 알기 쉽겠지?',
   explain:'네가 만든 길을 두 친구가 반대쪽에서 걸어와. 첫 번째 표지가 무엇인지 양쪽에서 읽어 봐!',product:'양쪽에서 읽는 지도'
  }
 ]
]);

const harbor=mission('배가 닿는 시간','math',[
 [
  {
   mode:'pick',prompt:'낮에 떠나는 배를 모두 찾으세요.',
   clue:'해가 떠 있을 때만 배를 탈 수 있대요. 해 그림을 찾아보세요.',
   scene:[tile('☀️','낮','탈 수 있어'),tile('🌙','밤','잘 시간이야')],
   options:[tile('☀️','꽃 배','낮'),tile('🌙','달 배','밤'),tile('☀️','고래 배','낮')],answer:[0,2],
   hint:'해가 그려진 배가 또 있는지 살펴봐.',explain:'꽃 배와 고래 배가 밝은 낮에 떠나. 둘 중 어느 배를 타고 싶어?',product:'햇살 배표'
  },
  {
   mode:'pick',prompt:'저녁에 여는 가게를 고르세요.',
   clue:'해가 지면 주황 노을이 보여요. 노을 표시가 있는 가게로 가세요.',
   scene:[tile('🌇','저녁','노을이 졌어')],
   options:[tile('🌞','과일 가게','한낮'),tile('🌇','빵 가게','저녁'),tile('🌙','등불 가게','깊은 밤')],answer:[1],
   hint:'노을 그림과 똑같은 그림을 찾아볼까?',explain:'노을이 지자 빵 가게에서 고소한 냄새가 나기 시작했어.',product:'노을 빵집 간판'
  }
 ],
 [
  {
   mode:'pick',prompt:'토끼가 탈 수 있는 배를 모두 찾으세요.',
   clue:'오후 2시부터 탈 수 있어요. 4시 전에 떠나야 해요. 모두 오후예요.',
   options:[tile('🌷','튤립 배','1시 출발'),tile(star,'별 배','3시 출발'),tile(leaf,'풀잎 배','4시 출발'),tile(moon,'달 배','2시 출발')],
   answer:[1,3],hint:'2시부터라서 2시 배는 탈 수 있어. 4시 전이면 4시도 들어갈까?',
   explain:'2시 달 배와 3시 별 배가 남았어. 1시는 너무 이르고 4시는 너무 늦어.',product:'토끼의 시간표'
  },
  {
   mode:'pick',prompt:'처음부터 끝까지 볼 수 있는 공연을 모두 고르세요.',
   clue:'오후 3시 30분부터 5시까지 볼 수 있어요. 모두 오후예요.',
   options:[tile('🎭','가면극','3시부터 4시까지'),tile('🎩','마술','4시부터 5시까지'),tile('🪄','그림자극','3시 30분부터 4시까지'),tile('🫧','비눗방울','4시부터 5시 30분까지')],
   answer:[1,2],hint:'도착 전에 시작하는 공연을 빼고, 떠난 뒤에 끝나는 공연도 빼 봐.',
   explain:'그림자극과 마술은 시작할 때부터 마지막 인사까지 다 볼 수 있어!',product:'부엉이의 공연표'
  }
 ],
 [
  {
   mode:'pick',prompt:'오후 3시까지 도착할 배를 모두 찾으세요.',
   clue:'오후 2시 20분부터 탈 수 있어요. 모두 오후예요.',
   options:[tile(star,'별 배','2시 10분 출발 · 30분 걸려'),tile(moon,'달 배','2시 20분 출발 · 40분 걸려'),tile(flower,'꽃 배','2시 40분 출발 · 25분 걸려'),tile('🌊','물결 배','2시 35분 출발 · 20분 걸려')],
   answer:[1,3],hint:'벌써 떠난 배부터 빼자. 남은 배는 출발 시각에서 걸리는 시간만큼 더 가 봐.',
   correction:'3시 정각에 닿아도 괜찮아. 한 시간이 60분인 것도 떠올려 봐.',
   explain:'달 배는 3시 정각, 물결 배는 2시 55분에 닿아. 꽃 배는 3시 5분에 닿고 별 배는 이미 떠났어.',product:'마지막 배편 안내'
  },
  {
   mode:'pick',prompt:'배가 떠나기 전에 짐을 실을 수 있는 수업을 고르세요.',
   clue:'수업 뒤 짐을 싣는 데 10분 걸려요. 오후 4시까지 가능한 수업을 모두 골라 보세요.',
   options:[tile('🎨','그림','3시 10분 시작 · 40분 수업'),tile('🧶','뜨개질','3시 시작 · 55분 수업'),tile('✂️','종이 오리기','3시 30분 시작 · 15분 수업'),tile('🖌️','글씨','3시 40분 시작 · 20분 수업')],
   answer:[0,2],hint:'4시에서 10분만큼 거꾸로 가 보자. 늦어도 몇 시에 수업이 끝나야 해?',
   explain:'3시 50분까지 끝나면 돼. 그림은 3시 50분, 종이 오리기는 3시 45분에 끝나서 배에 실을 수 있어.',product:'선물 배달 계획표'
  }
 ]
]);

export const chapter={
 number:3,title:'비가 지운 길',
 intro:'어젯밤 비에 지도가 번졌어. 길을 잃은 손님에게 마을에서 항구까지 가는 길을 알려 줄래?',
 outro:'손님이 손을 흔들며 배에서 내렸어. “비가 와도 네가 알려 준 길은 찾을 수 있겠어!”',
 missions:[post,library,academy,garden,closet,harbor]
};
