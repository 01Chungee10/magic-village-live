// Run with an empty profile. Block remote data writes during production smoke checks.
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:18711/').replace(/\/?$/,'/');
(async()=>{
 const browser=await (process.env.KIT?webkit:chromium).launch(), errors=[];
 try{
  for(const who of ['tae','se']){
   const page=await browser.newPage({locale:'ko-KR',hasTouch:true,isMobile:true,viewport:{width:390,height:844},reducedMotion:'reduce'});
   const tap=s=>page.locator(s).first().tap();
   const text=s=>page.locator(s).first().innerText();
   const wait=s=>page.waitForSelector(s);
   page.setDefaultTimeout(18000);
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))errors.push(r.url())});
   await page.route('**/*',route=>['GET','HEAD'].includes(route.request().method())?route.continue():route.abort());
   await page.goto(base+'early/?who='+who+'&v=71#fit/ma/keep');
   const history=[];
   for(let i=1;i<=6;i++){
    await wait('.paper[data-mode=continuous] .task');
    assert.equal(await text('.qtop b'),i+'번');
    assert.equal(await text('.qindex'),String(i).padStart(2,'0'));
    if(i===4){
     const stem=await text('#ask');
     await tap('.qtop a');await wait('.study-home');
     await page.reload();await wait('[data-continue]');
     await tap('[data-continue]');await wait('.task');
     assert.equal(await text('.qtop b'),'4번');
     assert.equal(await text('#ask'),stem);
    }
    const item=await page.evaluate(async who=>{
     const r=JSON.parse(localStorage.getItem('magic-village-fit-v1:'+who+':ma'));
     const {nodes}=await import('./path.js?v=65');
     const {earlyItem}=await import('../platform/route-irt.js?v=60');
     const n=nodes[r.key],slot=r.queue[0];
     return {...earlyItem(r.key,n,slot),q:n.items[slot],grade:n.g};
    },who);
    if(i===1)assert.equal(item.grade,who==='tae'?2:0);
    if(i===4&&who==='tae'){
     assert.equal(item.key,history[2].key);
     assert.ok(item.b<history[2].b);
    }
    if(i===3){await tap('[data-hint]');await wait('.instruction.help')}
    const q=item.q;
    let option='';
    if(q.answer!=null){
     for(const d of String(q.answer))await tap('[data-digit="'+d+'"]');
     assert.equal(await text('output'),String(q.answer));
    }else{
     option=await text('[data-pick="0"] .option-no');
     for(let j=0;j<(q.order?.length||q.pick||1);j++)await tap('[data-pick="'+j+'"]');
    }
    await tap('[data-send]');await wait('.feedback[data-result="ok"]');
    assert.equal(await text('.feedback strong'),i===3?'힌트를 보고 맞혔습니다.':'정답입니다.');
    assert.ok((await text('.feedback .correct')).includes(option||String(q.answer)));
    assert.ok((await text('.feedback p')).includes('풀이'));
    assert.equal(await page.locator('[data-stop]').count(),i%3===0?1:0);
    history.push(item);
    await tap(i===6?'[data-stop]':'[data-next]');
   }
   await wait('.paper-end');
   assert.equal(await page.locator('.stamps li').count(),3);
   assert.match(await text('.celebrate'),/총 6문제/);
   const rows=await page.evaluate(async who=>(await import('../platform/trace.js?v=60')).readAll(who),who);
   assert.equal(rows.filter(x=>x.independent).length,5);
   assert.equal(rows.filter(x=>x.event==='hint').length,1);
   await tap('.paper-end .more-paper');
   await wait('.paper[data-mode=continuous] .task');
   assert.equal(await text('.qtop b'),'1번');
   await page.goto(base+'early/?who='+who+'#try/ma-data-2/2');
   await wait('.data-grid');assert.equal(await page.locator('th[scope=col]').count(),4);
   assert.ok((await text('table')).includes('단팥빵'));
   console.log('PASS',who,history.map(q=>q.itemId).join(' '),'6 answers, 5 independent, resume, table');
   await page.context().close();
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
