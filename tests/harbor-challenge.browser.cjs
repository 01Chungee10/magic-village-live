// Disposable context only. No interaction with family codes or real records.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const root=(process.argv[2]||'http://127.0.0.1:18712/').replace(/\/?$/,'/');
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:375,height:667},locale:'ko-KR',hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    p.setDefaultTimeout(20000);
    const go=path=>p.goto(root+path,{waitUntil:'domcontentloaded'});
    const tap=s=>p.locator(s).first().tap();
    const act=a=>tap('[data-action="'+a+'"]');
    const read=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
    const key='moon-post-v1:tae';
    await go('moon-post/?who=tae');
    await p.waitForSelector('[data-friend="1"]');
    assert.equal((await read(key)).drafts.hard.variant,2);
    await tap('[data-friend="1"]');
    await tap('[data-add=crystal]');
    await p.reload();
    await p.waitForSelector('[data-pack]');
    assert.deepEqual((await read(key)).drafts.hard.bag,['crystal']);
    await tap('[data-add=crystal]');
    await tap('[data-add=strawberry]');await tap('[data-add=strawberry]');
    await tap('[data-pack]');
    assert.match(await p.locator('.speech').textContent(),/5칸/);
    await tap('[data-road="1"]');await tap('[data-say="0"]');await tap('[data-next]');
    const next=await read(key);
    assert.equal(next.completed,1);assert.equal(next.drafts.hard.variant,0);
    await go('moon-post/?who=se');await p.waitForSelector('[data-friend]');
    const se=await read('moon-post-v1:se');
    assert.equal(se.level,'easy');assert.equal(se.drafts.easy.variant,0);
    await go('moon-post/?who=tae');await p.waitForSelector('[data-friend]');
    assert.equal((await read(key)).drafts.hard.variant,0);
    console.log('PASS two-condition first delivery, limited route, existing bag, next letter and separate sibling');

    const garden=()=>read('fairy-math-garden-v1');
    await go('fairy-math-garden/?course=length&who=tae');
    await act('start');
    for(let i=0;i<5;i++){
      await p.waitForSelector('.bench-story');
      const s=(await garden()).profiles.tae.active;
      assert.equal(s.level,1);assert.equal(s.index,i);
      if(!i)assert.equal(s.ids[0],'length-09');
      const answer=await p.evaluate(async id=>(await import('./questions.js')).QUESTIONS.find(q=>q.id===id).answer,s.ids[i]);
      await tap('[data-action=bench-page][data-page="2"]');
      await tap('[data-choice="'+answer+'"]');
      await act('confirm-garden');
      if(i<2)await act('explain-next');
      await act('next');
    }
    await p.waitForSelector('[data-action=challenge]');
    assert.equal((await garden()).profiles.tae.level,1);
    await act('challenge');
    assert.match(await p.locator('.lesson-intro h1').textContent(),/75%/);
    await p.locator('#portion').evaluate(el=>{el.value='25';el.dispatchEvent(new Event('input',{bubbles:true}))});
    assert.match(await p.locator('#concept-result').textContent(),/찾았어요/);
    await act('start');
    const after=(await garden()).profiles;
    assert.equal(after.tae.active.level,2);assert.equal(after.se.level,1);
    assert.equal(after.tae.sessions,1);assert.equal(after.se.sessions,0);
    assert.equal(Object.keys(after.tae.records).length,5);
    await go('fairy-math-garden/?course=length&who=se');await act('start');
    assert.equal((await garden()).profiles.se.active.ids[0],'length-03');
    await go('fairy-math-garden/?course=length&who=tae');await act('start');
    assert.deepEqual((await garden()).profiles.tae.active,after.tae.active);
    assert.deepEqual(errors,[]);
    console.log('PASS five independent conversions, optional percentage lesson, 25% left, resume, no extra stars or sibling change');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,1300));process.exitCode=1});
