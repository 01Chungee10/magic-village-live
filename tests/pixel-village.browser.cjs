// Run with Playwright installed: node tests/pixel-village.browser.cjs http://127.0.0.1:18756/
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
const root=process.argv[2]||'http://127.0.0.1:18756/';
const local=root.includes('127.0.0.1');
// Use an isolated browser context. No stored user records are read.
const errors=new Set();
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const page=await b.newPage({locale:'ko-KR',hasTouch:true,viewport:{width:390,height:844}});
 const p=page;
 p.setDefaultTimeout(local?7000:21000);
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
 for(const [width,height] of [[320,568],[375,667],[390,844],[568,320],[740,360],[844,390],[768,1024],[1024,768],[1366,768],[1536,700]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(110);await fit('home '+width);
   const bad=await p.evaluate(()=>[...document.querySelectorAll('button,a')].filter(b=>{const r=b.getBoundingClientRect();return r.height<43||r.left<0||r.right>innerWidth+1||document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('a,button')!==b}).map(b=>b.id||b.outerHTML.slice(0,30)));
   if(bad.length)throw Error('click area '+width+': '+JSON.stringify(bad))
 }
 console.log('PASS home 10 viewport sizes');
 await p.setViewportSize({width:390,height:844});
 await click('[data-person=se]');await click('#entry-closet-link');await p.waitForSelector('#stage[aria-busy="false"]');console.log('wardrobe',await pc());
 await click('[data-look="2"]');await click('#save');await click('#walk');await p.waitForSelector('.walk-canvas');await p.keyboard.press('Space');await p.waitForTimeout(580);await click('.walk-back');await click('#home');
 await p.waitForSelector('[data-person=se][aria-pressed=true]');assert.equal(await p.locator('[data-person=se]').getAttribute('aria-label'),'세희 선택 · 수국 요정');
 await click('#entry-sort-link');await p.waitForSelector('[data-envelope]');console.log('post',await pc());await fit('se start');assert.equal(await p.locator('[data-envelope]').count(),4);
 await pick('ps0');await p.reload();await p.waitForSelector('[data-envelope=ps0][aria-pressed=true]');
 await act('send');await click('#hint');await pick('pm2');await act('send');await act('next');
 for(const i of [0,1]){await pick('pm2');await pick('mm1');await act('send');await act('next')}
 await act('mint');await fit('end mint');await act('make');await pick('mm1');await pick('pm2');await act('send');await act('guess');await pick('mm1');await pick('pm2');await act('send');await p.waitForSelector('#sortTip.correct');await act('return');
 await act('extra');await pick('ps0');await act('send');await act('next');for(const id of ['mm1','ms3','ms5','ps0'])await pick(id);
 await act('send');await act('next');await click('#town');await p.waitForSelector('[data-pc=home][data-tone=mint]');await click('[data-learner=tae]');await p.waitForSelector('[data-pc=home][data-tone=gold]');
 await click('#entry-sort-link');await p.waitForSelector('[data-envelope]');assert.equal(await p.locator('[data-envelope]').count(),6);
 for(const ids of [['pm2','ps0','pm4'],['mm1','pm4','pm2'],['pm2','pm4']]){
   await fit('tae');for(const id of ids)await pick(id);await act('send');await act('next')
 }
 await act('gold');await act('reset');await p.waitForSelector('[data-envelope]');await click('#gift-path');await p.waitForSelector('.story');
 console.log('PASS outfits, walk, hint, resume, both levels, family, optional, lamps, restart & original gifts');
 for (const [path,ready] of [['learning.html?who=se','#app main:not(.loading)'],['explore.html?who=se','#explore-places [data-place]'],['fairy-math-garden/?course=length&who=se','#app main']]){
  await go(path);await p.waitForSelector(ready);console.log('PASS',path,await pc())
 }
 await go('village/?who=tae');await click('#lite');await p.waitForSelector('#village-ui:not([hidden])',{timeout:30000});console.log('PASS 2D village');
 await p.setViewportSize({width:940,height:677});
 await go('village/?who=tae&autostart=1');
 await p.waitForFunction(()=>document.querySelector('#canvas').style.display==='block'&&document.querySelector('#loading').hidden&& !document.querySelector('#village-ui').hidden,undefined,{timeout:75000});
 await p.waitForTimeout(5100);
 await p.waitForSelector('#canvas:visible');
 if (process.env.SCREEN_DIR) await p.screenshot({path:process.env.SCREEN_DIR+'/village.jpg',quality:80});
 console.log('PASS Unity live',await p.evaluate(()=>[document.querySelector('#canvas').width,document.querySelector('#canvas').height]));
 await p.addInitScript(()=>{let old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...opts){if(k==='webgl2')return null;return old.call(this,k,...opts)}});
 await go('');await p.waitForSelector('[data-renderer=static]',{state:'attached'});await click('#entry-sort-link');await p.waitForSelector('[data-envelope]');await fit('fallback');
 console.log('PASS fallback',root);
 if(errors.size)throw Error('Network/page errors');
 }catch(e){console.log('FAIL',e.message.slice(0,450));process.exitCode=1}
 finally{console.log('Errors',JSON.stringify([...errors].slice(0,5)));await b.close()}
})();
