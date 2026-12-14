// All fixture state is disposable. Run each viewport through the episode,
// an alternate check a day later, and both player-selected endings.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:50618/';
const sizes=[[320,568],[360,640],[375,667],[390,844],[768,1024],[1024,768],[568,320],[667,375],[844,390],[1366,768]];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 let failures=0,states=0;
 try{
  const p=await browser.newPage({locale:'ko-KR',hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.addInitScript(()=>{
   const start=Date.now();
   window.offset=0;Date.now=()=>start+window.offset+Math.floor(performance.now())
  });
  await p.goto(base+'festival/?who=se');
  await p.waitForSelector('.grid');await p.evaluate(()=>document.fonts.ready);
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   const result=await p.evaluate(()=>{
    const fail=[],query=s=>document.querySelector(s);
    let count=0;
    const press=(a,i)=>{
     const el=query('[data-a="'+a+'"]'+(i==null?'':'[data-i="'+i+'"]'));
     if(!el||el.disabled)throw Error('action '+a+'/'+i+' '+document.querySelector('.room')?.innerText);
     el.click();
    };
    const check=name=>{
     const bottom= Math.max(query('.actions').getBoundingClientRect().bottom-innerHeight,
       document.documentElement.scrollHeight-innerHeight,document.documentElement.scrollWidth-innerWidth);
     const bad=[...document.querySelectorAll('button,.toy,.status,.rule,.pot,.eye b,.eye small,.tape,.garden,.sky,.lights,.actions,.album')].find(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2);
     if(bottom>1||bad)fail.push([name,bottom,bad?.className,bad?.textContent.slice(0,42)]);
     count++;
    };
    for(let v=0;v<2;v++){
     window.offset+=86400000;
     for(let g=0;g<3;g++){
      press('level',g);
      for(const k of [4,0,1,2,3,5]){
       press('play',k);
       if(query('[data-a="next"]'))press('reset');
       const name=[v,g,k].join('/');
       const state=JSON.parse(localStorage.getItem('magic-village-festival-v1:se')).journeys[g].runs[k];
       if(k!==4&&state.variant!==v)throw Error('wrong day '+name);
       check(name+' start');press('hint');check(name+' hint');
       if(k!==4){
        if(k===0)press('toggle',v?3:1);
        if(k===1)press('one',v?1:0);
        if(k===2)for(let i=0;i<[5,3,4][g];i++)press('add',[2,5,6][g]);
        if(k===5){press('fish',0);if(g===0)press('fish',4)}
        press('check');if(!query('.status.hint'))throw Error(name+' missed distractor');
        check(name+' error');press('check');press('hint');check(name+' example');press('reset');
       }
       if(k===0)for(const i of (v?[[0,2],[2],[0,1]]:[[0,3],[3],[0,2]])[g])press('toggle',i);
       if(k===1){if(g===2)press('underline',0);press('one',v?0:2)}
       if(k===2)for(const i of (v?[[2,2],[5,3,2],[2,2,4,6]]:[[1,2,2],[5,3,3],[6,6,2,2]])[g])press('add',i);
       if(k===3){press('water');if(g){press('light');press('predict',1)}}
       if(k===4)for(const i of (g?[0,2,3]:[2,3]))press('mark',i);
       if(k===5)for(const i of (v?[[0,1],[0,1,3],[0,1,2,3]]:[[0,1],[0,1,4],[0,1,2,5]])[g])press('fish',i);
       check(name+' selected');press('check');
       if(!query('.status.ok'))throw Error(name+' '+query('.status').textContent);
       check(name+' complete');press('back');
      }
      press('play',6);press('ending',1);check('lights'+g);press('ending',2);check('flag'+g);press('back');
     }
    }
    return {count,fail};
   });
   states+=result.count;failures+=result.fail.length;
   console.log(width,height,result.count,'fails',result.fail.length,JSON.stringify(result.fail.slice(0,6)));
  }
  assert.deepEqual(errors,[]);assert.equal(failures,0);
  console.log('PASS festival layout, both rounds,',states,'states');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
