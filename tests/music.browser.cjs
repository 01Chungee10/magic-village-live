const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://127.0.0.1:50666/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try {
  const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}});
  page.setDefaultTimeout(30000);
  await page.addInitScript(()=>{
   const Original = Audio;
   window.Audio = class extends Original {
    constructor(...args){super(...args);(window.players ||= []).push(this)}
   };
  });
  const route = s => page.goto(base+s,{waitUntil:'domcontentloaded',timeout:30000});
  const toggle = page.locator('#village-music button');
  await route('');
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  await toggle.click();
  const started=()=>page.waitForFunction(()=>window.players?.some(p=>p.src.includes('/village.mp3')&&p.loop&&!p.paused&&p.currentTime>.05));
  const stopped=()=>page.waitForFunction(()=>window.players?.some(p=>p.src.includes('/village.mp3')&&p.paused));
  await started();
  await page.evaluate(()=>dispatchEvent(new CustomEvent('village:narration',{detail:true})));
  await stopped();
  await page.evaluate(()=>dispatchEvent(new CustomEvent('village:narration',{detail:false})));
  await started();
  await route('early/#try/ma-count-0/0');
  assert.equal(await toggle.getAttribute('aria-pressed'),'true');
  await page.locator('[data-hint]').click();
  await started();
  await toggle.click();
  await stopped();
  await page.reload();
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  for(const path of ['', 'village/','pixel/','early/','early/#try/ma-count-0/0','festival/','festival/season/','moon-post/','fairy-math-garden/','learning.html']){
   await route(path);
   await toggle.waitFor();
   await page.evaluate(()=>document.fonts.ready);
   for (const [width,height] of [[320,568],[390,844],[568,320],[1024,768]]) {
    await page.setViewportSize({width,height});
    const issue=await toggle.evaluate(b=>{
     const r=b.getBoundingClientRect(), h=b.getRootNode().host;
     const hidden=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)!==h;
     const outside=r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1;
     return hidden||outside||h.parentElement.scrollWidth>h.parentElement.clientWidth+2 ? [r.x,r.y,h.parentElement.className,hidden,outside,h.parentElement.scrollWidth,h.parentElement.clientWidth] : null;
    });
    if(issue){process.exitCode=1;console.error('Music control layout',path,width,issue)}
   }
  }
  if(!process.exitCode)console.log('PASS music opt-in, speech pause/resume, saved preference, responsive placement');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
