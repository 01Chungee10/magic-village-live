// The clock and records belong only to a disposable browser context.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:18761/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage({viewport:{width:375,height:667},locale:'ko-KR',hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('response',r=>{if(r.status()>=400)errors.push(String(r.status())+' '+r.url())});
  p.setDefaultTimeout(16000);
  const tap=sel=>p.locator(sel).first().tap(),wait=sel=>p.waitForSelector(sel);
  const jump=async path=>p.goto(base+path,{waitUntil:'load'});
  const fit=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('magic-village-fit-v1:tae:ma')));
  const idx='mv-trace-items-v1:tae:early:math';
  const flow=()=>p.evaluate(async()=> (await import('../platform/trace.js?v=60')).readAll('tae'));
  async function shot(name){
   if(process.env.SCREEN_DIR)await p.screenshot({path:process.env.SCREEN_DIR+'/'+name+'.jpg',quality:78});
  }
  async function solve(r){
   const q=await p.evaluate(async r=>(await import('./path.js?v=60')).nodes[r.key].items[r.queue[0]],r);
   if(q.answer!=null){
    for(const d of String(q.answer))await tap('[data-digit="'+d+'"]');
   }else for(let i=0;i<(q.pick||q.order?.length||1);i++)await tap('[data-pick="'+i+'"]');
   await tap('[data-send]');await wait('.feedback');
  }
  await p.addInitScript(()=>{
    const origin=Date.parse('2026-12-14T11:00:00+09:00');
    Date.now=()=>origin+Number(localStorage.getItem('testOffset')||0)+Math.round(performance.now());
  });
  await jump('early/?who=tae&grade=1#fit/ma');
  await wait('.task');
  const first=await fit();assert.equal(first.key,'ma-shape-1');
  const count=await p.evaluate(async r=>(await import('./path.js?v=65')).nodes[r.key].items[r.queue[0]].pick||1,first);
  for(let j=1;j<=count;j++)await tap('[data-pick="'+j+'"]');
  await tap('[data-send]');await wait('.hinted');
  if(count>1)await tap('[data-pick="'+count+'"]');
  await tap('[data-pick="0"]');await tap('[data-send]');await wait('.feedback');
  await tap('[data-next]');await wait('.task');
  const bridge=await fit();
  assert.equal(bridge.key,first.key);assert.equal(bridge.queue[0],4);
  await solve(bridge);await tap('[data-next]');await wait('.task');await solve(await fit());await tap('[data-next]');
  await wait('.stamps li');
  assert.equal(await p.locator('.stamps li').count(),3);
  await shot('stamps');
  const current=await flow();
  assert.equal(current.length,5);assert.equal(current.filter(x=>x.independent).length,3);
  assert.equal(current.filter(x=>x.trigger==='auto').length,1);
  const former=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),idx);
  await p.evaluate(k=>localStorage.removeItem(k),idx);
  await jump('early/?who=tae');await wait('.adapt-link');
  assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),idx),former);
  await jump('review/?who=tae');await wait('#plan .next-concept');
  assert.match(await p.locator('#plan .next-concept p').first().textContent(),/다시 풀어 맞혔어요/);
  await p.selectOption('#result','automatic');
  assert.equal(await p.locator('details.record').count(),1);
  await p.selectOption('#result','requested');
  assert.equal(await p.locator('details.record').count(),0);
  await p.evaluate(()=>localStorage.setItem('testOffset','86400000'));
  await jump('early/?who=se');await wait('.hero');
  await jump('review/?who=tae');await wait('#plan .next-concept');
  await p.evaluate(()=>document.fonts.ready);
  assert.match(await p.locator('.plan-stats b').first().innerText(),/1개/);
  for(const w of [320,375,1024]){
   await p.setViewportSize({width:w,height:w===1024?768:750});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await shot('review'+w);
  }
  await p.setViewportSize({width:375,height:667});
  await p.locator('details.record summary').first().click();
  assert.match(await p.locator('details.record[open] a').first().getAttribute('href'),/who=tae#try/);
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sparkle-learner-v1')).id),'se');
  await tap('#plan .next-concept a');await wait('.task');
  const run=await p.evaluate(k=>JSON.parse(localStorage.getItem('magic-village-early-v1:tae')).runs[k],first.key);
  // The adaptive third question may already have used transfer slot 5.
  const tried=current.filter(x=>x.event==='answer').map(x=>x.itemId);
  const alternative=[5,2].find(slot=>!tried.includes(first.key+':'+slot));
  assert.notEqual(alternative,undefined);
  assert.equal(run.queue[0],alternative);assert.equal(run.reason,'revisit');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sparkle-learner-v1')).id),'tae');
  await p.reload();await wait('.task');await solve({...run,key:first.key});
  await jump('review/?who=tae');await wait('#plan .next-concept');
  assert.equal(await p.locator('.plan-stats b').last().innerText(),'1개');
  assert.equal(await p.locator('.plan-stats b').first().innerText(),'0개');
  assert.equal((await flow()).length,6);
  assert.deepEqual(errors,[]);
  console.log('PASS missed item, corrected retry, alternate support, history rebuilt, next day transfer, profile switch and parent view');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
