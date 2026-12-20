// Anonymous contexts and synthetic data only. Intercept all paid requests.
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const root=(process.argv[2]||'http://127.0.0.1:18773/').replace(/\/?$/,'/');
(async()=>{
 const browser=await (process.env.KIT?webkit:chromium).launch();
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},locale:'ko-KR',hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(15000);
  const errors=[],posts=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  const tap=s=>p.locator(s).first().tap(), wait=s=>p.waitForSelector(s);
  const go=id=>p.goto(root+'talk/?who='+id+'#practice');
  const label=()=>p.locator('.task').innerText();
  const shot=async name=>{
   if(process.env.SCREEN_DIR)await p.screenshot({path:process.env.SCREEN_DIR+'/'+name+'.jpg',quality:67,caret:'initial',fullPage:true});
  };
  const fit=async()=>{
   for(const width of [320,375,768,390]){
    await p.setViewportSize({width,height:844});
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   }
  };
  await p.route('**/functions/v1/talk-turn',async route=>{
   posts.push(Object.keys(route.request().postDataJSON()).sort());
   await new Promise(r=>setTimeout(r,3500));
   await route.fulfill({json:{id:'scoops'}}).catch(()=>{});
  });
  await go('tae');await tap('#challenge');
  const scenes=['cream','boat','lost'];
  for(const id of scenes){
   await tap('[data-scene='+id+']');await wait('#cue');
   const first=await label();
   await fit();
   if(id==='boat')await shot('mission');
   for(let i=0;i<4;i++){
    await wait('#cue');
    assert.equal(await p.isVisible('#answers'),false);
    const index=await p.evaluate(async id=>{
     const {mission}=await import('./missions.js?v=73');
     const {scenes}=await import('../supabase/functions/talk-turn/lessons.mjs');
     const s=scenes[id];
     const clue=document.querySelector('#cue').textContent;
     const match=[...Object.values(mission(s,0)),...Object.values(mission(s,31))].find(item=>clue.includes(item.text));
     return match.index;
    },id);
    await tap('#cue');await tap('#examples');
    if(!i){
     await tap('[data-index="'+(1-index)+'"]');
     assert.equal(await p.innerText('.bar strong'),'1 / 4');
     assert.match(await p.innerText('#feedback'),/다시 말해/);
     assert.equal(await label(),first);
    }
    await tap('[data-index="'+index+'"]');
   }
   await wait('.souvenir');await fit();
   assert.equal(await p.locator('.souvenir li').count(),4);
   if(id==='lost')await shot('earned');
   await tap('#retry');await wait('#cue');
   assert.notEqual(await label(),first);
   await tap('#menu');
   assert.equal(await p.locator('.earned').count(),scenes.indexOf(id)+1);
  }
  await shot('album');
  assert.equal(posts.length,0);
  await go('se');await wait('#challenge');
  assert.equal(await p.locator('.earned').count(),0);
  await p.evaluate(()=>{
   localStorage.setItem('sparkle-family-pairing-code-v1','synthetic-credential-test-999');
   localStorage.setItem('sparkle-cloud-state-v2',JSON.stringify({familyId:'demo'}));
  });
  await tap('[data-scene=cream]');await tap('[data-index="0"]');
  await tap('#continue');await wait('[data-source=backup]');
  await tap('[data-index="0"]');await tap('#menu');await wait('#challenge');
  await p.waitForTimeout(3800);
  assert.equal(await p.isVisible('#challenge'),true);
  assert.deepEqual(posts,[['code','level','path','scene'],['code','level','path','scene']]);
  assert.deepEqual(errors,[]);
  console.log('PASS three mission stamps, wrong-answer recovery, replay, profile isolation, manual fallback, late response');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
