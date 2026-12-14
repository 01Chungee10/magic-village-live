// Full question layout sweep. Run locally with a static server and Playwright.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:18758/';
const dimensions=[[320,568],[568,320],[375,667],[667,375],[390,844],[820,1180],[768,1024],[844,390],[1024,768],[1280,720]];
const errors=[];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage({locale:'ko-KR',hasTouch:true,viewport:{width:320,height:568}});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.goto(base+'early/#try/ma-count-0/0');
  await p.waitForSelector('.quiz');await p.evaluate(()=>document.fonts.ready);
  for(const [width,height] of dimensions){
   await p.setViewportSize({width,height});
   const result=await p.evaluate(async()=>{
     const {nodes}=await import('./path.js');
     const fail=[],sizes={},query=s=>document.querySelector(s);
     let states=0,questions=0;
     function check(name){
       states++;
       const c=query('.quiz');
       sizes[c.dataset.size]=(sizes[c.dataset.size]||0)+1;
       const boxes=['.story','.desk','.qbar','.task','.options button','.feedback','.keys','.prompt','.evidence','.diagram','.sets','.sequence'];
       let bad=[...document.querySelectorAll(boxes.join(','))].find(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2);
       const bar=query('.qbar').getBoundingClientRect(),desk=query('.desk').getBoundingClientRect(),track=query('.track').getBoundingClientRect();
       const over=Math.round(Math.max(desk.bottom-bar.top,track.bottom-desk.top,bar.bottom-innerHeight,document.documentElement.scrollHeight-innerHeight,document.documentElement.scrollWidth-innerWidth));
       if(bad||over>1)fail.push([name,c.dataset.size,bad?.className||'',over]);
     }
     for(const [k,n] of Object.entries(nodes)){
       for(const [i,q] of n.items.entries()){
         questions++;
         const id=k+'/'+i;
         history.replaceState(null,'','#try/'+id);dispatchEvent(new HashChangeEvent('hashchange'));
         check(id);query('[data-hint]').click();check(id+' hint');
         const opt=v=>query('[data-pick="'+v+'"]');
         if(q.answer!=null){query('[data-digit="'+(q.answer===0?1:0)+'"]').click()}
         else if(q.order)q.order.forEach((_,i)=>opt(q.order.length-i-1).click());
         else for(let j=0;j<(q.pick||1);j++)opt(q.choices.length-1-j).click();
         query('[data-send]').click();query('[data-send]').click();
         if(!query('.feedback'))throw Error('No feedback '+id);
         check(id+' why');
       }
     }
     return {questions,states,sizes,count:fail.length,fail:fail.slice(0,16)};
   });
   console.log(width,height,JSON.stringify(result));
   if(result.count||result.questions!==348)process.exitCode=1;
  }
  if(errors.length)throw Error(errors.slice(0,4).join(' '));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
