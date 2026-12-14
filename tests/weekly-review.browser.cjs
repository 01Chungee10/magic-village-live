// Synthetic records only. Usage: node tests/weekly-review.browser.cjs <site URL ending in />
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
(async()=>{
const b=await (process.env.KIT?webkit:chromium).launch({executablePath:process.env.KIT?undefined:process.env.CHROME});
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ko-KR'}),errors=[],root=process.argv[2];
p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});p.setDefaultTimeout(16000);
await p.goto(root+'village/?who=se');await p.waitForSelector('#town-map[data-who=se]');await p.click('#guide');
await p.waitForSelector('#places a[href*="/review/"]');await p.evaluate(()=>document.fonts.ready);
assert.ok(await p.evaluate(async()=>{await document.fonts.ready;return [...document.fonts].some(f=>f.family==='Plaza'&&f.status==='loaded')}));
await p.click('#places a[href*="/review/"]');await p.waitForSelector('#week');
assert.match(await p.locator('#week').textContent(),/남은 기록이 없습니다/);
await p.evaluate(async()=>{
const {recordTrace}=await import('../platform/trace.js?v=62');
for(let [id,correct,event,ago] of [['a',true,'answer',0],['b',false,'answer',0],['b',true,'retry',0],['c',false,'answer',0],['d',true,'answer',8]]){
 const old=Date.now;Date.now=()=>old()-86400000*ago;
 recordTrace({who:'se',source:'early',subject:'math',skill:'수 세기',session:'session-'+id,itemId:'ma-count-0:'+('abcd'.indexOf(id)),b:0,c:.2,correct,event,prompt:'사과는 몇 개일까? '+id,assisted:event==='retry',response:'3',solution:'4'});Date.now=old
}
});
await p.click('#reload');await p.waitForSelector('#week .jump');
assert.equal(await p.locator('#week .jump').count(),1);
assert.match(await p.locator('#week .jump').textContent(),/c/);assert.match(await p.locator('#week').textContent(),/1 \/ 3/);
for(const width of [320,390,768,1024]){await p.setViewportSize({width,height:800});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))}
await p.click('#week .jump');assert.equal(await p.locator('.record').count(),1);await p.click('[data-who=tae]');await p.waitForFunction(()=>document.querySelector('#week').textContent.includes('태희')&&document.querySelector('#week').textContent.includes('남은 기록이 없습니다'));
assert.deepEqual(errors,[]);console.log('PASS score, correction, last error, seven-day limit, child, links, widths')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
