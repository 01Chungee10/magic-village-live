const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:50666/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try {
  const page=await browser.newPage({locale:'ko-KR',viewport:{width:390,height:844},hasTouch:true});
  page.setDefaultTimeout(25000);
  const errors=[],clips=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{
    if(r.url().includes('/assets/audio/voice/')){
     assert.equal(r.method(),'GET');
     assert.ok(r.url().startsWith(base));
     if(r.url().endsWith('.mp3'))clips.push(r.url());
    }
    if(r.url().includes('/api/narration')||r.url().includes('api.openai.com'))errors.push('client API request');
  });
  await page.addInitScript(()=>{
    Object.defineProperty(window,'speechSynthesis',{configurable:true,get(){throw Error('Native speech used')}});
    window.played=[];window.talking=[];
    const orig=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){window.played.push(this.buffer.duration);return orig.apply(this,args)};
    addEventListener('village:narration',e=>window.talking.push(e.detail));
    const A=Audio;window.Audio=class extends A{constructor(...args){super(...args);(window.players||=[]).push(this)}}
  });
  await page.goto(base+'early/#try/ma-count-0/0');
  await page.locator('#village-music button').tap();
  await page.waitForFunction(()=>window.players.some(a=>!a.paused&&a.currentTime>0));
  const tap=()=>page.locator('[data-listen]').tap();
  await tap();
  await page.waitForFunction(()=>played.length>0);
  assert.ok(await page.evaluate(()=>players.every(a=>a.paused)&&talking.at(-1)===true&&played[0]>.35));
  assert.match(await page.locator('#voice-disclosure').textContent(),/AI/);
  await tap();
  await page.waitForFunction(()=>!talking.at(-1)&&players.some(a=>!a.paused));
  const fetched=clips.length;
  const ordered=await page.evaluate(async()=>{
    const {voiceKey,cue}=await import('../platform/voice-text.js?v=66');
    const labels=Array.from(document.querySelectorAll('[data-pick] span'),e=>e.textContent.trim());
    return Promise.all(['밤하늘에 별이 몇 개 있나요?',...labels.flatMap((s,i)=>[(i+1)+'번',s])].map(t=>voiceKey(cue(t))));
  });
  assert.equal(ordered.length,7);
  await tap();await page.waitForFunction(()=>played.length===2);
  assert.equal(clips.length,fetched);
  await page.waitForFunction(()=>!talking.at(-1));
  assert.deepEqual([...new Set(clips.map(url=>url.split('/').pop().split('.')[0]))],ordered);
  assert.ok(await page.evaluate(()=>players.some(a=>!a.paused)));
  await page.locator('#village-music button').tap();
  const result=await page.evaluate(async()=>{
    const api=await import('../platform/narration.js?v=66');
    const {nodes}=await import('./path.js?v=65');
    const english=Object.values(nodes).find(n=>n.p.id.startsWith('en-')&&n.items[0].text).items[0].text;
    const statuses=[];
    await api.speakNarration([{text:english,lang:'en'}],{slow:true,onStatus:s=>statuses.push(s)});
    return {count:played.length,statuses};
  });
  assert.equal(result.count,9);assert.equal(result.statuses.at(-1),'');
  const before=clips.length;
  const missing=await page.evaluate(async()=>{
    let last;
    await (await import('../platform/narration.js?v=66')).speakNarration(['게시되지 않은 임의 문장 테스트 178'],{onStatus:s=>last=s});
    return last;
  });
  assert.match(missing,/없어요/);assert.equal(clips.length,before);
  assert.deepEqual(errors,[]);
  console.log('PASS real Korean + English clips, disclosure, interruption, replay cache, music resume, no browser speech or text POST');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
