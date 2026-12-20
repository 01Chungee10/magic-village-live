// Isolated browser test. Only static files on the loopback server can leave
// the test harness. All credentials, transcripts, audio and devices are fake.
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:18777/').replace(/\/?$/,'/');
const origin=new URL(base).origin;
assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(base).hostname));
const kit=!!process.env.KIT;
const code='synthetic-pairing-for-auto-talk-1234';
const token='ek_mock_1234567890';
function silentWav(){
 const size=24000*2*.45,b=Buffer.alloc(44+size);
 b.write('RIFF');b.writeUInt32LE(size+36,4);b.write('WAVEfmt ',8);
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);
 b.writeUInt32LE(24000,24);b.writeUInt32LE(48000,28);
 b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);
 b.write('data',36);b.writeUInt32LE(size,40);
 return b.toString('base64');
}
const wav=silentWav();
function install({code,token}){
 localStorage.setItem('sparkle-family-pairing-code-v1',code);
 localStorage.setItem('sparkle-cloud-state-v2',JSON.stringify({familyId:'test-only'}));
 const tracks=[],sockets=[],outputs=new Set();
 const qa=window.qa={started:0,appends:0,commits:0,plays:0,overlap:0,probes:0,unexpected:[],hold:false};
 qa.released=()=>tracks.length>0&&tracks.every(t=>t.readyState==='ended')&&sockets.every(ws=>ws.readyState===3);
 const mediaDevices=new EventTarget();
 mediaDevices.getUserMedia=async()=>{
  const track=Object.assign(new EventTarget(),{
   enabled:true,muted:false,readyState:'live',kind:'audio',stop(){this.enabled=false;this.readyState='ended'}
  });
  qa.started++;tracks.push(track);
  return {getAudioTracks:()=>[track],getTracks:()=>[track]};
 };
 Object.defineProperty(navigator,'mediaDevices',{value:mediaDevices});
 const Context=window.AudioContext||window.webkitAudioContext;
 Object.defineProperty(Context.prototype,'audioWorklet',{value:{async addModule(){}}});
 Context.prototype.createMediaStreamSource=()=>({connect(){},disconnect(){}});
 let port;
 window.AudioWorkletNode=class{
  connect(){port=this.port}
  disconnect(){if(port===this.port)port=null}
  port={onmessage:null,close(){},postMessage:cmd=>{
   if(cmd==='stop')queueMicrotask(()=>this.port.onmessage?.({data:'stopped'}));
  }};
 };
 // Deliver 100 ms packets directly to the capture callback. Ignore track.enabled
 // to also exercise rejection of late packets queued before a track was muted.
 qa.feed=(count,speech=false)=>{
  for(let n=0;n<count;n++){
   const data=new Uint8Array(4800);
   const view=new DataView(data.buffer);
   if(speech)for(let i=0;i<2400;i++)view.setInt16(2*i,Math.round(2200*Math.sin(2*Math.PI*240*i/24000)),true);
   port?.onmessage?.({data});
  }
 };
 qa.say=()=>{qa.feed(6,true);qa.feed(20)};
 const start=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(...args){
  const result=start.apply(this,args);
  qa.plays++;outputs.add(this);
  this.addEventListener('ended',()=>outputs.delete(this),{once:true});
  setTimeout(()=>{if(outputs.has(this)){qa.probes++;qa.feed(3,true)}},55);
  return result;
 };
 window.WebSocket=class{
  constructor(url,protocols){
   if(url!=='wss://api.openai.com/v1/realtime?intent=transcription'||protocols?.[1]!=='openai-insecure-api-key.'+token)qa.unexpected.push('socket');
   this.bufferedAmount=0;this.readyState=1;sockets.push(this);
   queueMicrotask(()=>this.onmessage?.({data:JSON.stringify({type:'session.created',session:{
    type:'transcription',audio:{input:{format:{type:'audio/pcm',rate:24000},turn_detection:null,transcription:{model:'gpt-live-transcribe'}}}
   }})}));
  }
  send(raw){
   const {type}=JSON.parse(raw);
   if(type==='input_audio_buffer.append'){
    qa.appends++;
    if(outputs.size)qa.overlap++;
    return;
   }
   if(type==='input_audio_buffer.clear')return;
   if(type!=='input_audio_buffer.commit'){qa.unexpected.push(type);return}
   const n=++qa.commits;
   const transcript=['나는 딸기 아이스크림이 먹고 싶어','I want strawberry ice cream, please!','A blue dragon!'][n-1]||'Late reply!';
   const receive=this.onmessage;
   const emit=event=>receive?.({data:JSON.stringify({...event,item_id:'fixture-'+n})});
   queueMicrotask(()=>{
    emit({type:'input_audio_buffer.committed'});
    emit({type:'conversation.item.input_audio_transcription.delta',delta:transcript.slice(0,5)});
    const complete=()=>emit({type:'conversation.item.input_audio_transcription.completed',transcript});
    if(qa.hold)qa.late=complete;
    else {complete();complete()}
   });
  }
  close(){this.readyState=3}
 };
 qa.hide=hidden=>{
  Object.defineProperty(document,'hidden',{value:hidden,configurable:true});
  Object.defineProperty(document,'visibilityState',{value:hidden?'hidden':'visible',configurable:true});
  document.dispatchEvent(new Event('visibilitychange'));
 };
}
(async()=>{
 const browser=await (kit?webkit:chromium).launch();
 const errors=[],posts=[];
 const p=await browser.newPage({isMobile:true,hasTouch:true,locale:'ko-KR',viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
 let release,waiting=false,authorizations=0;
 try{
  p.setDefaultTimeout(14000);
  p.on('pageerror',e=>errors.push(e.message));
  if(p.routeWebSocket)await p.routeWebSocket('**/*',ws=>{errors.push('native WebSocket');ws.close()});
  await p.addInitScript(install,{code,token});
  const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'apikey,content-type','access-control-allow-methods':'POST,GET,OPTIONS'};
  await p.route('**/*',async route=>{
   const r=route.request(),url=new URL(r.url());
   const method=r.method();
   if(url.origin===origin&&method==='GET')return route.continue();
   if(url.origin==='https://czynhzckftudetvcynjq.supabase.co'&&/^\/functions\/v1\/talk-(listen|chat)$/.test(url.pathname)){
    if(method==='OPTIONS')return route.fulfill({headers,status:204});
    if(url.pathname.endsWith('listen')){
     if(method==='GET')return route.fulfill({headers,json:{ready:true}});
     if(method==='POST'){
      if(r.postData()!==JSON.stringify({code}))errors.push('unexpected credential payload');
      authorizations++;
      return route.fulfill({headers,json:{value:token,expires_at:Math.floor(Date.now()/1000)+15}});
     }
    }
    if(method==='POST'&&url.pathname.endsWith('chat')){
     const data=r.postDataJSON();
     if(data.code!==code||/아이스크림|I want strawberry|Late reply|A blue dragon|ek_mock_/.test(r.postData()))errors.push('raw data on relay');
     if(data.reply)posts.push(data.reply);
     if(posts.length===3&&data.reply){
      waiting=true;
      await new Promise(resolve=>{release=resolve});
     }
     const n=data.reply?posts.length:0;
     const line=['What do you want?','Try this. Strawberry ice cream!','One scoop or two?','Where is the dragon?'][n];
     const turn={line,example:n===1?'Strawberry ice cream!':'Two scoops!',art:'',coaching:n===1,end:false};
     const body=JSON.stringify({turn,ticket:'mock-'+n})+'\n'+JSON.stringify({wav})+'\n';
     return route.fulfill({headers,contentType:'application/x-ndjson',body}).catch(e=>{if(n!==3)errors.push(e.message)});
    }
   }
   errors.push('blocked '+method+' '+url.pathname);
   return route.abort();
  });
  const ready=()=>p.waitForSelector('#auto-voice[data-mode=cloud]:enabled');
  const listen=()=>p.waitForSelector('#panel[data-auto=listening]');
  const tap=()=>p.tap('#auto-voice');
  const say=()=>p.evaluate(()=>window.qa.say());
  const stopped=()=>p.waitForFunction(()=>window.qa.released());
  await p.goto(base+'talk/?who=se');await ready();
  assert.equal(await p.evaluate(()=>window.qa.started),0);
  await tap();await listen();
  await p.evaluate(()=>window.qa.feed(22)); // 2.2 seconds without speech
  assert.equal(await p.evaluate(()=>window.qa.commits),0);
  const before=await p.evaluate(()=>window.qa.plays);
  for(const n of [1,2]){
   await say();
   await p.waitForFunction(n=>window.qa.plays>=n,n+before);
   await listen();
   assert.equal(posts.length,n);
   assert.equal(await p.getAttribute('#panel','data-coaching'),String(n===1));
   assert.equal(await p.evaluate(()=>window.qa.commits),n);
  }
  assert.equal(posts[0].language,'ko');
  assert.equal(posts[1].language,'en');
  assert.equal(authorizations,1);
  assert.equal(await p.evaluate(()=>window.qa.started),1);
  assert.ok(await p.evaluate(()=>window.qa.probes>=2));
  assert.equal(await p.evaluate(()=>window.qa.overlap),0);
  await say();
  for(let i=0;!waiting&&i<80;i++)await p.waitForTimeout(50);
  assert(waiting,'Expected third request in progress');
  await tap();await stopped();
  release();release=null;
  await p.waitForTimeout(1000);
  assert.equal(await p.evaluate(()=>window.qa.released()),true);
  assert.equal(await p.evaluate(()=>window.qa.started),1);
  await ready();await tap();await listen();
  await p.evaluate(()=>{window.qa.hold=true;window.qa.say()});
  await p.waitForFunction(()=>typeof window.qa.late==='function');
  await p.evaluate(()=>window.qa.hide(true));await stopped();
  await p.evaluate(()=>{window.qa.late();window.qa.hide(false)});
  await p.waitForTimeout(850);
  assert.equal(await p.evaluate(()=>window.qa.released()),true);
  assert.equal(await p.evaluate(()=>window.qa.started),2);
  assert.equal(posts.length,3);
  assert.deepEqual(await p.evaluate(()=>window.qa.unexpected),[]);
  assert.doesNotMatch(await p.evaluate(()=>JSON.stringify([localStorage,sessionStorage])),/딸기|Late reply|strawberry ice cream/i);
  await p.reload();await ready();
  assert.equal(await p.evaluate(()=>window.qa.started),0);
  assert.equal(authorizations,2);
  assert.deepEqual(errors,[]);
  console.log('PASS',kit?'WebKit':'Chromium','two spoken replies after one tap, echo suppression, stop, hidden tab, reload, closed tracks, no external traffic');
 }catch(e){
  console.error('Test state',await p.evaluate(()=>({
   mode:document.querySelector('#auto-voice')?.dataset.mode,auto:document.querySelector('#panel')?.dataset.auto,
   feedback:document.querySelector('#feedback')?.textContent,started:window.qa?.started,plays:window.qa?.plays,
   commits:window.qa?.commits,overlap:window.qa?.overlap
  })).catch(()=>null),{errors,authorizations,posts:posts.length});
  throw e;
 }finally{release?.();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
