// Isolated unpaired profiles. Block off-site traffic and POSTs before dispatch.
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:18776/').replace(/\/?$/,'/');
const kit=!!process.env.KIT;
(async()=>{
 const b=await (kit?webkit:chromium).launch();
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,locale:'ko-KR',viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
  p.setDefaultTimeout(18000);
  const errors=[],blocked=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  await p.route('**/*',route=>{
   const r=route.request(),u=new URL(r.url());
   if(r.method()==='GET'&&(u.origin===new URL(base).origin||u.protocol==='data:'))return route.continue();
   blocked.push(r.method()+' '+u.origin);
   return route.abort();
  });
  await p.addInitScript(()=>{
   window.played=[];
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
    const result=start.apply(this,args);
    window.played.push(this.playbackRate.value);
    return result;
   };
   document.addEventListener('playing',e=>window.played.push(e.target.playbackRate),true);
  });
  const tap=s=>p.locator(s).first().tap();
  const line=async selector=>{
   const text=(await p.innerText(selector)).trim();
   assert.match(text,/[a-z]/i);
   assert.doesNotMatch(text,/[가-힣ㄱ-ㅎㅏ-ㅣ]/);
   return text;
  };
  async function ready(){
   await p.waitForSelector('#panel[data-page=chat] #chat-line:not(:empty)');
   await p.waitForSelector('#words');
   await p.waitForFunction(()=>Array.from(document.querySelectorAll('#illustration img')).some(el=>el.complete&&el.naturalWidth>0));
   assert.equal(await p.isVisible('[data-scene]'),false);
   return line('#chat-line');
  }
  async function fit(name){
   await p.evaluate(()=>document.fonts.ready);
   for(const [width,height] of [[320,568],[768,1024],[640,320],[1280,800],[390,844]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    const issues=await p.evaluate(()=>[...document.querySelectorAll('body,button,a,input,#chat-line,#illustration,#example')].filter(el=>{
     const box=el.getBoundingClientRect();
     return el.getClientRects().length&&(el.scrollWidth>el.clientWidth+3||box.right>innerWidth+1||box.left<0);
    }).map(el=>el.id||el.textContent.slice(0,35)));
    assert.deepEqual(issues,[],name+' '+width+' '+issues);
   }
   if(name==='resumed')await p.waitForSelector('#illustration img.revealed[src*="picnic.webp"]');
   if(process.env.SCREEN_DIR)await p.screenshot({type:'jpeg',quality:65,path:process.env.SCREEN_DIR+'/chat-'+name+'.jpg',fullPage:true});
  }
  async function send(text){
   await p.fill('#words',text);
   await tap('#type button');
  }
  await p.goto(base+'talk/?who=se');
  const opening=await ready();
  await fit('opening');
  for(const selector of ['#listen','#slow']){
   const before=await p.evaluate(()=>window.played.length);
   await tap(selector);
   await p.waitForFunction(n=>window.played.length>n,before);
  }
  assert.ok(await p.evaluate(()=>window.played.at(-1)<1),'Slow replay should slow down the voice');
  await tap('#hint');await p.waitForSelector('#example');await line('#example');
  await tap('#hint');await p.waitForSelector('#example',{state:'hidden'});
  await send('나 딸기 아이스크림 먹고 싶어');
  await p.waitForSelector('#panel[data-coaching=true]');
  const coaching=await line('#chat-line');
  assert.notEqual(coaching,opening);
  assert.match(coaching,/ice cream/i);
  await fit('coaching');
  await send('Strawberry ice cream, please.');
  await p.waitForSelector('#panel[data-coaching=false]');
  assert.notEqual(await ready(),coaching);
  await fit('resumed');
  // Change subjects without visiting a menu and go beyond the old five-turn limit.
  for(const text of ['A kite!', 'A dinosaur!', 'A balloon!', 'Ice cream!', 'A kite!']){
   const before=await line('#chat-line');
   await send(text);
   await p.waitForFunction(last=>{
    const line=document.querySelector('#chat-line')?.innerText.trim();
    return line&&line!==last;
   },before);
   await ready();
  }
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('#illustration img'))
   .some(el=>el.complete&&el.naturalWidth>0&&el.src.includes('kite.webp')));
  await send('Bye!');
  await p.waitForSelector('#again');
  await tap('#again');await ready();
  assert.equal(await p.inputValue('#words'),'');
  await p.goto(base+'talk/?who=tae');await ready();
  await tap('#finish');await p.waitForSelector('#again');
  await tap('#again');await ready();
  await tap('a[href="#practice"]');await p.waitForSelector('[data-scene=cream]');
  assert.doesNotMatch(await p.evaluate(()=>JSON.stringify([localStorage,sessionStorage])),/딸기 아이스크림|Strawberry ice cream, please/i);
  assert.deepEqual(blocked,[]);assert.deepEqual(errors,[]);
  console.log('PASS',kit?'WebKit':'Chromium','unpaired conversation, voice replay, English coaching, restart, practice link, responsive layout, no external traffic');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
