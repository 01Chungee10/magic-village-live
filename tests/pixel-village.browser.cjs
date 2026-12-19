// Run with Playwright installed: node tests/pixel-village.browser.cjs http://127.0.0.1:18757/
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
const root=process.argv[2]||'http://127.0.0.1:18757/';
const local=root.includes('127.0.0.1');
// Use an isolated browser context. No stored user records are read.
const errors=new Set();
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const page=await b.newPage({locale:'ko-KR',hasTouch:true,viewport:{width:390,height:844}});
 const p=page;
 p.setDefaultTimeout(local?7000:21000);
 p.on('request',r=>{if(/\/Build\/|\.glb\b|\.unityweb\b|\.wasm\b/i.test(r.url()))errors.add('3D download '+r.url().slice(0,140))});
 p.on('response',r=>{if(r.status()>=400)errors.add(r.status()+' '+r.url().slice(0,140))});
 p.on('pageerror',e=>errors.add(e.message.slice(0,210)));
 p.on('console',e=>{if(e.type()==='error')errors.add(e.text().slice(0,160))});
 const go=async path=>{await p.goto(root+path,{waitUntil:'domcontentloaded',timeout:45000}); await p.evaluate(()=>document.fonts.ready)};
 const click=sel=>p.locator(sel).first().click(),act=a=>click('[data-act="'+a+'"]'),pick=id=>click('[data-envelope="'+id+'"]');
 const pc=async()=>{await p.waitForSelector('[data-renderer=pixelcore]',{state:'attached'});return p.evaluate(()=>{let c=document.querySelector('[data-pc]');return c.dataset.pc+':'+c.dataset.tone});};
 const fit=async desc=>{
  let m=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth, document.documentElement.scrollHeight-innerHeight]);
  if(m.some(x=>x>1))throw Error('OVER '+desc+' '+m);
 };
 const sizes=[[320,568],[375,667],[390,844],[568,320],[740,360],[844,390],[768,1024],[1024,768],[1366,768],[1536,700]];
 const ready=async (who,renderer='pixelcore')=>{
   await p.waitForSelector('#town-map[data-who="'+who+'"]');
   await p.waitForSelector('#fx[data-renderer='+renderer+']',{state:'attached'});
   assert.equal(await p.locator('#portals button').count(),6);
 };
 const choose=async id=>{
   const target='#places [data-visit="'+id+'"]';
   if(await p.locator('#places .other-games:not([open]) [data-visit="'+id+'"]').count()){
     await click('#places .other-games summary');
     assert.ok(await p.locator(target).first().isVisible());
   }
   await click(target);
 };
 const house=async id=>{
   await click('[data-house="'+id+'"]');
   await p.waitForSelector('#place[open]');
   assert.equal(await p.locator('#place-title').innerText(),await p.locator('[data-house="'+id+'"]').innerText());
 };
 const enter=async who=>{
   await click('[data-person="'+who+'"]');
   await p.waitForSelector('[data-person="'+who+'"][aria-pressed=true]');
   await click('#entry-village-link');
   await ready(who);
 };
 const sort=async()=>{await house('post');await choose('../moon-post/?mission=sort');await p.waitForSelector('[data-envelope]')};
 await go('');console.log('home',await pc());
 // Verify the compositor actually submitted WebGL work, not just a DOM flag.
 assert(await p.evaluate(()=>document.querySelector('canvas[data-pc]').getContext('webgl2').getError()===0));
 const testGpu=await p.evaluateHandle(()=>document.querySelector('canvas[data-pc]').getContext('webgl2').getExtension('WEBGL_lose_context'));
 if(await testGpu.evaluate(ext=>!!ext)){
   await testGpu.evaluate(ext=>ext.loseContext());
   await p.waitForSelector('[data-renderer=static]',{state:'attached'});
   await p.waitForTimeout(120);
   await testGpu.evaluate(ext=>ext.restoreContext());
   await pc();console.log('PASS context restored');
 }
 assert.deepEqual((await p.locator('a,button,input,select,[role=button],nav,menu,summary').allTextContents()).map(t=>t.trim()),['태희','세희','마법마을 입장','배경음악']);
 for(const [width,height] of sizes){
   await p.setViewportSize({width,height});await p.waitForTimeout(110);await fit('home '+width);
   const bad=await p.evaluate(()=>[...document.querySelectorAll('button,a')].filter(b=>{const r=b.getBoundingClientRect();return r.height<43||r.left<0||r.right>innerWidth+1||document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('a,button')!==b}).map(b=>b.id||b.outerHTML.slice(0,30)));
   if(bad.length)throw Error('click area '+width+': '+JSON.stringify(bad))
 }
 console.log('PASS home 10 viewport sizes');
 await p.setViewportSize({width:390,height:844});
 await enter('se');
 assert.equal(await p.locator('link[href*="village-ui.css"]').count(),0);
 for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   await p.waitForFunction(()=>document.getElementById('town-map').dataset.viewport===innerWidth+'x'+document.getElementById('lane').clientHeight);
   await fit('town '+width);
   const unreachable=await p.evaluate(async()=>{
     const {makeTown,trails}=await import('./landscape.js');
     const lane=document.getElementById('lane'),town=makeTown(lane.clientWidth,lane.clientHeight);
     const grid=trails(town);
     return town.houses.filter(h=>{
       const route=grid.route(town.spawn,{x:h.x,y:h.y+12});
       return !route.length||route.some(step=>!grid.open(step.x,step.y))||Math.hypot(route.at(-1).x-h.x,route.at(-1).y-h.y-12)>4;
     }).map(h=>h.id);
   });
   assert.deepEqual(unreachable,[],'unreachable at '+width+': '+unreachable.join(','));
   const bad=await p.evaluate(()=>[...document.querySelectorAll('#town button,#town a')].filter(b=>{
     const r=b.getBoundingClientRect();
     const label=b.querySelector('span')?.getBoundingClientRect()||r;
     return r.width<43||r.height<43||label.left<0||label.right>innerWidth+1||label.bottom>innerHeight+1||
       [label,r].some(q=>document.elementFromPoint(q.x+q.width/2,q.y+q.height/2)?.closest('a,button')!==b)
   }).map(b=>b.dataset.house||b.id));
   assert.deepEqual(bad,[],'town '+width+': '+bad.join(','));
 }
 console.log('PASS town labels, map and character controls at 10 sizes');
 await p.setViewportSize({width:390,height:844});
 await p.locator('#town-map').focus();
 await p.keyboard.press('Enter');
 await p.waitForSelector('#place[open]');
 await p.keyboard.press('Escape');
 await house('closet');await choose('../pixel/');await p.waitForSelector('#stage[aria-busy="false"]');console.log('wardrobe',await pc());
 await click('[data-look="2"]');await click('#save');await click('#walk');await p.waitForSelector('.walk-canvas');await p.keyboard.press('Space');await p.waitForTimeout(580);await click('.walk-back');await click('#home');
 await ready('se');assert.equal(await p.locator('#town-map').getAttribute('data-look'),'2');
 await click('#change');await p.waitForSelector('[data-person=se][aria-pressed=true]');
 assert.equal(await p.locator('[data-person=se]').getAttribute('aria-label'),'세희 선택 · 수국 요정');await enter('se');
 await sort();console.log('post',await pc());await fit('se start');assert.equal(await p.locator('[data-envelope]').count(),4);
 await pick('ps0');await p.reload();await p.waitForSelector('[data-envelope=ps0][aria-pressed=true]');
 await act('send');await click('#hint');await pick('pm2');await act('send');await act('next');
 for(const i of [0,1]){await pick('pm2');await pick('mm1');await act('send');await act('next')}
 await act('mint');await fit('end mint');await act('make');await pick('mm1');await pick('pm2');await act('send');await act('guess');await pick('mm1');await pick('pm2');await act('send');await p.waitForSelector('#sortTip.correct');await act('return');
 await act('extra');await pick('ps0');await act('send');await act('next');for(const id of ['mm1','ms3','ms5','ps0'])await pick(id);
 await act('send');await act('next');await click('#town');await ready('se');await p.waitForSelector('#fx[data-tone=mint]');
 await click('#change');await enter('tae');await p.waitForSelector('#fx[data-tone=gold]');
 await sort();assert.equal(await p.locator('[data-envelope]').count(),6);
 for(const ids of [['pm2','ps0','pm4'],['mm1','pm4','pm2'],['pm2','pm4']]){
   await fit('tae');for(const id of ids)await pick(id);await act('send');await act('next')
 }
 await act('gold');await act('reset');await p.waitForSelector('[data-envelope]');await click('#gift-path');await p.waitForSelector('.story');
 console.log('PASS outfits, walk, hint, resume, both levels, family, optional, lamps, restart & original gifts');
 for (const [path,ready] of [['learning.html?who=se','#app main:not(.loading)'],['fairy-math-garden/?course=length&who=se','#app main']]){
  await go(path);await p.waitForSelector(ready);console.log('PASS',path,await pc())
 }
 await p.setViewportSize({width:940,height:677});
 await go('explore.html?who=se');await ready('se');
 const visits={academy:['math','english','academy','practice','adaptive','growth'],garden:['ecology','garden'],harbor:['pond','ocean','career','friends'],post:['quest'],closet:['shop'],library:['korean','kma','bebsu','hanja']};
 for(const [id,rooms] of Object.entries(visits)){
   await house(id);
   for(const room of rooms){
     if(room!==rooms[0]){await click('#guide');await choose(id)}
     await choose(room);
     await p.waitForSelector('#village-dialog-wrap:not([hidden])');
     assert.equal(await p.locator('html').getAttribute('data-village-room'),room);
     await p.keyboard.press('Escape');
     await p.waitForSelector('#village-ui',{state:'hidden'});
   }
   console.log('PASS',id,rooms.length,'activities');
 }
 await click('#guide');await choose('library');await click('#back-map');
 await choose('../learning.html?view=parents');await p.waitForSelector('#app main:not(.loading)');
 await go('village/?who=tae&autostart=1');await ready('tae');
 if (process.env.SCREEN_DIR) await p.screenshot({path:process.env.SCREEN_DIR+'/village.jpg',quality:80});
 console.log('PASS legacy routes, activities and parent access');
 // Use synthetic receipts in the isolated test page. No transaction is made.
 await p.evaluate(async()=>{
    const {REWARD_ITEMS}=await import('../platform/reward-catalog.js');
    const profile={purchases:{},outfit:{},events:{},equipped:null};
    for(const id of ['friend-cat','mark-heart','title-curious','rainbow-orbit','bg-rose']){
      const {cost,category}=REWARD_ITEMS.find(g=>g.id===id);
      const receipt='cosmetic-'+id,at=Date.now();
      profile.purchases[receipt]={id:receipt,rewardId:id,at,cost};
      if(category==='light')profile.equipped={id,at};else profile.outfit[category]={id,at};
    }
    localStorage.setItem('sparkle-rewards-v1',JSON.stringify({version:1,profiles:{tae:profile,se:{purchases:{},outfit:{},events:{},equipped:null}}}));
 });
 await p.reload();await ready('tae');
 assert.equal(await p.locator('#nametag').textContent(),'궁금한 탐험가');
 await p.waitForSelector('#town-map[data-gifts~="friend-cat"]');
 await go('village/?who=se');await ready('se');
 assert.equal(await p.locator('#town-map').getAttribute('data-gifts'),'');
 await go('village/?who=tae');await ready('tae');
 console.log('PASS personal decorations and profiles');
 await p.addInitScript(()=>{let old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...opts){if(k==='webgl2')return null;return old.call(this,k,...opts)}});
 await go('');await p.waitForSelector('[data-renderer=static]',{state:'attached'});await click('#entry-village-link');await ready('tae','static');await sort();await fit('fallback');
 console.log('PASS fallback',root);
 if(errors.size)throw Error('Network/page errors');
 }catch(e){console.log('FAIL',e.stack.slice(0,630));process.exitCode=1}
 finally{console.log('Errors',JSON.stringify([...errors].slice(0,5)));await b.close()}
})();
