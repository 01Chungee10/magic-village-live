const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:18699/').replace(/\/?$/,'/');
(async()=>{
 const browser=await (process.env.KIT?webkit:chromium).launch();
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},locale:'ko-KR',isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  p.setDefaultTimeout(22000);
  const go=path=>p.goto(base+path,{waitUntil:'load'});
  const tap=s=>p.locator(s).first().tap();
  const scenery=async (selector,asset)=>{
    await p.waitForSelector(selector);
    const loaded=await p.locator(selector).first().evaluate(async(el,name)=>{
      const background=getComputedStyle(el).backgroundImage;
      if(!background.includes('/shore/'+name+'.webp'))return false;
      const url=background.split('url("')[1].split('")')[0];
      const image=new Image(); image.src=url;await image.decode();
      return image.naturalWidth>0;
    },asset);
    assert.ok(loaded,selector+' '+asset);
  };
  await go('?who=tae');
  await scenery('.valley','crew');
  await p.waitForSelector('.harbor');
  assert.match(await p.locator('.harbor').innerText(),/조개별 포구/);
  await p.evaluate(()=>document.fonts.ready);
  const sizes=[[320,568],[360,800],[390,844],[428,926],[768,1024],[1024,1024],[568,320],[720,540],[820,700],[1280,800]];
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   const check=await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const name=rect('.sisters'),start=rect('#entry-village-link'),title=rect('header');
    return name.y>=title.bottom-1&&start.y>name.bottom&&start.height<innerHeight*.17&&start.bottom<innerHeight&&
      name.x>=0&&start.x>=0&&name.right<=innerWidth+1&&start.right<=innerWidth+1;
   });
   assert.ok(check,'Entrance buttons and title '+width+'x'+height);
  }
  await p.setViewportSize({width:390,height:844});await tap('[data-person="tae"]');await tap('#entry-village-link');
  await p.waitForSelector('#town-map[data-facades="6"]');
  const imgs=await p.evaluate(async()=>{
   const icons=Array.from(document.querySelectorAll('.door img'));
   await Promise.all(icons.map(i=>i.decode()));return icons.map(i=>i.currentSrc.split('/').pop()).sort();
  });
  assert.deepEqual(imgs,['dormouse.webp','duck.webp','goat.webp','otter.webp','puffin.webp','seal.webp']);
  await tap('[data-house=academy]');
  await scenery('#place .host','abacus');
  assert.match(await p.locator('.host p').innerText(),/도담/);
  assert.equal(await p.locator('[data-visit*="growth-english-3"]').count(),1);
  await tap('[data-visit="../early/"]');await p.waitForSelector('.study-home');
  assert.equal(await p.locator('[data-grade="2"]').first().getAttribute('aria-pressed'),'true');
  for(const [id,art] of [['kr','reading'],['lf','greenhouse'],['en','courier'],['hj','charts'],['ma','abacus']]){
    await tap('.subjects [data-subject="'+id+'"]');
    await scenery('.hero[data-scene="'+id+'"]',art);
  }
  await tap('.adapt-link');await p.waitForSelector('.task');
  assert.match(await p.locator('.qtop').innerText(),/초2/);
  await go('village/?who=se');await p.waitForSelector('#town-map[data-facades="6"]');
  await tap('[data-house=academy]');
  assert.equal(await p.locator('.favorite[data-visit*="growth-english-1"]').count(),1);
  await tap('[data-visit="../early/"]');await p.waitForSelector('.study-home');
  assert.equal(await p.locator('[data-grade="0"]').first().getAttribute('aria-pressed'),'true');
  await go('pixel/?walk=1&who=tae');await p.waitForSelector('.walk-canvas');
  if(process.env.SCREEN_DIR)await p.screenshot({path:process.env.SCREEN_DIR+'/walk.jpg',quality:88});
  await p.keyboard.press('Space');await tap('.walk-back');await p.waitForSelector('.walk-canvas',{state:'detached'});
  assert.deepEqual(errors,[]);
  console.log('PASS ten entrance sizes, six new facades and hosts, grade and English routes, garden walk');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
