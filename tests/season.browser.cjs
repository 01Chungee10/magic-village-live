// Run only in a disposable Chromium context. SEASON_QUICK=1 checks both
// days at the entry level for all five chapters, including on GitHub Pages.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:50618/').replace(/\/?$/,'/');
const root=base+'festival/season/';
const keys=['post','library','academy','garden','closet','harbor'];
const sizes=[[320,568],[390,844],[768,1024]];
const grades=process.env.SEASON_QUICK==='1'?[0]:[0,1,2];

// Solve from the published task data, never by changing the app's state.
async function playRound({keys,g,v}){
 const {getTask,chapters,scope,restore,free}=await import('./engine.js?v=62');
 const el=s=>document.querySelector(s);
 let tag='grade '+g+' day '+v;
 const verify=(condition,why)=>{
  if(!condition)throw Error(tag+' '+why+'\n'+document.body.innerText.slice(0,600));
 };
 const route=async hash=>{
  if(location.hash===hash)return;
  await new Promise(resolve=>{
   addEventListener('hashchange',resolve,{once:true});
   location.hash=hash;
  });
 };
 const seen=new Map();
 const inspect=stage=>{
  const width=document.documentElement.scrollWidth;
  verify(width<=innerWidth+1,stage+' page overflow '+width+' > '+innerWidth);
  for(const b of document.querySelectorAll('button,a[href]')){
   const box=b.getBoundingClientRect();
   if(!box.width||!box.height)continue;
   verify(box.left>=-2&&box.right<=innerWidth+2,stage+' offscreen '+b.textContent);
   if(b.clientWidth)verify(b.scrollWidth<=b.clientWidth+2,stage+' clipped '+b.textContent);
  }
  for(const image of document.images){
   const src=image.currentSrc||image.src;
   verify(src,stage+' empty image');
   if(!seen.has(src))seen.set(src,tag+' '+stage);
  }
 };
 const click=(action,i)=>{
  const b=el('[data-do="'+action+'"]'+(i==null?'':'[data-i="'+i+'"]'));
  verify(b&&!b.disabled&&!b.closest('[inert],[hidden]'),action+' unavailable '+i);
  b.click();
 };
 await document.fonts.ready;
 const modes=new Set();
 let count=0;
 for(let n=2;n<=6;n++){
  for(const [i,key] of keys.entries()){
   tag=[n,key,'grade '+g,'day '+v,innerWidth+'px'].join('/');
   await route('#'+n+'/'+key);
   const task=getTask(n,i,g,v);
   verify(el('[data-task][data-v="'+v+'"]')&&!el('[data-solved]'),'expected fresh task');
   verify(document.body.textContent.includes(task.prompt),'wrong prompt: '+task.prompt);
   inspect('start');
   const answer=task.mode==='design'?Array.from({length:task.size},(_,k)=>k%task.options.length)
    :task.mode==='choose'?[v%task.options.length]:task.answer||task.solutions?.[0];
   verify(answer?.length,'missing solution');
   if(task.mode==='assign'){
    for(const [option,bin] of answer.entries())for(let k=0;k<=bin;k++)click('pick',option);
   }else for(const option of answer)click('pick',option);
   inspect('selection');
   click('check');
   verify(el('[data-solved]'),'rejected '+JSON.stringify(answer));
   const state=restore(JSON.parse(localStorage.getItem(scope('se',g,n,i))),n,i,g);
   verify(state.run?.solved&&state.run.v===v&&state.done,'missing saved result');
   verify(state.keeps.length===v+1,'missing keepsake');
   verify(state.review?.solo===!free(task),'incorrect independent-work flag');
   inspect('result');
   modes.add(task.mode);
   count++;
  }
  await route('#'+n);
  verify(!el('[data-task]')&&document.body.textContent.includes(chapters[n-2].title),'chapter list');
  inspect('chapter');
 }
 await route('#book');
 for(const c of chapters)verify(document.body.textContent.includes(c.title),'missing '+c.title);
 inspect('book');
 // Intermediate DOM elements have already been recycled. Check each unique
 // image from all three states, including those no longer in the document.
 await Promise.all([...seen].map(async ([src,where])=>{
  const img=new Image();img.src=src;
  try{await img.decode()}catch{throw Error(where+' broken image '+src)}
 }));
 return {count,modes:[...modes],images:seen.size};
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage({locale:'ko-KR',isMobile:true,hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  p.setDefaultTimeout(15000);
  await p.addInitScript(()=>{
   const start=Date.parse('2026-12-15T23:00:00+09:00');
   Date.now=()=>start+Number(sessionStorage.getItem('season-test-time')||0)+Math.floor(performance.now());
  });
  const open=async(who,g)=>{
   await p.goto(root+'?who='+who+'&grade='+g+'#2/post');
   await p.waitForSelector('[data-task]');
  };
  const tap=(a,i)=>p.locator('[data-do="'+a+'"]'+(i==null?'':'[data-i="'+i+'"]')).first().tap();
  let count=0;
  for(const v of [0,1]){
   // Two hours cross midnight in Korea but not in UTC.
   if(v)await p.evaluate(()=>sessionStorage.setItem('season-test-time','7200000'));
   for(const g of grades){
    const [width,height]=sizes[g];
    await p.setViewportSize({width,height});
    await open('se',g);
    const result=await p.evaluate(playRound,{keys,g,v});
    console.log('PASS',width+'x'+height,'grade',g,'day',v,result);
    count+=result.count;
   }
  }
  assert.equal(count,60*grades.length);
  await p.setViewportSize({width:375,height:667});
  await open('tae',0);
  await p.waitForSelector('[data-task][data-v="0"]');
  // The first order is strawberries, superseded by grapes. Recovery with
  // assistance must still work after both a draft reload and a solved reload.
  await tap('pick',0);await tap('check');
  assert.equal(await p.locator('[data-solved]').count(),0);
  await tap('hint');await tap('clear');await tap('pick',1);
  await p.reload();await p.waitForSelector('[data-task]');
  await tap('check');await p.waitForSelector('[data-solved]');
  await p.reload();await p.waitForSelector('[data-solved]');
  const attempts=await p.evaluate(async()=>{
   const {readAll}=await import('../../platform/trace.js?v=62');
   return (await readAll('tae')).filter(r=>r.source==='season'&&r.event!=='hint').map(r=>r.attempt).sort();
  });
  assert.deepEqual(attempts,[1,2]);
  await open('se',0);
  await p.waitForSelector('[data-task][data-v="1"]');
  await p.waitForSelector('[data-solved]');
  assert.deepEqual(errors,[]);
  console.log('PASS',count,'season tasks, KST midnight, touch, retry, draft, reload, profile isolation');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
