const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const root=(process.argv[2]||'http://127.0.0.1:18711/').replace(/\/?$/,'/');
(async()=>{
 const browser=await chromium.launch(),errors=[];
 try {
  for(const [who,course,subject] of [['tae','growth-math-4','math'],['se','growth-korean-1','korean']]){
   const page=await browser.newPage({viewport:{width:375,height:667},locale:'ko-KR',hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>['GET','HEAD'].includes(route.request().method())?route.continue():route.abort());
   page.setDefaultTimeout(14000);
   await page.goto(root+'learning.html?who='+who+(who==='tae'?'&subject=math':'&game='+course)+'&v=71');
   if(who==='tae')await page.tap('.owl-go[data-game=growth-math-4]');
   await page.waitForSelector('.school-paper .prompt');
   const data=await page.evaluate(async course=>(await fetch('./games/'+course+'/game.json')).json(),course);
   for(let i=0;i<8;i++){
    await page.waitForSelector('.school-paper .prompt');
    const round=await page.evaluate(async course=>(await import('./platform/progress.js')).gameProgress(course).round,course);
    const q=data.questions.find(q=>q.id===round.ids[i]);
    assert.equal(round.index,i);
    assert.ok(q);
    await page.tap('.answer[data-choice="'+q.answer+'"]');
    await page.tap('[data-action=confirm-choice]');
    await page.waitForSelector('.school-paper#feedback.success');
    await page.tap('[data-action=next]');
    if(i===round.ids.length-1)break;
   }
   const link=page.locator('.recap-actions [data-action=play]');
   await link.waitFor({state:'visible'});
   assert.match(await link.textContent(),/맞춤 문제 계속 풀기/);
   const id=await link.getAttribute('data-game');
   const game=await page.evaluate(async id=>(await (await fetch('./games/catalog.json')).json()).find(x=>x.id===id),id);
   assert.equal(game.subject,subject);
   if(who==='tae')assert.notEqual(id,course);
   if(process.env.SCREEN_DIR)await page.screenshot({path:process.env.SCREEN_DIR+'/recap-'+who+'.jpg'});
   await link.tap();
   await page.waitForSelector('.school-paper .prompt');
   assert.equal(await page.innerText('.studio-title'),'01');
   console.log('PASS',who,course,'→',id);
   await page.context().close();
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
