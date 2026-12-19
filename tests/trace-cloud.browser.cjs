// A throwaway QA family only. Never point at a child's family code or browser.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const code=process.env.MV_TRACE_TEST_CODE;
const root=process.argv[2]||'http://127.0.0.1:18668/';
assert.ok(/^MVQAv68_[a-f0-9]{64}$/.test(code),'Temporary QA code required');
(async()=>{
 const b=await chromium.launch();
 try{
  const errors=[];
  async function fresh(){
   const p=await b.newPage({viewport:{width:390,height:844},locale:'ko-KR'});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Content Security Policy'))errors.push(m.text().slice(0,100))});
   p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)});
   p.setDefaultTimeout(20000);
   await p.goto(root+'early/?who=tae');
   await p.waitForSelector('.study-home');
   return p;
  }
  async function pair(p){
   await p.evaluate(async code=>{
    const {CLOUD_CONFIG:c}=await import('../platform/cloud-config.js');
    const r=await fetch(c.url+'/rest/v1/rpc/magic_family_pair',{method:'POST',
     headers:{apikey:c.publishableKey,'Content-Type':'application/json'},
     body:JSON.stringify({p_code:code,p_device_key:'mv68-test-'+crypto.randomUUID(),p_label:'Isolated QA'})});
    if(!r.ok)throw Error('Pairing unavailable');
    const {familyId,deviceId}=await r.json();
    localStorage.setItem('sparkle-cloud-state-v2',JSON.stringify({version:2,familyId,deviceId}));
    localStorage.setItem('sparkle-family-pairing-code-v1',code);
   },code);
  }
  const sync=p=>p.evaluate(async()=> (await import('../platform/trace-sync.js?v=68')).syncTraces());
  const rows=p=>p.evaluate(async()=>{
    const t=await import('../platform/trace.js');
    const a=await t.readAll('tae'),s=await t.readAll('se');
    return [a.length,s.length,t.ability('tae','early','math').n,new Set([...a,...s].map(x=>x.id)).size];
  });
  const a=await fresh(),other=await fresh();
  assert.equal((await sync(a)).state,'local');
  await a.evaluate(async()=>{
   const {recordTrace}=await import('../platform/trace.js');
   const x={source:'early',who:'tae',subject:'math',itemId:'ma-count-1:1',event:'answer',correct:true,b:.1,c:0,prompt:'두 수를 더하세요.',solution:'5',response:'5'};
   recordTrace(x);recordTrace({...x,event:'hint',correct:null});
   recordTrace({...x,who:'se',correct:false});
   for(let i=0;i<60;i++)recordTrace({...x,practice:true});
   const log=await import('../platform/response-log.js');
   log.appendEvent({version:1,eventId:'qa-school-1',learnerKey:'tae',eventType:'answer',sessionId:'test-1',
    gameId:'growth-math-1',questionId:'qa-1',subject:'math',skill:'수 세기',itemVersion:'test',
    submittedAt:Date.now(),presentedAt:null,responseMs:1100,attemptIndex:1,isCorrect:true,hintUsed:false,
    assistanceUsed:false,independentFirst:true,difficulty:0,guessing:0,thetaBefore:0,thetaAfter:.2,modelVersion:'qa',
    difficultySource:'editorial_provisional',response:1});
  });
  await pair(a);await pair(other);
  const result=await sync(a);
  console.log('First delivery',result.state,result.sent,errors);
  assert.equal(result.state,'synced');assert.equal(result.sent,64);
  assert.equal((await sync(a)).sent,0);
  const got=await sync(other);assert.equal(got.received,64);
  assert.deepEqual(await rows(other),[63,1,1,64]);
  assert.equal((await sync(other)).sent,0);
  await other.goto(root+'review/?who=tae');
  await other.waitForSelector('#delivery[data-state=synced]');await other.waitForSelector('.record');
  assert.deepEqual(await rows(other),[63,1,1,64]);
  console.log('PASS paired review, paging, ID deduplication, sibling and one independent observation');
  await a.context().setOffline(true);
  await a.evaluate(async()=>{const {recordTrace}=await import('../platform/trace.js');
   recordTrace({source:'early',who:'se',subject:'life',itemId:'lf-care-0:1',event:'answer',correct:true,c:0,b:-.1})});
  assert.equal((await sync(a)).state,'pending');
  await a.context().setOffline(false);
  await a.waitForFunction(async()=> (await import('../platform/trace-sync.js?v=68')).traceStatus().state!=='syncing');
  assert.equal((await sync(a)).state,'synced');
  await other.evaluate(()=>{
    window.reloaded=[];
    addEventListener('magic-trace-status',e=>window.reloaded.push(e.detail));
  });
  await other.click('#reload');
  await other.waitForFunction(()=>window.reloaded.some(event=>event.state==='synced'||event.state==='pending'));
  console.log('Manual refresh',await other.evaluate(()=>window.reloaded));
  await other.click('[data-who=se]');
  await other.waitForFunction(()=>document.querySelectorAll('.record').length===2);
  assert.deepEqual(await rows(other),[63,2,1,65]);
  assert.deepEqual(errors,[]);
  console.log('PASS offline retry and cloud refresh with two independent browser contexts');
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.replaceAll(code,'[redacted]'));process.exitCode=1});
