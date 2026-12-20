// Disposable contexts. No live family credentials, personal audio or API calls.
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const root=(process.argv[2]||'http://127.0.0.1:18772/').replace(/\/?$/,'/');
(async()=>{
 const kit=process.env.KIT;
 const browser=await (kit?webkit:chromium).launch(kit?{}:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},locale:'ko-KR',hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',msg=>{if(msg.type()==='error'&&!(kit&&p.url().includes('/learning.html')&&msg.text().includes('Viewport argument key "interactive-widget"')))errors.push(msg.text().slice(0,180))});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  p.on('request',r=>{if(r.method()!=='GET'||(r.url().startsWith('http')&&!r.url().startsWith(root)))requests.push(r.method()+' '+new URL(r.url()).origin)});
  p.setDefaultTimeout(18000);
  const go=path=>p.goto(root+path,{waitUntil:'domcontentloaded'});
  const tap=s=>p.locator(s).first().tap();
  const wait=s=>p.waitForSelector(s);
  const profile=who=>p.evaluate(who=>JSON.parse(localStorage.getItem('magic-harbor-talk-v1:'+who)),who);
  async function check(name){
   await p.evaluate(()=>document.fonts.ready);
   for(const [width,height] of [[320,568],[568,320],[768,1024],[1280,800],[390,844]]){
    await p.setViewportSize({width,height});
    const issues=await p.evaluate(()=>[...document.querySelectorAll('body,button,a,input')].filter(el=>el.getClientRects().length&&(el.scrollWidth>el.clientWidth+2||el.getBoundingClientRect().right>innerWidth+1||el.getBoundingClientRect().left<0)).map(el=>el.textContent.slice(0,60)));
    assert.deepEqual(issues,[],name+' '+width+' '+issues);
   }
   if(process.env.SCREEN_DIR)await p.screenshot({type:'jpeg',quality:65,caret:'initial',path:process.env.SCREEN_DIR+'/'+name+'.jpg',fullPage:true});
  }
  await go('village/?who=tae');await wait('#town-map[data-who=tae]');await tap('#guide');await tap('[data-visit="academy"]');await tap('.talk');await wait('#chat-line');await tap('a[href="#practice"]');
  await wait('[data-scene=cream]');
  assert.equal(await p.getAttribute('[data-level=full]','aria-pressed'),'true');
  await check('home');
  await tap('[data-scene=cream]');await wait('#mic');
  await check('start');
  await tap('#translate');await wait('#meaning');await tap('#hint');await wait('#tip');
  await tap('[data-example="1"]');
  const submit=async text=>{await p.fill('#words',text);await tap('#type button')};
  await submit('not-chocolate privateTest 8675309');await wait('#feedback:not(:empty)');
  assert.equal(await p.innerText('.bar strong'),'1 / 4');
  await submit("I'd like chocolate, please.");await wait('.previous');
  assert.match(await p.innerText('.guide'),/Chocolate it is/);
  await check('second');
  for(let i=0;i<3;i++)await tap('[data-index="1"]');
  await wait('[data-review]');await check('review');
  assert.equal((await profile('tae')).cream,1);
  assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(localStorage)),/8675309|privateTest|I'd like chocolate/i);
  await tap('#retry');await wait('#mic');await tap('#menu');
  assert.equal((await profile('tae')).cream,1);
  await go('village/?who=se');await wait('#town-map[data-who=se]');await tap('#guide');await tap('[data-visit="academy"]');await tap('.talk');await wait('#chat-line');await tap('a[href="#practice"]');
  await wait('[data-level=short][aria-pressed=true]');
  assert.equal(await profile('se'),null);
  for(const id of ['boat','lost']){
   await tap('[data-scene='+id+']');
   for(let i=0;i<3;i++)await tap('[data-index="0"]');
   await wait('[data-review]');await tap('#more');
  }
  assert.deepEqual(await profile('se'),{cream:0,boat:1,lost:1});
  await tap('[data-scene=cream]');await wait('#mic');
  if(!kit){
   await p.evaluate(()=>{window.SpeechRecognition=window.webkitSpeechRecognition=undefined});
   await tap('#mic');await wait('#mic[data-active=true]');
   await p.waitForFunction(()=>document.querySelector('#mic').textContent.includes('녹음 끝내기'));
   await p.waitForTimeout(480);await tap('#mic');await wait('#mine');await tap('#mine');
   await tap('[data-index="0"]');assert.equal(await p.isVisible('#mine'),false);
  }
  if(process.env.ASR){
   const result=await p.evaluate(async()=>{
    const a=await import('./offline.js');
    const {clips}=await import('./audio/index.js');
    await a.prepare();
    const blob=await (await fetch('./audio/'+clips['Chocolate, please.']+'.mp3')).blob();
    const text=await a.transcribe(blob);a.release();return text;
   });
   assert.match(result,/chocolate/i);
   console.log('PASS offline transcription, on-page CSP');
  }
  await go('learning.html?who=se');await wait('.library-home');await tap('[data-subject=english]');
  await wait('a[href*="talk/"]');await tap('a[href*="talk/"]');await wait('#chat-line');await tap('a[href="#practice"]');await wait('[data-level=short][aria-pressed=true]');
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  console.log('PASS',kit?'WebKit':'Chromium','school entry, both levels, three scenarios, hint, repair, local review, sibling isolation, no external requests');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
