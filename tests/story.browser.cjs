// Disposable unpaired profiles only. These checks must never make a paid call.
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:18774/').replace(/\/?$/,'/');
(async()=>{
 const b=await (process.env.KIT?webkit:chromium).launch();
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,locale:'ko-KR',viewport:{width:390,height:844},reducedMotion:'reduce'});
  p.setDefaultTimeout(18000);
  const errors=[],posts=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  p.on('request',r=>{if(r.method()!=='GET')posts.push(r.method())});
  await p.addInitScript(()=>{
   window.started=0;const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){window.started++;return start.apply(this,args)};
  });
  const tap=selector=>p.locator(selector).first().tap();
  async function fit(){
   for(const [width,height] of [[320,568],[768,1024],[640,320],[390,844]]){
    await p.setViewportSize({width,height});
    const issues=await p.evaluate(()=>[...document.querySelectorAll('body,button,a,input')].filter(el=>el.getClientRects().length&&(el.scrollWidth>el.clientWidth+3||el.getBoundingClientRect().right>innerWidth+1||el.getBoundingClientRect().left<0)).map(el=>el.textContent.slice(0,35)));
    assert.deepEqual(issues,[],width+' '+issues);
   }
  }
  await p.goto(base+'talk/?who=se#practice');await tap('.invitation');
  await p.waitForSelector('#today');await fit();
  for(const scene of ['picnic','garden','boat','stars']){
   const before=await p.evaluate(()=>window.started);
   await tap('[data-story='+scene+']');
   await p.waitForSelector('#words');
   await p.waitForFunction(n=>window.started>n,before);
   await tap('#translate-story');await fit();
   await tap('[data-listen=first]');await p.waitForFunction(n=>window.started>=n+2,before);
   await tap('[data-use="1"]');await p.waitForSelector('#restart');
   await p.waitForFunction(n=>window.started>=n+3,before);
   await tap('#choose-story');
  }
  await tap('a.old');await p.waitForSelector('.places');
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);
  console.log('PASS four unpaired story previews, offline examples, two-way navigation and layout, no POST');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
