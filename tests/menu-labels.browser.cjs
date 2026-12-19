// Only use new, disposable browser contexts. The tests do not load real player data.
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const root=(process.argv[2]||'http://127.0.0.1:50618/').replace(/\/?$/,'/');
const folder=process.env.SCREEN_DIR;
const sizes=[[390,844],[320,568],[360,640],[375,667],[768,1024],[1024,768],[568,320],[667,375],[844,390],[1366,768]];
const byRoom={post:3,library:9,academy:9,garden:5,closet:3,harbor:5};
const keys=Object.keys(byRoom);
(async()=>{
 const browser=await (process.env.KIT?webkit:chromium).launch({executablePath:process.env.KIT?undefined:process.env.CHROME});
 try{
  const p=await browser.newPage({locale:'ko-KR',isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
  p.setDefaultTimeout(20000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  const wait=sel=>p.waitForSelector(sel);
  const tap=sel=>p.locator(sel).first().tap();
  async function shot(name){
   if(!folder)return;
   await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))});
   await p.screenshot({path:folder+'/'+name+'.jpg',quality:68,animations:'disabled'});
  }
  await p.goto(root+'village/?who=se');
  await wait('#town-map[data-who="se"]');
  assert.equal(await p.locator('#portals .guide-art').count(),6);
  const labels=await p.evaluate(async()=> (await import('../festival/activity-names.js?v=63')).activityNames);
  let inspected=0;
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   await p.waitForFunction(()=>document.getElementById('town-map').dataset.viewport===innerWidth+'x'+document.getElementById('lane').clientHeight);
   await p.evaluate(()=>document.fonts.ready);
   if(width===390||width===1024)await shot('town'+width);
   await tap('#guide');
   if(width===390)await shot('map390');
   const checks=await p.evaluate(({keys,byRoom,labels})=>{
    const $=s=>document.querySelector(s);
    const errors=[];
    function inspect(where){
     const menu=$('#place');
     if(menu.scrollWidth>menu.clientWidth+1)errors.push(where+' width');
     for(const btn of menu.querySelectorAll('.unit')){
      const r=btn.getBoundingClientRect();
      if(r.height<43||r.left<0||r.right>innerWidth+1||btn.scrollWidth>btn.clientWidth+2||btn.scrollHeight>btn.clientHeight+2)errors.push(where+' '+btn.textContent);
     }
    }
    inspect('map');
    for(const [i,key] of keys.entries()){
     $('#places [data-visit="'+key+'"]').click();
     const advanced=$('#places .other-games');
     if(!advanced||advanced.open||document.querySelectorAll('#places .favorite').length!==2)errors.push(key+' preschool choices');
     if(advanced)advanced.querySelector('summary').click();
     const acts=[...document.querySelectorAll('#places .activity')];
     if(acts.length!==byRoom[key]||new Set(acts.map(a=>a.dataset.visit)).size!==acts.length)errors.push(key+' count');
     if(!$('#places .invite').textContent.includes(labels[0][i][0]))errors.push(key+' first mission');
     if(acts.some(a=>!/기$/.test(a.firstChild.textContent)))errors.push(key+' action');
     inspect(key);$('#back-map').click();
    }
    return errors;
   },{keys,byRoom,labels});
   assert.deepEqual(checks,[],width+' '+checks.join(','));
   if(width===390){
    await tap('#places [data-visit="academy"]');await shot('school390');await tap('#back-map');
   }
   await tap('#hide');inspected+=7;
  }
  console.log('PASS',inspected,'menus including all 34 preschool activities and six friend portraits');
  await p.setViewportSize({width:390,height:844});
  await p.waitForFunction(()=>document.querySelector('#town-map').dataset.viewport==='390x'+document.getElementById('lane').clientHeight);
  await p.waitForFunction(()=>[...document.querySelectorAll('#portals img')].every(x=>x.complete&&x.naturalWidth>0));
  await wait('[data-house="post"] img');
  const host=await p.locator('[data-house="post"] img').boundingBox();
  await p.touchscreen.tap(host.x+host.width/2,host.y+host.height/2);
  await wait('#place[open] .host');
  await tap('.invite');await wait('.cards');await tap('[data-a="back"]');await wait('.grid');await shot('one');
  for(const [i,item] of labels[0].entries())assert.ok((await p.locator('.grid .house').nth(i).textContent()).includes(item[0]));
  await p.goto(root+'festival/season/?who=se#book');await wait('.shelf');
  assert.equal(await p.locator('.shelf .summary').count(),6);await shot('book');
  for(let n=2;n<=6;n++){
   await p.evaluate(n=>{location.hash='#'+n},n);
   await wait('.buildings a[href="#'+n+'/post"]');
   for(const [i,item] of labels[n-1].entries())assert.ok((await p.locator('.building').nth(i).textContent()).includes(item[0]));
   if(n===2)await shot('two');
  }
  await p.goto(root+'learning.html?who=se');await wait('.library-home');await shot('learn390');
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   const overflow=await p.evaluate(()=>[...document.querySelectorAll('#app .header .nav button')]
    .filter(e=>e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth+1)
    .map(e=>e.textContent));
   assert.deepEqual(overflow,[],'learning menu at '+width+': '+overflow.join(','));
  }
  await p.setViewportSize({width:390,height:844});
  await tap('.seed-tree-link');await wait('.branches');await shot('early390');
  assert.deepEqual(errors,[]);
  console.log('PASS all chapter launch labels and learning links');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
