// An isolated visit, including the route a family would use to move artwork.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:50618/').replace(/\/?$/,'/');
const root=base+'festival/season/';
const shots=process.env.SCREEN_DIR;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const errors=[];
  async function open(){
   const p=await browser.newPage({locale:'ko-KR',viewport:{width:390,height:844},hasTouch:true,isMobile:true});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
   p.setDefaultTimeout(22000);
   return p;
  }
  const p=await open();
  const wait=s=>p.waitForSelector(s);
  const tap=s=>p.locator(s).first().tap();
  const press=(a,k)=>tap('[data-do="'+a+'"]'+(k===undefined?'':'[data-i="'+k+'"]'));
  const visit=async path=>{await p.goto(root+'?who=se&grade=0#'+path);await wait('[data-task]')};
  async function shot(name){
   if(!shots)return;
   await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))});
   await p.screenshot({path:shots+'/'+name+'.jpg',quality:64,fullPage:true,animations:'disabled'});
  }
  await p.goto(base+'village/?who=se');
  await wait('#town-map[data-who=se]');await tap('#guide');
  const toBook=await p.locator('#places a[href*="season/"][href$="#book"]').getAttribute('href');
  assert.equal(toBook,root+'?who=se#book');
  for(const kind of ['post','library','academy','garden','closet','harbor']){
   await tap('#places [data-visit="'+kind+'"]');
   const target=await p.locator('#places a[href*="season/"]').getAttribute('href');
   assert.equal(target,root+'?who=se#house-'+kind);
   await tap('#back-map');
  }
  await tap('#places a[href*="season/"]');await wait('.shelf');
  await shot('shelf');
  await tap('a[href="#2"]');await wait('.buildings');await shot('market');
  await tap('a[href="#2/post"]');await wait('[data-task]');await shot('order');
  await press('pick',1);await press('check');await wait('[data-solved]');
  await visit('6/post');await press('pick',0);await press('check');
  await press('pair');await press('pairPick',0);await press('pairPick',2);await press('pairCheck');
  assert.match(await p.locator('.tip').textContent(),/같은/);await press('pairEnd');
  await visit('6/closet');
  for(const i of [0,1,0,1])await press('pick',i);
  await press('check');await wait('[data-solved]');await shot('gift');
  assert.equal(await p.locator('.gift .keepsake img').count(),4);
  await visit('6/harbor');await press('pick',1);await press('check');await wait('[data-solved]');
  await p.goto(root+'?who=se&grade=0#album');await wait('.exhibit article');
  assert.equal(await p.locator('.exhibit article').count(),4);
  await p.goto(base+'review/?who=se');await wait('#history .record');
  await p.selectOption('#source','season');
  assert.equal(await p.locator('.record').count(),4);
  const [file]=await Promise.all([p.waitForEvent('download'),tap('#json')]);
  const pieces=[];for await(const b of await file.createReadStream())pieces.push(b);
  const buffer=Buffer.concat(pieces),rows=JSON.parse(buffer);
  assert.equal(rows.length,4);assert.equal(rows.filter(r=>r.correct===null).length,3);
  assert.ok(rows.every(r=>!r.independent&&r.practice&&r.b===null&&r.thetaAfter===null));
  const dest=await open();
  await dest.goto(base+'review/?who=se');await dest.waitForSelector('#content');await dest.click('#restore summary');
  const choose=()=>dest.setInputFiles('#archive',{name:'story.json',mimeType:'application/json',buffer});
  await choose();await dest.click('#add-records');await dest.waitForSelector('.record');
  await choose();await dest.waitForFunction(()=>document.querySelector('#preview').textContent.includes('새 기록 0건'));
  await dest.goto(root+'?who=se&grade=0#album');await dest.waitForSelector('.exhibit article');
  assert.equal(await dest.locator('.exhibit article').count(),4);
  assert.equal(await dest.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('mv-season-v1:')).length),0);
  await dest.goto(root+'?who=tae&grade=0#album');await dest.waitForSelector('.exhibit',{state:'attached'});
  assert.match(await dest.locator('.cover p').textContent(),/부탁을 하나/);
  assert.equal(await dest.locator('.exhibit article').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS map, six building links, book, joint rule play, paired artwork, ending, archive reimport, no progress or sibling transfer');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
