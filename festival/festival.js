import {activityNames,firstVariant} from './activity-names.js?v=63';
import {card,arrange,houses,levels,stamp,label,names,critters,repeat,wrong,response,total,validInput,schedule,schoolDay,overdue,legend} from './rules.js?v=64';
import {loadBook,saveBook,keyFor,reviveRun} from './save.js?v=61';
import {learner,selectLearner,LEARNERS,LEARNER_KEY} from '../platform/learner.js';
import {recordTrace,sessionId,ability,historyIndex,restoreIndex} from '../platform/trace.js?v=62';
import {rank} from '../platform/route-irt.js?v=60';
import {speakNarration,stopNarration} from '../platform/narration.js';
import {schoolArt} from '../pixel/school-art.js';

const $=s=>document.querySelector(s),app=$('#app');
const params=new URLSearchParams(location.search);
if(['se','tae'].includes(params.get('who')))selectLearner(params.get('who'));
const who=learner(),kid=LEARNERS[who].name;
let book=loadBook(who);
if(['0','1','2'].includes(params.get('grade')))book.grade=Number(params.get('grade'));
if(location.search)history.replaceState(null,'',location.pathname+location.hash);
const links=houses.map(h=>h[0]).concat('finale','gallery');
const stampIcon=x=>pic(stamp[x],label[x]);
const icons=seq=>seq.map(stampIcon).join('');
const journey=()=>book.journeys[book.grade];
const town=`../village/?who=${who}`;
let id=-1,run=null,q=null,voice=0,speaking=false;
const warning=$('#notice');
warning.onclick=()=>warning.hidden=true;
function notify(message){warning.textContent=message+'  ×';warning.hidden=false}
function persist(){
 if(!saveBook(who,book))notify('지금은 이 창에서만 이어서 할 수 있어.');
}
function pic(code,alt='',cls=''){
 const base=/-(ready|glad|think)$/.test(code)?'../early/icons/':'./art/';
 const url=code==='strawberry'?schoolArt(code):base+code+(code.startsWith('item-flower')?'.svg':'.png');
 return `<img src="${url}" class="${cls}" alt="${alt}">`;
}
function button(action,i,html,pressed){
 return `<button data-a="${action}" data-i="${i}" ${pressed===undefined?'':`aria-pressed="${pressed}"`}>${html}</button>`;
}
function stop(){
 voice++;speaking=false;stopNarration();
 const n=$('[data-a=say]');if(n)n.textContent='듣기';
}
function speak(){
 if(speaking){stop();return}
 const token=++voice;
 const words=[$('.speech small').textContent,$('.speech h2').textContent];
 if(q&&!run.solved){
  if(q.context)words.push(q.context);
  if(id===0||id===1)run.order.forEach((n,i)=>words.push((i+1)+'번. '+q.options[n]));
  if(id===5)words.push(q.options.join('. '));
 }
 words.push($('.status').textContent);
 speaking=true;$('[data-a=say]').textContent='멈춤';
 speakNarration(words,{onStatus:msg=>{if(token===voice&&msg.includes('없어요'))notify(msg)}})
  .catch(()=>{if(token===voice)notify('소리를 켤 수 없어요. 그림과 글을 살펴봐.')})
  .finally(()=>{if(token===voice)stop()});
}
function descriptor(i){
 const state=journey(),r=state.runs[i],rec=state.reviews[i];
 if(r&&!r.solved)return '이어서';
 if(overdue(rec))return '다시 보기';
 return state.done.includes(i)?'완료':('0'+(i+1));
}
// Select only within the explicitly chosen grade. Unfinished sessions and
// spaced retrieval take precedence over the subject-specific estimate.
function suggestion(){
 const state=journey();
 const ordered=[0,1,2,3,4,5];
 const paused=ordered.find(i=>state.runs[i]&&!state.runs[i].solved);
 if(paused!=null)return [paused,'하던 부탁'];
 const due=ordered.filter(i=>overdue(state.reviews[i])).sort((a,b)=>state.reviews[a].due-state.reviews[b].due);
 if(due.length)return [due[0],'다른 장면으로 다시 만나기'];
 const unseen=ordered.filter(i=>!state.done.includes(i));
 if(!unseen.length)return [6,'축제장으로'];
 const first=unseen[0],subject=houses[first][4];
 if(first===4)return [first,'나만의 작품'];
 const group=unseen.filter(i=>i!==4&&houses[i][4]===subject);
 const model=ability(who,'festival',subject);
 if(group.length===1||model.n<1)return [first,'다음 부탁'];
 return [rank(model,group.map(i=>card(i,book.grade)),historyIndex(who,'festival',subject),.74).id,'맞춤 부탁'];
}
function home(){
 const g=book.grade,j=journey(),[next,caption]=suggestion();
 const note=j.done.length===0?'초대장 여섯 장에 답장 일곱 통! 이름 없는 편지는 누가 썼을까?':
  j.done.length===6?'여섯 가지 부탁을 다 들어줬어. 이제 고래에게 물가의 축제를 보여 주자.':
  j.done.includes(1)?'고래가 언덕에 올 수 없대. 물에서도 볼 수 있는 축제를 함께 준비하자.':'마을 친구들의 부탁을 도와 마지막 편지의 주인을 찾아보자.';
 app.innerHTML=`<div class="head"><a class="nav" href="${town}">‹ 마을</a><a class="nav" href="./season/?who=${who}&grade=${g}#book">이야기 고르기 ›</a><span>${j.done.length} / 6곳</span></div>
 <div class="hero"><b>1장 · 여섯 가지 놀이</b><h1>일곱 번째 초대장</h1><p>${note}</p><i></i><i></i></div>
 <div class="stage"><span>단계</span>${levels.map((s,i)=>button('level',i,s,i===g)).join('')}<small>어디부터든 좋아!</small></div>
 <div class="grid">${houses.map(([code,name],i)=>{
   const variant=firstVariant(j,i);
   return `<button class="house ${j.done.includes(i)?'done':''}" data-a="play" data-i="${i}"><em>${descriptor(i)}</em><span class="house-art">${pic(code)}${pic(houses[i][3]+'-ready','','helper')}</span><small>${name}</small><strong>${activityNames[0][i][variant]}</strong></button>`;
 }).join('')}</div>
 <button class="suggest" data-a="play" data-i="${next}"><span>${caption}</span><b>${next===6?'축제 결말 고르기':activityNames[0][next][firstVariant(j,next)]} ›</b></button>
 <div class="end"><button data-a="play" data-i="7">깃발 바꾸기 · ${j.gallery.length}</button><button data-a="play" data-i="6" class="go">축제 결말 고르기 ›</button></div>
 <div class="links"><a href="./season/?who=${who}&grade=${g}#2">2장 · 주문 읽고 과일 나누기 ›</a></div>
 <div class="links"><a href="../early/?who=${who}">학년별 문제 풀기</a><a href="../review/?who=${who}">풀이 기록 보기</a></div>`;
}
function header(title,read=true){
 return `<div class="head"><button data-a="back">‹ 놀이 목록</button><b>${title}</b>${read?'<button data-a="say">듣기</button>':`<span>${kid}</span>`}</div>`;
}
function newRun(i,variant){
 const q=card(i,book.grade,variant);
 return reviveRun({session:sessionId(),variant,order:arrange(q.order),water:q.compare==='water'?q.left[0]:q.left?.[0]===2?1:2,
  light:q.compare==='water'?1-q.left[1]:q.left?.[1]??0});
}
function start(i,again=false){
 const j=journey(),g=book.grade,rec=j.reviews[i];
 let saved=j.runs[i];
 if(saved){
  const v=card(i,g,saved.variant);
  if(!validInput(v,saved)||saved.order.length!==v.order||saved.order.some(n=>n>=v.order)||saved.solved&&wrong(v,saved))saved=null;
 }
 if(!saved||again||saved.solved&&overdue(rec)){
  const variant=overdue(rec)?1-rec.variant:saved?.variant??rec?.variant??0;
  saved=newRun(i,variant);
  j.runs[i]=saved;
 }
 run=saved;q=card(i,g,run.variant);
 persist();render();
}
const lights=(seq,asset='s-star')=>seq.map(n=>`<div class="lights">${pic(asset,asset==='s-star'?'별':'딸기').repeat(n)}</div>`).join('');
function post(v){
 const seal=journey().flags;
 const prefix=seal.length?`<div class="seal">내 깃발로 만든 봉인 ${icons(seal)}</div>`:'';
 return prefix+`<div class="cards">${v.order.map(i=>button('toggle',i,icons(q.seals[i])+`<i>${q.options[i]}</i>`,v.pick.has(i))).join('')}</div>`;
}
function library(v){
 const clue=q.g===2?q.context.replace(/[“”]/g,'').split('. ').map((t,i)=>button('underline',i,t,v.evidence.includes(i))).join(''):
  q.g===0?pic(critters[q.key][0],q.context):q.context;
 const recovered=journey().done.includes(0)&&!q.variant&&q.g!==2;
 return `<div class="rule ${q.g===2?'clues':''}">${recovered?'<small>우체국에서 온 쪽지</small>':''}${clue}</div><div class="row eye">${v.order.map(i=>{
   const [art,place,tag]=critters[i];
   return button('one',i,pic(art)+`<b>${names[i]}</b>`+(q.g?`<small>${place} · ${tag}</small>`:''),v.pick.has(i))
 }).join('')}</div>`;
}
function academy(v){
 return `<div class="sky">${lights(v.seq,q.asset)||`<span>${q.variant?'간식을 담아 봐.':'여기에 등불을 걸어 봐.'}</span>`}</div>
 <div class="rule">${q.unit} ${total(v)} / ${q.target}개 ${q.count?' · '+v.seq.length+' / '+q.count+'묶음':''}</div>
 <div class="row build">${q.sums.map(n=>button('add',n,pic(q.asset)+' +'+n)).join('')}${button('undo',0,'빼기')}</div>`;
}
const bloom=(w,l)=>l?3:w===1?1:2;
function potArt(w,l,solved){
 return `<span class="plant" style="--scale:${solved?.68+w*.13:1}">${pic('item-flower'+(solved?bloom(w,l):0),'요정꽃')}</span>`;
}
function garden(v){
 const draw=(edit,w,l)=>`<div class="pot"><b>${edit?'내 화분':'비교할 화분'}</b>${potArt(w,l,v.solved)}
 ${edit?button('water',0,'물 '+w+'방울 ↻'):`<div>물 ${w}방울</div>`}
 ${q.g===0?'':edit?button('light',0,(l?'햇빛':'그늘')+' ↻'):`<div>${l?'햇빛':'그늘'}</div>`}</div>`;
 const predict=q.g===0?'':`<div class="row predict"><span>어떻게 달라질까?</span>${button('predict',1,'크기',v.predicted===1)}${button('predict',2,'색',v.predicted===2)}</div>`;
 return `<div class="garden">${draw(false,...q.left)}${draw(true,v.water,q.g?v.light:q.left[1])}</div>${predict}`;
}
function closet(v){
 const limit=q.g?3:2,design=v.seq.length===limit?repeat(v.seq,q.g):v.seq;
 return `<div class="tape">${icons(design)||'여기에 무늬가 찍혀.'}</div><div class="row palette">${stamp.map((s,i)=>button('mark',i,pic(s,label[i]))).join('')}</div>
 <div class="row"><span>${v.seq.length} / ${limit}칸</span>${button('undo',0,'한 칸 지우기')}</div>`;
}
function harbor(v){
 return `<div class="rule">${q.context}</div>`+q.photos.map((a,r)=>`<div class="album" style="--n:${a.length}"><b>${q.times[r]}</b>${a.map((n,i)=>button('fish',r*3+i,`<span class="${r?'pm':''}">${pic('item-neon','물고기','fish')}</span><i>${stampIcon(n)}${label[n]}</i>`,v.pick.has(r*3+i))).join('')}</div>`).join('');
}
const tasks=[post,library,academy,garden,closet,harbor];
function ready(){
 if([0,1,5].includes(id))return run.pick.size>0;
 if(id===2)return run.seq.length>0;
 if(id===4)return run.seq.length===(q.g?3:2);
 return true;
}
function nextHouse(){
 const j=journey();
 for(let k=1;k<6;k++){const n=(id+k)%6;if(!j.done.includes(n)||overdue(j.reviews[n]))return n}
 return 6;
}
function render(){
 const v=run,next=nextHouse();
 app.innerHTML=`<section class="room">${header(q.name)}<div class="scene">
 <div class="speech">${pic(q.guide+(v.solved?'-glad':v.tone==='hint'?'-think':'-ready'))}<div><small>${id===1&&q.g===2&&!q.variant&&journey().done.includes(0)?'우체국 쪽지':q.title} · ${levels[q.g]}</small><h2>${q.prompt}</h2></div></div>
 <div class="toy" ${v.solved?'inert':''}>${tasks[id](v)}</div>
 <div class="status ${v.tone}" role="status"></div></div>
 <div class="actions"><button data-a="reset">${v.solved?'한 번 더':'비우기'}</button>
 ${v.solved?'<button data-a="back">모아보기</button>':button('hint',0,v.tries>=2?'예시':'도움')}
 <button class="go" data-a="${v.solved?'next':'check'}" ${v.solved||ready()?'':'disabled'}>${v.solved?(next===6?'축제 보기 ›':houses[next][1]+' ›'):id===4?'깃발 걸기':'확인'}</button></div></section>`;
 $('.status').textContent=v.msg||q.tip;
}

