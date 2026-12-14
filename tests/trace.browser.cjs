// Separate, disposable browser contexts only. Never use real profile data.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:18758/';
async function download(page,button){
 const [d]=await Promise.all([page.waitForEvent('download'),page.click(button)]);
 const chunks=[];
 for await(const v of await d.createReadStream())chunks.push(v);
 return Buffer.concat(chunks).toString('utf8');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 const errors=[];
 try{
  async function journey(ok){
   const p=await browser.newPage({locale:'ko-KR',hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
   p.setDefaultTimeout(12000);
   p.on('pageerror',e=>errors.push(String(e)));
   const tap=sel=>p.locator(sel).first().tap();
   const jump=async path=>{await p.goto(base+path,{waitUntil:'load'})};
   const rows=()=>p.evaluate(async()=> (await import('../platform/trace.js?v=60')).readAll('tae'));
   async function item(){
    await p.waitForSelector('.task');
    return p.evaluate(async()=>{
     const r=JSON.parse(localStorage.getItem('magic-village-fit-v1:tae:ma'));
     const {nodes}=await import('./path.js?v=60');
     const {earlyItem}=await import('../platform/route-irt.js?v=60');
     const n=nodes[r.key],slot=r.queue[0];
     return {...earlyItem(r.key,n,slot),q:n.items[slot]};
    });
   }
   async function solve(q,correct){
    if(q.answer!=null){
     for(const d of String(correct?q.answer:q.answer+1))await tap('[data-digit="'+d+'"]');
    }else{
     const count=q.order?.length||q.pick||1;
     for(let j=0;j<count;j++)await tap('[data-pick="'+(correct?j:q.order?count-1-j:j+1)+'"]');
    }
    await tap('[data-send]');
   }
   await jump('early/?who=tae&grade=1#fit/ma');
   const first=await item();
   await solve(first.q,ok);
   if(!ok){
    await p.waitForSelector('.hinted');
    await p.reload();await p.waitForSelector('.hinted');await tap('[data-send]');
   }
   await p.waitForSelector('.feedback');await p.reload();await p.waitForSelector('.feedback');
   const initial=await rows(),e=initial.find(r=>r.event==='answer');
   assert.equal(initial.length,ok?1:3);
   assert.equal(e.correct,ok);assert.ok(e.independent);assert.equal(e.b,first.b);
   assert.ok(e.ms>=0&&e.response&&e.prompt&&e.solution);
   assert.equal(e.thetaAfter>0,ok);
   assert.equal(initial.filter(r=>r.independent).length,1);
   await tap('[data-next]');
   const second=await item();
   assert.notEqual(first.itemId,second.itemId);
   console.log('response',ok,first.itemId,first.b,'=>',second.itemId,second.b);
   await tap('[data-hint]');await solve(second.q,true);await tap('[data-next]');
   const third=await item();await solve(third.q,true);await tap('[data-next]');
   await p.waitForURL(/#fitEnd\//);
   const events=await rows();
   assert.equal(events.length,ok?4:6);
   assert.equal(events.filter(r=>r.independent).length,2);
   assert.equal(new Set(events.map(r=>r.id)).size,events.length);
   assert.equal(new Set(events.map(r=>r.session)).size,1);
   await jump('learning.html?who=tae&view=parents');
   await p.waitForSelector('.history-page-link');
   const legacy=await p.evaluate(async()=>{
    const t=await import('./platform/progress.js'),c=await import('./platform/catalog.js');
    const game=await c.loadGame((await c.loadCatalog()).find(e=>e.id==='growth-math-1'));
    const round=t.beginRound(game),q=game.questions.find(q=>q.id===round.ids[0]);
    return {a:t.answerQuestion(game,q.answer),prompt:q.prompt};
   });
   assert.equal(legacy.a.correct,true);
   await p.evaluate(async()=>{
    await import('./platform/number-lab.js?v=59');
    const lab=document.createElement('number-lab');document.body.append(lab);
    const find=s=>lab.shadowRoot.querySelector(s);
    find('details').open=true;
    for(const v of ['8','9']){
     find('input').value=v;find('form').requestSubmit();
     if(v==='8')find('.tip').click();
    }
    lab.remove();
   });
   await tap('.history-page-link');await p.waitForSelector('#history details.record');
   const json=JSON.parse(await download(p,'#json')),school=json.filter(v=>v.source==='school');
   assert.equal(json.length,events.length+4);
   const lab=json.filter(v=>v.source==='practice');
   assert.equal(lab.length,3);
   assert.ok(lab.every(v=>v.practice&&!v.independent&&v.thetaAfter===null));
   assert.ok(lab.some(v=>v.event==='retry'&&v.response==='9'&&v.correct));
   assert.equal(school.length,1);assert.equal(school[0].id,legacy.a.eventId);
   assert.ok(school[0].prompt.includes(legacy.prompt)&&school[0].solution&&school[0].response,JSON.stringify(school[0]));
   assert.ok(school[0].independent&&Number.isFinite(school[0].thetaBefore));
   assert.equal(await p.locator('#history details.record').count(),json.length);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   await p.selectOption('#source','early');await p.selectOption('#result','wrong');
   assert.equal(await p.locator('#history details.record').count(),ok?0:2);
   if(!ok){
    const csv=await download(p,'#csv');
    assert.ok(csv.includes(e.id)&&!csv.includes(school[0].id));
   }
   await tap('[data-who=se]');await p.waitForSelector('#content');
   await p.waitForFunction(()=>document.querySelector('#json').disabled);
   assert.equal(await p.locator('#history details.record').count(),0);
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sparkle-learner-v1')).id),'tae');
   if(!ok){
    const q=await browser.newPage({locale:'ko-KR',viewport:{width:360,height:760}});
    q.setDefaultTimeout(12000);q.on('pageerror',e=>errors.push(String(e)));
    const writes=[];
    q.on('request',req=>{if(req.method()!=='GET')writes.push(req.url())});
    const sendFile=async items=>q.setInputFiles('#archive',{name:'record.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(items))});
    await q.goto(base+'review/?who=se');await q.waitForSelector('#content');
    await q.click('#restore summary');await sendFile(json);
    await q.waitForFunction(()=>document.querySelector('#preview').textContent.includes('다른 아이'));
    assert.equal(await q.locator('#confirm').isVisible(),false);
    await q.click('[data-who=tae]');await q.waitForSelector('#content');
    await sendFile(json);await q.waitForSelector('#confirm');
    assert.equal(await q.locator('.record').count(),0);
    await q.click('#cancel-import');
    assert.equal(await q.locator('.record').count(),0);
    await sendFile(json);await q.click('#add-records');await q.waitForSelector('.record');
    const restored=JSON.parse(await download(q,'#json'));
    assert.deepEqual(restored.map(r=>r.id).sort(),json.map(r=>r.id).sort());
    assert.equal(restored.filter(r=>r.reference).length,1);
    assert.equal(await q.evaluate(()=>localStorage.getItem('sparkle-learning-progress-v3')),null);
    const estimate=page=>page.evaluate(async()=>(await import('../platform/trace.js?v=60')).ability('tae','early','math'));
    assert.deepEqual(await estimate(q),await estimate(p));
    await q.reload();await q.waitForSelector('.record');await q.click('#restore summary');
    await sendFile(json);await q.waitForFunction(()=>document.querySelector('#preview').textContent.includes('새 기록 0건'));
    assert.equal(await q.locator('#confirm').isVisible(),false);
    const secondDevice={...events.find(r=>r.independent),id:'other-device-123',session:'second',at:Date.now()+1};
    delete secondDevice.tick;
    await sendFile([...json,secondDevice]);await q.click('#add-records');
    await q.waitForFunction(n=>document.querySelectorAll('.record').length===n,json.length+1);
    assert.deepEqual(await estimate(q),await estimate(p));
    await q.selectOption('#result','independent');
    assert.equal(await q.locator('.record').count(),2);
    assert.deepEqual(writes,[]);await q.close();
    console.log('PASS JSON round-trip across clean devices, preview, cancellation, sibling rejection, no duplicate evidence or cloud writes');
   }
   await p.close();
   return [first.itemId,second.b];
  }
  const hit=await journey(true),miss=await journey(false);
  assert.equal(hit[0],miss[0]);assert.ok(hit[1]>miss[1]);
  assert.deepEqual(errors,[]);
  console.log('PASS answer, retry, hints, EAP branching, refresh, legacy join, exports and profile separation');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
