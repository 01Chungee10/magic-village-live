// First letter is colour, second is seal. The IDs stay with the envelopes as they move.
const shortSet=['ps','mm','pm','ms'];
const longSet=[...shortSet,'pm','ms'];
const pink=id=>id[0]==='p', moon=id=>id[1]==='m';
const rotation=(list,n)=>[...list.slice(n%list.length),...list.slice(0,n%list.length)];

export function cards(hard,phase,turn){
  const base=hard||phase>2?longSet:shortSet;
  const pieces=base.map((key,i)=>key+i);
  const offset=phase===2&&!hard||phase===4?1:0;
  return rotation(pieces,turn+offset);
}
export const rules={
  rose:{
    question:'장미집에 분홍 편지를 모두 보내 줘.',
    hints:['편지 겉에 칠한 색을 보자.','달도 별도 괜찮아. 분홍색만 찾아봐.'],
    accepts:pink,
    wrong:()=> '민트색 편지야. 장미집은 무슨 색 편지를 기다리지?',
    reason:'도장이 달라도 분홍 편지끼리 모였어.'
  },
  moon:{
    question:'이제 달 도장 편지를 모두 보내 줘.',
    hints:['이번에는 색이 바뀌어도 괜찮아.','봉투 가운데에 오목한 달이 있니?'],
    accepts:moon,
    wrong:()=> '별이 찍혔네. 이번에는 달을 찾고 있어.',
    reason:'분홍 달은 남고 민트 달이 새로 왔어.'
  },
  bottle:{
    question:'달이 찍힌 물병을 모두 챙겨 줘.',
    hints:['물병에도 편지와 같은 그림이 있어.','색이 달라도 달이 있으면 챙겨 줘.'],
    accepts:moon,
    wrong:()=> '별이 그려진 물병이야. 달은 어디 있을까?',
    reason:'편지에서 찾던 달을 물병에서도 찾았네!'
  },
  both:{
    question:'분홍 봉투에 달이 찍힌 편지를 모두 골라 줘.',
    hints:['먼저 분홍 편지만 찾아보자.','분홍 편지 중에서 별은 빼 봐.'],
    accepts:id=>pink(id)&&moon(id),
    wrong:id=>pink(id)?'분홍은 맞아. 도장도 확인할까?':moon(id)?'달은 맞아. 봉투 색은 어때?':'봉투 색과 도장 둘 다 살펴봐.',
    reason:'분홍 편지 중에서 달이 찍힌 것만 남았어.'
  },
  counter:{
    question:'“분홍 편지는 모두 달이야.” 이 말을 깨는 한 통은?',
    hints:['분홍 편지 중에 다른 도장이 있니?','분홍색인데 달이 없는 편지를 찾아봐.'],
    accepts:id=>pink(id)&&!moon(id),
    wrong:id=>pink(id)?'이건 정말 달이 있어. 다른 분홍 편지는 어때?':'민트색은 이 말에 들어갈까?',
    reason:'분홍 별이 한 통 있어. 그러니 모두 달은 아니야!'
  },
  either:{
    question:'민트색이거나 별이 있는 물병을 모두 골라 줘.',
    hints:['둘 다 맞는 병도 함께 챙겨 줘.','민트색은 모두 챙기고 분홍색 중에 별만 더해 봐.'],
    accepts:id=>!pink(id)||!moon(id),
    wrong:()=> '분홍 달이네. 민트색과 별 중 어디에 맞을까?',
    reason:'민트색에 별까지 있어도 한 병으로 세면 돼.'
  }
};
export function stage(hard,phase){
  return ['rose','moon',hard?'both':'bottle','counter','either'][phase];
}
