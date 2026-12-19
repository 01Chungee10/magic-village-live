const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=(process.argv[2]||'http://127.0.0.1:18668/').replace(/\/?$/,'/');
(async()=>{
 const b=await chromium.launch(); const issues=[];
 try{
 const p=await b.newPage({viewport:{width:390,height:844},locale:'ko-KR',isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 p.on('pageerror',e=>issues.push(e.message)); p.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url())});
 p.setDefaultTimeout(20000);
 for(const who of ['se','tae']){
  await p.goto(root+'learning.html?who='+who);await p.waitForSelector('.library-home');await p.evaluate(()=>document.fonts.ready);
  const featured=p.locator('.owl-go');
  if(await featured.getAttribute('data-game')!==(who==='tae'?'growth-math-4':'snack-count'))
   issues.push('Wrong first math activity for '+who);
  const sizes=[[320,568],[360,640],[375,667],[390,844],[568,320],[667,375],[768,1024],[782,600],[844,390],[1024,768],[1280,720]];
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   if(process.env.SCREEN_DIR&&[320,390,844].includes(width))await p.screenshot({path:process.env.SCREEN_DIR+'/school-'+who+'-'+width+'.jpg',quality:57});
   const faults=await p.evaluate(who=>{
    const bad=[];
    function inspect(s){for(const btn of document.querySelectorAll(s)){
     if(!btn.getClientRects().length)continue;const r=btn.getBoundingClientRect();
     const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
     if(r.left<0||r.right>innerWidth+1||r.height<43||btn.scrollWidth>btn.clientWidth+1||btn.scrollHeight>btn.clientHeight+2||((r.y+r.height/2)<innerHeight && !btn.contains(el)))bad.push([btn.textContent,r.width,r.height,btn.scrollWidth,btn.clientWidth,el?.className]);
    }}
    inspect('.header .nav button,.header .nav summary,.header .user-controls button,.owl-go,.seed-tree-link,.picture-games button,.fit-link,.shelf-story,.shelf-subject button');
    if(who==='se'){
      const more=document.querySelector('.other-lessons');more.open=true;
      inspect('.other-lessons button');more.open=false;
    }
    if(document.documentElement.scrollWidth>innerWidth+1)bad.push('document');
    return bad;
   },who);
   if(faults.length)issues.push([who,width,faults]);
  }
  await p.setViewportSize({width:390,height:844});
  await p.tap('[data-subject=math]');await p.waitForSelector('.shelf-subject [aria-pressed=true][data-subject=math]');
  if(await p.locator('button.grade-lab[data-game=magic-g5-challenge]').count())issues.push('Unexpected direct 5th grade promotion.');
  await p.tap('button[data-subject=all]');
  if(who==='se'){
    await p.tap('.other-lessons summary');await p.tap('.other-lessons [data-action=workbooks]');await p.waitForSelector('.workbook-screen');
    await p.tap('.nav [data-action=home]');await p.waitForSelector('.picture-games');
    await p.tap('.picture-games [data-game=growth-korean-1]');await p.waitForSelector('body[data-view=quiz]');
  }else{
    for(const [subject,id] of [['korean','growth-korean-4'],['english','growth-english-3'],['all','growth-math-4']]){
      await p.tap('button[data-subject='+subject+']');await p.waitForSelector('.owl-go[data-game='+id+']');
    }
    await p.tap('.nav [data-action=workbooks]');await p.waitForSelector('.workbook-screen');
    if(await p.inputValue('#grade-select')!=='G2')issues.push('Wrong initial workbook grade');
    await p.tap('.nav [data-action=home]');await p.waitForSelector('.fit-link');
    await p.tap('.fit-link');await p.waitForSelector('.task');
    if(!p.url().includes('#fit/ma'))issues.push('fit misroute');
    if(!(await p.textContent('.qtop span')).includes('초2'))issues.push('Wrong adaptive entry grade');
  }
  console.log(who,sizes.length,'sizes and route checks done');
 }
 }finally{await b.close()}
 console.log('Issues',JSON.stringify(issues));
 if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
