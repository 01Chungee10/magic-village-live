// Build the experiment from the numerical givens. Neither answers nor scoring
// metadata enter the model, including in the village's public question packet.
const topics = {
  '화단의 두 무리':'수의 합','남은 표 찾기':'뺄셈','남은 자리 찾기':'뺄셈','처음 수를 되찾아요':'덧셈의 역연산',
  '짝짓고 남는 수':'차이 구하기','다음 발판':'규칙성','같은 수씩 여러 묶음':'곱셈','한 곳에 몇 개씩?':'나눗셈',
  '한 바퀴의 길이':'직사각형 둘레','같은 길이, 다른 눈금':'길이 단위 환산','끝과 끝을 이어서':'길이의 덧셈',
  '전체 중 한 부분':'백분율','상자 속 같은 수':'일차방정식'
};
const numbers = text => (String(text || '').match(/\d+/g) || []).map(Number);
function hop(start, step, distance, target, unit='') {
  return {kind:'workshop', model:'hop',start,step,distance,target,unit};
}
export function mathWorkshop(q,gameId) {
  const [a,b,c] = numbers(q.story);
  if (!Number.isFinite(a)) return null;
  if (gameId === 'bebsu-g1-generated') {
    if ((q.title==='수를 모아요' || q.title==='끈을 이어요') && b!=null && c==null) return hop(a,1,b,null,q.title==='끈을 이어요'?'cm':'');
    if (q.title==='덜어 내기' && b!=null) return hop(a,-1,b,null);
    if (q.title==='빈자리 채우기' && b!=null) return hop(a,1,null,b);
    if (q.title==='수의 발자국' && c!=null) return {kind:'workshop',model:'stones',a,b,c};
    return null;
  }
  if (!/^magic-(?:g[1-6]|m[1-3])-challenge$/.test(gameId || '')) return null;
  const topic = q.skill || topics[q.title];
  if (!topic) return null;
  if (topic==='길이 단위 환산') return {kind:'workshop',model:'ruler',a};
  if (topic==='백분율') {
    const pct = b ?? numbers(q.prompt)[0];
    return Number.isFinite(pct) ? {kind:'workshop',model:'percent',a,pct} : null;
  }
  if (b==null) return null;
  switch (topic) {
    case '수의 합': return hop(a,1,b,null);
    case '길이의 덧셈': return hop(a,1,b,null,'cm');
    case '뺄셈': return hop(a,-1,b,null);
    case '덧셈의 역연산': return Object.hasOwn(topics,q.title)?hop(b,-1,a,null):hop(a,-1,b,null);
    case '차이 구하기': return hop(Math.min(a,b),1,null,Math.max(a,b));
    case '곱셈': return {kind:'workshop',model:'plant',perPlot:Object.hasOwn(topics,q.title)?b:a,plots:Object.hasOwn(topics,q.title)?a:b};
    case '나눗셈': return {kind:'workshop',model:'divide',stock:a,places:b};
    case '직사각형 둘레': return {kind:'workshop',model:'fence',a,b};
    case '규칙성': return c==null ? null : {kind:'workshop',model:'stones',a,b,c};
    case '일차방정식': return c==null ? null : {kind:'workshop',model:'balance',a,b,c};
    default: return null;
  }
}

