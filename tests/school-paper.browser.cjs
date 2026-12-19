const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const root=(process.argv[2]||'http://127.0.0.1:18736/').replace(/\/?$/,'/');
(async()=>{
 const browser=await chromium.launch(), errors=[];
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},locale:'ko-KR',hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5500);
  for (const [who,name] of [['tae','math'],['se','growth-math-1'],['tae','korean'],['tae','english'],['se','block-patterns'],['tae','magic-g5-challenge']]){
   await page.goto(root+'learning.html?who='+who+(name.includes('-')?'&game=':'&subject=')+name);
   if(!name.includes('-'))await page.tap('.owl-go');
   await page.waitForSelector('.school-paper');
   await page.evaluate(()=>document.fonts.ready);
   assert.equal(await page.locator('.school-paper .prompt').count(),1);
   assert.equal(await page.locator('.school-paper .response-prompt').count(),0);
   assert.match(await page.locator('.school-paper .studio-title').textContent(),/^\d{2}$/);
   for (const [width,height] of [[320,568],[768,1024],[390,844]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(180);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(process.env.SCREEN_DIR)await page.screenshot({path:process.env.SCREEN_DIR+'/school71-'+name+'-'+width+'.jpg',quality:72});
   }
   console.log(who,name,await page.locator('.school-paper .prompt').textContent());
   const choices=page.locator('.school-paper button.answer:visible');
   if(await choices.count()){
    const numbers=await page.locator('.school-paper .answer-num').allTextContents();
    assert.deepEqual(numbers,numbers.map((_,i)=>String(i+1)));
    const selected=await choices.first().locator('.choice-label').count() ?
      await choices.first().locator('.choice-label').textContent() : null;
    await choices.first().tap();
    await page.tap('.school-paper [data-action=confirm-choice]');
    await page.waitForSelector('.school-paper#feedback');
    assert.equal(await page.locator('#why-heading').textContent(),'풀이');
    if(selected&&name!=='block-patterns'){
     assert.equal(await page.locator('#feedback dd').first().textContent(),selected);
    }
    await page.tap('[data-action=next]');
    await page.waitForSelector('.school-paper .prompt');
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