// Use the same per-child journal as the parent view. Incomplete selection
// changes are drafts. Hints and retries are recorded separately from scoring.
function log(event,ok=null,trigger='',explanation=''){
 const v=run,practice=id===4,isHint=event==='hint';
 const artwork=!isHint&&ok?(
  id===4?repeat(v.seq,q.g):id===2&&!q.variant?v.seq.slice():id===3?[bloom(v.water,q.g?v.light:q.left[1])]:null
 ):null;
 const notes=[q.context,v.predicted?'내 예상 · '+(v.predicted===1?'크기':'색'):'',q.id===1&&q.g===2&&v.evidence.length?'짚은 단서 '+v.evidence.map(n=>n+1).join(', '):'',explanation];
 recordTrace({who,source:'festival',subject:q.subject,skill:q.skill,itemId:q.itemId,session:v.session,
  ...(artwork?{artwork}:{}),event,trigger,assisted:isHint||v.hinted||v.tries>0,practice,correct:isHint||practice?null:ok,
  shownAt:v.shownAt,b:q.b,c:q.c,prompt:q.prompt,
  options:q.order?v.order.map(i=>q.options[i]):q.options,
  context:[q.name,levels[q.g],q.title,...notes].filter(Boolean).join(' / '),
  response:isHint?'':response(q,v),solution:q.solution});
}
function noteChoice(kind,title,reply,artwork){
 recordTrace({who,source:'festival',subject:'life',skill:title,itemId:`festival-${kind}-${book.grade}-0`,
  artwork,session:sessionId(),event:'answer',assisted:false,correct:null,practice:true,b:null,c:0,prompt:title,response:reply,solution:'자유 선택'});
}
function showMe(){
 if(id===0)return '이 조합을 찾아봐. '+q.key.map(i=>q.options[i]).join(' 그리고 ');
 if(id===1)return q.g?'사는 곳과 배지가 모두 맞는 건 '+names[q.key]+'야. 그림을 짚어 봐.':'생김새가 같은 '+names[q.key]+'를 찾아봐.';
 if(id===2){
  const example=(q.variant?['2 + 2','5 + 3 + 2','6 + 4 + 2 + 2']:['2 + 2 + 1','5 + 3 + 3','6 + 4 + 4 + 2'])[q.g];
  return '비우고 '+example+' 순서로 놓아 봐.';
 }
 if(id===3)return q.compare==='same'?q.solution+'로 맞춰 봐.':q.compare==='water'?'빛은 왼쪽처럼 맞추고, 물은 한 방울만 줘.':'물은 왼쪽과 똑같이 맞추고 빛만 바꿔 봐.';
 if(id===5){
  const extra=q.photos[1].filter(x=>!q.photos[0].includes(x));
  return '위쪽을 모두 골라 봐.'+(extra.length?' 아래에서는 '+legend(extra)+' 표식만 더해.':' 아래쪽에는 모두 같은 친구들이야.');
 }
 return q.hint;
}
function finish(){
 if(!ready()||run.solved)return;
 const v=run,j=journey(),issue=wrong(q,v);
 log(v.tries?'retry':'answer',!issue);
 if(issue){
  v.tries++;v.msg=v.tries>=2?'이번에는 예시를 눌러 같이 해 보자.':issue;v.tone='hint';v.hinted=true;
  log('hint',null,'auto',v.msg);v.shownAt=Date.now();
  return;
 }
 if(id===2&&!q.variant)j.lights=[...v.seq];
 if(id===3)j.bloom=bloom(v.water,q.g?v.light:q.left[1]);
 if(id===4){
  j.flags=repeat(v.seq,q.g);
  j.gallery=[...j.gallery.filter(x=>x.join()!==j.flags.join()),j.flags.slice()].slice(-8);
 }else j.reviews[id]=schedule(j.reviews[id],v);
 if(!j.done.includes(id))j.done.push(id);
 v.solved=true;v.msg=q.yes;v.tone='ok';
}
const endings=['항구에 두 가지 무대를 준비했어. 어느 쪽이 좋을까?','“물 위로 반짝이는 별이 보여. 나도 물결로 별을 그릴게!”','“바람에 펄럭이는 깃발이 보여! 나도 꼬리를 흔들어 답할게.”'];
function festival(){
 const v=journey(),flags=v.flags.length?v.flags:[0,1,3,0,1,3],stars=v.lights.length?v.lights:[1,2,1];
 const tape=`<div class="tape">${icons(flags)}</div>`,line=`<div class="sky">${lights(stars)}</div>`;
 const flower=v.bloom?pic('item-flower'+v.bloom,'정원의 요정꽃','bloom'):'';
 app.innerHTML=`<section class="room">${header(v.ending?`<a class="nav" href="./season/?who=${who}&grade=${book.grade}#2">2장 · 야시장 ›</a>`:'물가의 축제')}<div class="scene">
 <div class="speech">${pic('harbor')}<div><small>${kid}의 초대장 · ${v.done.length} / 6곳</small><h2>${v.ending?'고래가 답장을 보냈어!':'고래가 물에서도 축제를 보려면?'}</h2></div></div>
 <div class="toy"><div class="sea ending${v.ending}">${v.ending===2?tape:line}
 <div class="guests">${flower}${pic('c-whale','초대받은 고래','whale')}${v.done.includes(5)?pic('item-neon','손님 명단의 물고기','guest'):''}</div>
 ${v.ending===2?line:tape}</div></div>
 <div class="status ok" role="status">${endings[v.ending]}</div></div>
 <div class="actions">${button('ending',1,'등불을 물에 비추기',v.ending===1)}${button('ending',2,'깃발을 높이 달기',v.ending===2)}</div></section>`;
}
function gallery(){
 const j=journey();
 app.innerHTML=`<div class="head">${button('back',0,'‹ 놀이 목록')}<b>${kid}의 깃발</b><span>${levels[book.grade]}</span></div>
 <h2>어떤 무늬로 고래를 반길까?</h2>
 <p class="note">새로 만든 깃발을 여덟 개까지 간직해. 누르면 축제에 걸려.</p>
 <div class="gallery">${j.gallery.map((arr,i)=>button('hang',i,icons(arr),j.flags.join()===arr.join())).reverse().join('')}</div>
 <div class="actions">${button('create',4,'새로 만들기')}${button('play',6,'축제로 ›')}</div>`;
}
function route(){
 stop();
 id=links.indexOf(location.hash.slice(1));run=null;q=null;
 if(id<0)home();else if(id===6)festival();else if(id===7)gallery();else start(id);
 document.title=(q?.title||['물가의 축제','나만의 깃발'][id-6]||'일곱 번째 초대장')+' · 마법마을';
 window.scrollTo(0,0);
 const title=$('h1,h2');if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
}
function go(index){
 const hash=links[index]?'#'+links[index]:'#home';
 if(location.hash!==hash)history.replaceState(null,'',location.pathname+hash);
 route();
}
function refresh(){
 if(learner()!==who){location.replace('../village/');return}
 book=loadBook(who);route();
}
app.addEventListener('click',e=>{
 const b=e.target.closest('button[data-a]');
 if(!b||b.disabled||!b.isConnected)return;
 if(learner()!==who)return refresh();
 const a=b.dataset.a,i=Number(b.dataset.i),j=journey();
 if(a==='say'){speak();return}
 stop();
 if(a==='back')return go(-1);
 if(a==='level'&&levels[i]){book.grade=i;persist();return home()}
 if(a==='play')return go(i);
 if(a==='create'){
  if(j.runs[4]?.solved)delete j.runs[4];
  persist();return go(4);
 }
 if(a==='hang'&&j.gallery[i]){
  j.flags=j.gallery[i].slice();
  noteChoice('choice','축제에 건 깃발',legend(j.flags),j.flags.slice());persist();return go(6);
 }
 if(a==='ending'&&id===6){
  if(j.ending!==i){
   j.ending=i;noteChoice('finale','고래에게 보여 줄 무대',b.textContent,[i]);
   persist();
  }
  return festival();
 }
 if(!run)return;
 if(a==='next'&&run.solved)return go(nextHouse());
 if(a==='reset'){
  if(run.solved)return start(id,true);
  // Clearing the manipulatives cannot turn assisted work into an independent answer.
  const old=run;run=newRun(id,old.variant);
  Object.assign(run,{session:old.session,tries:old.tries,hinted:old.hinted,shownAt:old.shownAt,order:old.order});
  j.runs[id]=run;persist();render();return;
 }
 if(run.solved)return;
 run.msg='';run.tone='';
 if(a==='toggle'||a==='fish'){
  if(run.pick.has(i))run.pick.delete(i);else run.pick.add(i);
 }
 if(a==='one')run.pick=new Set([i]);
 if(a==='underline')run.evidence=run.evidence.includes(i)?run.evidence.filter(x=>x!==i):run.evidence.concat(i);
 if(a==='water')run.water=run.water%3+1;
 if(a==='predict')run.predicted=run.predicted===i?0:i;
 if(a==='light')run.light=1-run.light;
 if(a==='undo')run.seq.pop();
 if(a==='add'){
  if(run.seq.length<(q.count||5))run.seq.push(i);else run.msg='빼기를 눌러 마지막 묶음을 바꿔 봐.';
 }
 if(a==='mark'){
  if(run.seq.length<(q.g?3:2))run.seq.push(i);else run.msg='한 칸 지우기를 누르면 바꿀 수 있어.';
 }
 if(a==='hint'){run.msg=run.tries>=2?showMe():q.hint;run.tone='hint';run.hinted=true;log('hint',null,'request',run.msg)}
 if(a==='check')finish();
 persist();render();
 const focus=run.solved?'[data-a=next]':`[data-a="${a}"]${Number.isNaN(i)?'':`[data-i="${i}"]`}`;
 $(focus)?.focus({preventScroll:true});
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&id>=0)go(-1)});
addEventListener('pagehide',stop);
addEventListener('storage',event=>{
 if(event.key===LEARNER_KEY&&learner()!==who)return refresh();
 if(event.key===keyFor(who)||event.key===null)refresh();
});
addEventListener('pageshow',e=>{if(e.persisted)refresh()});
let today=schoolDay();
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)stop();
 else if(today!==schoolDay()){today=schoolDay();refresh()}
});
await restoreIndex(who);
if(learner()===who){persist();route()}else refresh();
