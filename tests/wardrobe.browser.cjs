// Disposable profiles. Exercise real grading before loading any test fixtures.
const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=(process.argv[2]||'http://127.0.0.1:18667/').replace(/\/?$/,'/');
(async()=>{
 const b=await (process.env.KIT?webkit:chromium).launch();
 try{
  const p=await b.newPage({locale:'ko-KR',hasTouch:true,isMobile:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  p.setDefaultTimeout(16000);
  const wait=selector=>p.waitForSelector(selector);
  const tap=selector=>p.locator(selector).first().tap();
  const purchase=()=>tap('#buy:not([disabled])');
  const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sparkle-rewards-v1'))?.profiles);
  const cash=async()=>Number(await p.textContent('#stars'));
  const ready=async()=>{await wait('#stage[aria-busy=false]');await wait('.goods-item');await p.evaluate(()=>document.fonts.ready)};
  const shot=async name=>{if(process.env.SCREEN_DIR)await p.screenshot({path:process.env.SCREEN_DIR+'/mv67-'+name+'.png'})};
  await p.goto(root+'pixel/?who=tae');await ready();
  assert.equal(await cash(),0);
  assert.equal(await p.locator('#goods button').count(),40);
  for(const [width,height] of [[320,568],[375,667],[568,320],[667,375],[844,390],[768,1024],[1024,768],[1280,800],[390,844]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const bad=await p.evaluate(()=>{
    const faults=[];
    for(const e of document.querySelectorAll('.bar>a,.bar>button,#categories button,#dressing button,#balance,#views button,#counter button:not([hidden])')){
      const r=e.getBoundingClientRect();
      if(r.width<28||r.height<28||r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))faults.push(e.textContent);
    }
    const g=document.querySelector('#goods'),c=g.firstElementChild.getBoundingClientRect();
    if(c.bottom>g.getBoundingClientRect().bottom+1)faults.push('first item price');
    if(document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1)faults.push('document');
    return faults;
   });
   assert.deepEqual(bad,[],width+'px '+bad);
  }
  console.log('PASS 9 sizes, 11 slots and 40 items');
  await tap('[data-item=snack-bread]');await wait('#preview-tag');
  assert.equal(await p.isVisible('#buy'),false);
  assert(!((await data())?.tae.purchases['cosmetic-snack-bread']));
  await tap('#save');
  assert.equal(await p.isVisible('#preview-tag'),false);
  assert.equal(await cash(),0);
  await tap('[data-item=snack-bread]');
  await tap('#learn');await wait('#subjects button');
  assert.match(await p.textContent('#target-name'),/소금빵/);
  await tap('#practice');await wait('.task');
  let payout=0;
  for(let n=0;n<3;n++){
   await wait('.task');
   if(!n)await tap('[data-hint]');
   const [count,digits]=await p.evaluate(async()=>{
    const {nodes}=await import('./path.js?v=65');
    const r=JSON.parse(localStorage.getItem('magic-village-fit-v1:tae:ma'));
    const q=nodes[r.key].items[r.queue[0]];
    return [q.order?.length||q.pick||1,q.answer];
   });
   if(digits!=null){for(const d of String(digits))await tap('[data-digit="'+d+'"]')}
   else for(let j=0;j<count;j++)await tap('[data-pick="'+j+'"]');
   await tap('[data-send]');await wait('.feedback .earned');
   const award=Number((await p.textContent('.earned')).split('+')[1]);
   if(!n)assert.equal(award,4);
   else assert([6,10].includes(award));
   payout+=award;await tap('[data-next]');
  }
  await tap('.shop-link');await ready();
  assert.equal(await cash(),payout);
  assert.equal(await p.textContent('#product'),'소금빵');
  await purchase();assert.equal(await cash(),payout-4);
  await p.reload();await ready();
  await tap('#owned');await tap('[data-item=snack-bread]');await purchase();
  assert.equal((await data()).tae.outfit.snack.id,null);
  await purchase();assert.equal((await data()).tae.outfit.snack.id,'snack-bread');
  assert.equal(await cash(),payout-4);
  await tap('[data-who=se]');await ready();
  assert.equal(await cash(),0);
  assert.equal(await p.locator('[data-state=on]').count(),0);
  console.log('PASS assist, new question, wish, purchase, reload, remove, equip and sibling');
  // Build many distinct graded records for the multi-slot dressing test.
  await p.evaluate(async()=>{
   const {recordTrace}=await import('../platform/trace.js');
   for(const name of ['count','compare','times','box','add','shape','data','measure']){
    for(const slot of [0,1,2,3,4,5])recordTrace({who:'se',source:'early',subject:'math',
     itemId:'ma-'+name+'-0:'+slot,event:'answer',correct:true,mode:'lesson',b:0,c:0});
   }
  });
  await p.reload();await ready();
  const outfit=['top-mint','bottom-violet','hair-honey','hairpin-flower','necklace-heart','gloves-pink','bag-cat','shoes-sky','snack-candy','drink-americano','friend-turtle'];
  let remaining=await cash();
  for(const id of outfit){
   const category=id.split('-')[0];
   await tap('[data-slot='+category+']');await tap('[data-item='+id+']');
   const cost=Number(await p.textContent('[data-item='+id+'] small'));
   await purchase();
   assert.equal((await data()).se.outfit[category].id,id);
   remaining-=cost;assert.equal(await cash(),remaining);
  }
  await tap('#owned');assert.equal(await p.locator('.goods-item').count(),11);
  await shot('worn');
  await p.setViewportSize({width:1280,height:820});await p.waitForTimeout(250);await shot('full');
  await tap('#turn');await tap('#wave');await tap('#jump');
  await tap('#walk');await wait('.walk-canvas');await tap('.walk-back');
  await tap('#pair');await wait('#twins .twin');await tap('#close');
  await tap('#home');await wait('#town-map[data-who=se]');
  const gifts=(await p.getAttribute('#town-map','data-gifts')).split(' ').sort();
  assert.deepEqual(gifts,outfit.sort());
  await p.goto(root+'learning.html?who=se&view=collection');await wait('#gift-category');
  assert.equal(Number(await p.textContent('.header-star')),remaining);
  await p.selectOption('#gift-category','snack');await wait('[data-reward=snack-bread]');
  await tap('[data-reward=snack-bread]');
  await p.waitForFunction(n=>Number(document.querySelector('.header-star').textContent)===n,remaining-4);
  await p.goto(root+'pixel/?who=se');await ready();assert.equal(await cash(),remaining-4);
  assert.equal((await data()).se.outfit.snack.id,'snack-bread');
  assert.equal((await data()).tae.outfit.snack.id,'snack-bread');
  assert.deepEqual(errors,[]);
  console.log('PASS 11 simultaneous layers, walks, village and shared school wallet');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
