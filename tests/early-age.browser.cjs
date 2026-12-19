// Use a fresh device profile. Never load a family account for these checks.
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:18668/').replace(/\/?$/,'/');
const sizes=[[320,568],[375,667],[390,844],[568,320],[667,375],[844,390],[768,1024],[1024,768],[1280,800]];
(async()=>{
 const browser=await (process.env.KIT?webkit:chromium).launch();
 try{
  const p=await browser.newPage({locale:'ko-KR',viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  p.setDefaultTimeout(18000);
  const tap=s=>p.locator(s).first().tap(),wait=s=>p.waitForSelector(s);
  async function home(who){
   await p.goto(base+'early/?who='+who);await wait('.study-home');await p.evaluate(()=>document.fonts.ready);
  }
  async function measure(name,width,height){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const issues=await p.evaluate(()=>{
    const out=[];
    if(document.documentElement.scrollWidth>innerWidth+1)out.push('page width');
    if(document.querySelector('.quiz')&&document.documentElement.scrollHeight>innerHeight+1)out.push('quiz height');
    for(const el of document.querySelectorAll('.top a,.hero .gold,.picture-choices button,.learning-plan a,.adapt-link,.prefs button,.more-choices summary,.subjects button,.qbar button,.options button')){
     const rect=el.getBoundingClientRect();
     if(!rect.width||!rect.height)continue;
     if(rect.left<0||rect.right>innerWidth+1||rect.width<43||rect.height<43||el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)out.push(el.textContent+' '+[rect.x,rect.y,rect.width,rect.height,el.scrollWidth,el.clientWidth]);
    }
    return out;
   });
   assert.deepEqual(issues,[],name+' '+width+' '+issues.join(', '));
   if(process.env.SCREEN_DIR&&[320,390,768,1280].includes(width))
    await p.screenshot({path:process.env.SCREEN_DIR+'/age-'+name+'-'+width+'.jpg',quality:72,animations:'disabled'});
  }
  await home('se');await wait('body[data-track=preschool] .picture-choices');
  assert.equal(await p.locator('.picture-choices [data-hear]').count(),3);
  assert.equal(await p.isVisible('.more-choices .subjects'),false);
  assert.equal(await p.locator('.learning-plan').count(),0);
  for(const size of sizes)await measure('se',...size);
  await p.evaluate(async()=>{
   const {recordTrace}=await import('../platform/trace.js?v=60');
   const {nodes}=await import('./path.js?v=65');
   const {earlyItem}=await import('../platform/route-irt.js?v=60');
   for(const key of ['ma-count-0','ma-shape-0','ma-data-0'])for(const slot of [1,2,5]){
    recordTrace({who:'se',source:'early',subject:'math',session:'sample',
     ...earlyItem(key,nodes[key],slot),event:'answer',correct:true});
   }
  });
  await p.reload();await wait('.adapt-link[data-pace=preview]');
  assert.match(await p.textContent('.adapt-link'),/초1/);
  assert.equal(await p.locator('.prefs [aria-pressed=true]').innerText(),'유치');
  await tap('.more-choices summary');await wait('.more-choices .subjects');
  await tap('[data-subject=en]');await wait('[data-subject=en][aria-pressed=true]');
  assert.equal(await p.locator('.course-list article').count(),4);
  await tap('[data-grade="2"]');await wait('[data-grade="2"][aria-pressed=true]');
  assert.equal(await p.locator('.picture-choices [data-hear="ma-shape-2"]').count(),1);
  await tap('[data-grade="0"]');await tap('.more-choices summary');
  console.log('PASS preschool menu and optional curriculum, 9 sizes');
  await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>{window.speechEvents=[];window.addEventListener('village:narration',e=>window.speechEvents.push(e.detail))});
  await tap('[data-hear="ma-shape-0"]');await wait('.task');
  assert(await p.evaluate(()=>window.speechEvents.includes(true)));
  for(const size of sizes)await measure('listen',...size);
  await tap('.qtop a');await wait('.hero [data-hear=ma-shape-0]');
  console.log('PASS one-tap narration, resumable picture exercise, 9 sizes');
  await home('tae');await wait('body[data-track=primary] .learning-plan');
  assert.equal(await p.locator('.picture-choices').count(),0);
  assert.equal(await p.locator('.subjects button:visible').count(),5);
  assert.equal(await p.locator('.learning-plan .adapt-link').getAttribute('href'),'#fit/ma');
  assert.equal(await p.locator('.review-link').count(),0);
  assert.equal(await p.locator('.prefs [aria-pressed=true]').innerText(),'초2');
  for(const size of sizes)await measure('tae',...size);
  await p.evaluate(()=>{
   const key='magic-village-early-v1:tae',s=JSON.parse(localStorage.getItem(key));
   s.progress['ma-count-2']={rounds:1,level:2,due:1,independent:2,total:2};
   localStorage.setItem(key,JSON.stringify(s));
  });
  await p.reload();await wait('.review-link');
  assert.match(await p.textContent('.growth-link'),/1 \/ 12/);
  assert.equal(await p.locator('.review-link').getAttribute('href'),'#play/ma-count-2');
  await tap('.review-link');await wait('.task');
  assert.match(await p.locator('.prompt small').innerText(),/다시 떠올리기/);
  assert.deepEqual(errors,[]);
  console.log('PASS independent subject routes, 9 sizes, progress and due review');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
