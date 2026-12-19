// Isolated profiles. These checks do not use or write a real child's progress.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:18758/';
const errors=[];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await b.newPage({locale:'ko-KR',hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  p.setDefaultTimeout(22000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  const goto=async url=>{await p.goto(base+url,{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready)};
  const tap=sel=>p.locator(sel).first().tap();
  const wait=sel=>p.waitForSelector(sel);
  const pick=async i=>tap('[data-pick="'+i+'"]');
  const id=who=>'magic-village-early-v1:'+who;
  const state=who=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),id(who));
  const send=async()=>{await tap('[data-send]');await wait('.feedback')};
  async function solve(){
    await wait('.task');
    const [k,i]=await p.evaluate(()=>location.hash.split('/').slice(1));
    const data=await p.evaluate(async({k,i})=>{
      const {nodes}=await import('./path.js');
      const who=JSON.parse(localStorage.getItem('sparkle-learner-v1')).id;
      const r=JSON.parse(localStorage.getItem('magic-village-early-v1:'+who)).runs[k];
      const q=nodes[k].items[i==null?r.queue[r.i]:Number(i)];
      return [q.order?.length||q.pick||1,q.answer];
    },{k,i});
    if(data[1]!=null){for(const d of String(data[1]))await tap('[data-digit="'+d+'"]')}
    else for(let j=0;j<data[0];j++)await pick(j);
    await send();
    assert.match(await p.locator('.feedback strong').textContent(),/정답입니다|다시 풀어 맞혔습니다|힌트를 보고 맞혔습니다/);
    await tap('[data-next]');
  }
  await goto('');
  assert.equal(await p.locator('a,button,nav').count(),4);
  assert.equal(await p.locator('#village-music button[aria-label=배경음악]').count(),1);
  await tap('[data-person=se]');await tap('#entry-village-link');
  await wait('#town-map[data-who=se]');await tap('[data-house=academy]');
  await tap('#places [data-visit="../early/"]');await wait('.branches');
  assert.equal(await p.locator('.branches .seed').count(),36);
  assert.equal(await p.locator('.prefs [aria-pressed=true]').innerText(),'유치');
  await tap('.hero .gold');await wait('.sets');
  await tap('[data-dot="1"]');await pick(0);
  await p.reload();await wait('[data-pick="0"][aria-pressed=true]');
  await wait('[data-dot="1"][aria-pressed=true]');
  await send();await p.reload();await wait('.feedback');await tap('[data-next]');
  await solve();await solve();await wait('.celebrate');
  let rec=(await state('se')).progress['ma-count-0'];assert.equal(rec.level,2);assert.equal(rec.independent,3);
  console.log('PASS entrance, walk, restart from pending choice & feedback, unaided round');
  await p.evaluate(k=>{
    const s=JSON.parse(localStorage.getItem(k));s.progress['ma-count-0'].due-=1;localStorage.setItem(k,JSON.stringify(s))
  },id('se'));
  await p.reload();await tap('.endlinks a:first-child');await tap('.hero .gold');
  await wait('.quiz');assert.match(await p.locator('.prompt small').innerText(),/다시 떠올리기/);
  await solve();await solve();await wait('.celebrate');rec=(await state('se')).progress['ma-count-0'];
  assert.equal(rec.level,3);assert.equal(rec.due-rec.day,3);
  await goto('learning.html?who=tae');await tap('.seed-tree-link');await wait('.hero');
  assert.match(await p.locator('.hero b').innerText(),/태희/);
  assert.equal(Object.keys((await state('tae')).progress).length,0);
  await tap('[data-key=ma-count-1]');await wait('.keys');
  await tap('[data-digit="0"]');await tap('[data-send]');await wait('.instruction.help');
  await tap('[data-erase]');await solve();await wait('.task');
  assert.equal((await state('tae')).runs['ma-count-1'].queue[1],0);
  await solve();await solve();await wait('.celebrate');
  assert.equal((await state('tae')).progress['ma-count-1'].level,1);
  assert.equal((await state('se')).progress['ma-count-0'].level,3);
  console.log('PASS delayed review, learning hub, two profiles, assisted round & scaffold');
  await tap('.endlinks a:first-child');await tap('[href="#map"]');
  await wait('.mapgrid');assert.equal(await p.locator('.sheet').count(),29);
  for(const [s,count] of [['ma',12],['kr',5],['lf',5],['en',4],['hj',3]]){
    await tap('[data-subject='+s+']');assert.equal(await p.locator('.chosen .sheet').count(),count);
    await tap('.chosen .ladder a');await wait('.path .life');
    await tap('.list a:nth-child(2)');await solve();await wait('.bankgrid');
    assert.equal(await p.locator('.bankgrid .list').count(),count);
    await tap('[href="#map"]');await wait('.chosen');
  }
  const total=await p.evaluate(async()=>{
    const {nodes}=await import('./path.js');
    const done={};let count=0;
    for(const [k,n] of Object.entries(nodes)) for(const [idx,q] of n.items.entries()){
      history.replaceState(null,'','#try/'+k+'/'+idx);dispatchEvent(new HashChangeEvent('hashchange'));
      const hit=s=>document.querySelector(s).click();
      let type;
      if(q.answer!=null){type='number';for(const d of String(q.answer))hit('[data-digit="'+d+'"]')}
      else{type=q.order?'order':q.pick?'multi':'single';for(let j=0;j<(q.order?.length||q.pick||1);j++)hit('[data-pick="'+j+'"]')}
      hit('[data-send]');
      if(document.querySelector('.feedback strong')?.textContent!=='정답입니다.')throw Error(k+' '+idx);
      done[type]=(done[type]||0)+1;count++;
    }
    return {done,count};
  });
  assert.equal(total.count,522);console.log('PASS all five subjects, graded in DOM',total);
  assert.equal((await state('tae')).progress['ma-count-1'].rounds,1);
  await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('storage unavailable')}}));
  await goto('early/?who=se');await wait('.warning');await tap('.hero .gold');await wait('.task');await pick(0);await send();await wait('.feedback');
  console.log('PASS no storage');
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