function sliderInfo(s) {
  switch(s.model) {
    case 'hop': {
      const moveTo = s.target != null ? s.target-s.start : s.distance;
      let max = Math.max(10,Math.ceil((moveTo+4)/10)*10);
      if (s.step < 0) max=Math.min(s.start,max);
      return ['수직선 탐험', s.target!=null?s.target+s.unit+'까지 걸어 보세요.':(s.step<0?'뒤로 ':'앞으로 ')+s.distance+s.unit+'만큼 가 보세요.', '움직인 거리', max];
    }
    case 'stones': return ['돌다리 설계','간격을 바꿔 세 발자국을 맞춰요.','한 번에 건너갈 칸', Math.max(10,2*Math.abs(s.b-s.a))];
    case 'plant': return ['씨앗 온실',s.plots+'줄을 만들어요. 한 줄에 '+s.perPlot+'알씩 심어요.','심은 줄',Math.max(10,s.plots+2)];
    case 'divide': return ['나눔 창고',s.stock+'개를 '+s.places+'곳에 나눠요. 한 곳의 몫을 바꿔 봐요.','한 곳에 담을 수',Math.max(10,Math.ceil(s.stock/s.places)+4)];
    case 'fence': return ['울타리 공사','울타리를 한 변씩 둘러 한 바퀴를 만들어요.','이은 변',4];
    case 'ruler': return ['리본 공방',s.a+'m를 만들어요. 1m 조각을 이어 붙여요.','붙인 리본 조각',Math.max(8,s.a+2)];
    case 'percent': return ['비율 염색소','전체 '+s.a+'g 중 '+s.pct+'%만큼 물들여요.','물들인 비율',100];
    case 'balance': return ['수수께끼 저울','상자마다 같은 수를 담아 저울을 맞춰요.','상자 한 개의 구슬',Math.max(20,Math.ceil(s.c/s.a)+3)];
  }
}
function measureBar(pct) {
  return '<div class="model-track" aria-hidden="true"><i style="width:'+Math.max(0,Math.min(100,pct))+'%"></i></div>';
}
function modelView(s, n, max) {
  switch(s.model) {
    case 'hop': {
      const pos=s.start+s.step*n;
      const marker=s.step>0?100*n/max:100-100*n/max;
      return '<div class="hop-rail"><i style="left:'+marker+'%" aria-hidden="true">🐾</i></div><output>출발 '+s.start+s.unit+' · 지금 '+pos+s.unit+' · 이동 '+n+s.unit+'</output>';
    }
    case 'stones': {
      const d=(s.b>=s.a?1:-1)*n;
      return '<div class="stones"><small>발판</small>'+[s.a,s.b,s.c,'?'].map(x=>'<b>'+x+'</b>').join('')+'<small>내 길</small>'+[0,1,2,3].map(i=>'<i>'+(s.a+i*d)+'</i>').join('')+'</div>';
    }
    case 'plant':
    case 'divide': {
      const cols=s.model==='plant'?s.perPlot:s.places;
      const total=cols*n;
      const result=s.model==='plant' ? n+'줄 × '+cols+'알 = '+total+'알' : '나눈 양 '+total+'개 · '+(total<=s.stock?'창고에 '+(s.stock-total)+'개':'부족한 양 '+(total-s.stock)+'개');
      return '<div class="seed-grid" aria-hidden="true" style="--cols:'+cols+';--rows:'+max+'"><i style="height:'+100*n/max+'%"></i></div><output>'+result+'</output>';
    }
    case 'fence': {
      const sides=[s.a,s.b,s.a,s.b], parts=sides.slice(0,n);
      return '<div class="fence" aria-hidden="true" style="aspect-ratio:'+s.a+'/'+s.b+'">'+sides.map((_,i)=>'<i class="fence-'+i+(n>i?' on':'')+'"></i>').join('')+'</div><output>'+(n?parts.map(k=>k+'m').join(' + '):'시작 모퉁이')+'</output>';
    }
    case 'ruler':
      return '<div class="ribbon" aria-hidden="true" style="--parts:'+max+'"><i style="width:'+100*n/max+'%"></i></div><output>'+n+'조각 · '+n+'m · '+n*100+'cm</output>';
    case 'percent': {
      const mass=Number((s.a*n/100).toFixed(2));
      return measureBar(n)+'<output>'+n+'%에 담긴 양 '+mass+'g · 전체 '+s.a+'g</output>';
    }
    case 'balance': {
      const mass=s.a*n+s.b, tilt=mass===s.c?0:mass>s.c?-8:8;
      return '<div class="scales" aria-hidden="true"><i style="transform:rotate('+tilt+'deg)">⚖</i></div><output>'+s.a+' × '+n+' + '+s.b+' = '+mass+' '+(mass===s.c?'＝':mass<s.c?'＜':'＞')+' '+s.c+'</output>';
    }
  }
}
export function mountMathWorkshop(scene,s) {
  const [title, task, label, max] = sliderInfo(s);
  const shadow=scene.shadowRoot, stage=shadow.querySelector('.world'), footer=shadow.querySelector('footer');
  shadow.querySelector('header').textContent=title+' · '+task;
  stage.className='world workshop';
  stage.innerHTML='<div class="model"></div>';
  footer.className='model-input';
  footer.innerHTML='<button type="button" aria-label="'+label+' 줄이기">−</button><input type="range" aria-label="'+label+'" min="0" max="'+max+'" step="1" value="0"><button type="button" aria-label="'+label+' 늘리기">+</button>';
  const range=footer.querySelector('input'), [minus,plus]=footer.querySelectorAll('button');
  const draw=()=>{
    const n=Number(range.value);
    stage.firstElementChild.innerHTML=modelView(s,n,max);
    range.setAttribute('aria-valuetext',label+' '+n+'. '+(stage.querySelector('output')?.textContent || stage.textContent));
    minus.disabled=n===0;plus.disabled=n===max;
  };
  range.addEventListener('input',draw);
  minus.addEventListener('click',()=>{range.stepDown();draw();scene.announce(range.getAttribute('aria-valuetext'));});
  plus.addEventListener('click',()=>{range.stepUp();draw();scene.announce(range.getAttribute('aria-valuetext'));});
  draw();
}
