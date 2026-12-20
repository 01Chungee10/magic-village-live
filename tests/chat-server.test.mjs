// Synthetic sessions. All model, voice, drawing and quota calls stay in process.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chatHandler} from '../supabase/functions/talk-chat/handler.mjs';
import {meaning} from '../supabase/functions/talk-chat/meaning.mjs';
import {clean,prompt} from '../supabase/functions/talk-chat/generate.mjs';

const code='test-only-chat-family-123456789',origin='https://01chungee10.github.io';
const config={url:'https://db.invalid',serviceKey:'test-service',key:'test-model',secret:'test-signing-secret'};
const start={code,level:'full'};
const opening={line:'Our red kite landed in a tree! What now?',example:'Ask a bird!',art:'a red kite in a tree',thread:'A kite landed in a tree.'};
const reply=meaning('Can I see a dinosaur?');
const wav=Uint8Array.of(82,73,70,70,1),webp=Uint8Array.of(82,73,70,70,2);
const decode=ticket=>JSON.parse(Buffer.from(ticket.split('.')[0],'base64').toString());
function fixture(overrides={}){
 const calls=[],spoken=[],drawings=[],drawIds=new Set();
 const mock={claim:true,art:true,answer:opening,flagged:false};
 const handler=chatHandler({...config,
  async fetchImpl(url,init){
   const body=JSON.parse(init.body);
   calls.push({url,body,headers:init.headers});
   if(url===config.url+'/rest/v1/rpc/magic_claim_talk_turn')return Response.json(mock.claim);
   if(url===config.url+'/rest/v1/rpc/magic_claim_talk_art'){
    if(drawIds.has(body.p_draw))return Response.json(false);
    drawIds.add(body.p_draw);
    return Response.json(mock.art);
   }
   if(url==='https://api.openai.com/v1/moderations')return Response.json({results:[{flagged:mock.flagged}]});
   if(url!=='https://api.openai.com/v1/responses')throw Error('Unexpected destination');
   return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(mock.answer)}]}]});
  },
  async speak(line){spoken.push(line);return wav},
  async paint(description){drawings.push(description);return webp},...overrides
 });
 const post=(input,headers={})=>handler(new Request('https://local.invalid/chat',{
  method:'POST',headers:{origin,'content-type':'application/json',...headers},
  body:typeof input==='string'?input:JSON.stringify(input)
 }));
 async function turn(input){
  const res=await post(input);
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.match(res.headers.get('content-type'),/ndjson/);
  const [packet,audio]=(await res.text()).trim().split('\n').map(s=>JSON.parse(s));
  assert.deepEqual(Object.keys(packet).sort(),['ticket','turn']);
  return {...packet,...audio};
 }
 const lastContext=()=>JSON.parse(calls.findLast(c=>c.url.endsWith('/responses')).body.input);
 return {mock,post,turn,calls,spoken,drawings,lastContext};
}

test('open conversation uses approved meanings and generated text only',async()=>{
 const {turn,calls,lastContext,spoken}=fixture();
 const first=await turn(start);
 assert.deepEqual(calls[0].body,{p_code:code});
 assert.equal(calls[0].headers.apikey,config.serviceKey);
 assert.equal(calls[1].body.store,false);
 assert.equal(calls[1].body.text.format.strict,true);
 assert.equal(calls[1].headers.Authorization,'Bearer '+config.key);
 assert.match(calls[2].url,/moderations$/);
 for(const value of Object.values(opening))assert.ok(calls[2].body.input.includes(value));
 assert.deepEqual(spoken,[opening.line]);
 assert.equal(first.wav,Buffer.from(wav).toString('base64'));
 assert.equal(lastContext().latestIdea,null);
 assert.deepEqual(lastContext().conversation,[]);
 const raw='Can I have two red apples, Flibbertigibbet?';
 const second=await turn({code,ticket:first.ticket,reply:meaning(raw)});
 const ctx=lastContext();
 assert.deepEqual(ctx.latestIdea,{act:'ask',concepts:['want','two','red','apple']});
 assert.deepEqual(ctx.conversation,[{otter:opening.line}]);
 assert.equal(ctx.previousPicture,opening.art);
 assert.equal(ctx.fiction,opening.thread);
 const json=JSON.stringify([calls.filter(c=>c.url.startsWith('https://api.openai.com')).map(c=>c.body),decode(first.ticket),decode(second.ticket)]);
 for(const hidden of [code,config.serviceKey,config.key,config.secret,raw,'Flibbertigibbet',first.ticket])
  assert.equal(json.includes(hidden),false);
});

test('Korean and mixed replies get smaller English models and pause the fiction until an English attempt',async()=>{
 const {mock,turn,lastContext,spoken,post}=fixture();
 let page=await turn(start);
 for(const [attempt,text,example] of [[1,'딸기 아이스크림 먹고 싶어','Strawberry ice cream, please!'],[2,'strawberry 아이스크림 먹고 싶어','Ice cream!']]){
  mock.answer={line:'Try this!',example,art:'a cone on the beach',thread:'This must not replace the fiction.'};
  page=await turn({code,ticket:page.ticket,reply:meaning(text)});
  assert.deepEqual(lastContext().latestIdea,{act:'say',concepts:['strawberry','ice cream','eat','want']});
  assert.equal(page.turn.coaching,true);
  assert.equal(page.turn.art,'');
  assert.ok(spoken.at(-1).includes(example));
  assert.doesNotMatch(spoken.at(-1),/[가-힣]/);
  const state=decode(page.ticket);
  assert.equal(state.progress,0);
  assert.equal(state.tries,attempt);
  assert.equal(state.thread,opening.thread);
  assert.equal(state.canvas,opening.art);
  assert.equal(state.history.at(-1).needsEnglish,true);
  assert.equal((await post({code,ticket:page.ticket,paint:true})).status,400);
 }
 mock.answer={...opening,line:'I have two cones. Which flavor?',thread:'Two cones await.'};
 const next=await turn({code,ticket:page.ticket,reply:{example:true}});
 assert.deepEqual(lastContext().latestIdea,{englishExample:'Ice cream!'});
 assert.equal(next.turn.coaching,false);
 assert.equal(decode(next.ticket).progress,1);
 assert.equal(decode(next.ticket).tries,0);
 assert.equal(decode(next.ticket).thread,mock.answer.thread);
 const word=await turn({code,ticket:page.ticket,reply:meaning('Ice cream!')});
 assert.equal(word.turn.coaching,false);
 assert.deepEqual(lastContext().latestIdea,{act:'say',concepts:['ice cream']});
});

for(const level of ['short','full'])test(level+' conversation keeps a six-turn window and ends on goodbye',async()=>{
 const {mock,turn,post,lastContext,calls}=fixture();
 let page=await turn({...start,level});
 for(let n=1;n<=12;n++){
  mock.answer={...opening,line:n%2?'Do you see the dinosaur?':'I see it too. Want to play?'};
  page=await turn({code,ticket:page.ticket,reply});
  const state=decode(page.ticket);
  assert.equal(page.turn.end,false);
  assert.equal(state.progress,n);
  assert.equal(state.history.length,Math.min(6,n));
  assert.equal(lastContext().conversation.length,Math.min(6,n));
  assert.equal(state.history.at(-1).otter,lastContext().conversation.at(-1).otter);
  assert.equal(state.history.at(-1).idea.act,'ask');
 }
 mock.answer={...opening,line:'See you next time!'};
 const end=await turn({code,ticket:page.ticket,reply:meaning(level==='short'?'그만':'Bye!')});
 assert.equal(end.turn.end,true);
 assert.equal(end.turn.coaching,false);
 assert.equal(end.turn.example,'');
 assert.equal(end.turn.art,'');
 const count=calls.length;
 for(const extra of [{reply},{speak:'example'},{paint:true}])assert.equal((await post({code,ticket:end.ticket,...extra})).status,400);
 assert.equal(calls.length,count);
 assert.equal((await post({code,ticket:end.ticket,speak:'line'})).status,200);
});

test('reject edited, cross-family, expired and unconstrained input before budget or model calls',async t=>{
 const {turn,post,calls}=fixture();
 const {ticket}=await turn(start),state=decode(ticket);
 state.current.art='a whale in a pond';
 const tampered=Buffer.from(JSON.stringify(state)).toString('base64')+'.'+ticket.split('.')[1];
 const valid={code,ticket,reply},count=calls.length;
 for(const bad of [
  null,'{',' '.repeat(11501),{...start,scene:'fixed'},{...start,level:'custom'},{...start,code:'bad'},
  {...valid,ticket:tampered},{...valid,code:code+'x'},{...valid,ticket:'bad.mac'},{...valid,ticket:ticket+'.extra'},
  {...valid,transcript:'hi'},{...valid,audio:'clip'},{...valid,reply:{...reply,text:'free text'}},
  {...valid,reply:{example:'yes'}},{...valid,reply:{example:true,exampleText:'other'}},
  ...[{act:'free'},{language:'custom'},{ids:['apple','apple']},{ids:['apple','red','kite','bird','sky','star','egg']},
   ...['__proto__','address','constructor',['apple'],null].map(id=>({ids:[id]}))].map(p=>({...valid,reply:{...reply,...p}})),
  {code,ticket,speak:'arbitrary speech'},{code,ticket,speak:'line',line:'override'},
  {code,ticket,paint:'a dragon'},{code,ticket,paint:true,art:'a dragon'},{code,ticket:tampered,paint:true},
  {code:code+'x',ticket,paint:true},{code:code+'x',ticket,speak:'line'}
 ])assert.equal((await post(bad)).status,400,JSON.stringify(bad)?.slice(0,45));
 assert.equal((await post(valid,{origin:origin+'.invalid'})).status,403);
 assert.equal((await post(valid,{'content-type':'text/plain'})).status,400);
 t.mock.method(Date,'now',()=>state.expires+1);
 for(const job of [valid,{code,ticket,paint:true},{code,ticket,speak:'line'}])assert.equal((await post(job)).status,400);
 assert.equal(calls.length,count);
});

test('only a signed, moderated scene may trigger a separate budgeted WebP request',async()=>{
 const {mock,turn,post,drawings,calls}=fixture();
 const {ticket}=await turn(start);
 assert.deepEqual(drawings,[]);
 const state=decode(ticket);
 assert.match(state.draw,/^[a-f0-9-]{36}$/);
 const image=await post({code,ticket,paint:true});
 assert.equal(image.headers.get('content-type'),'image/webp');
 assert.equal(image.headers.get('cache-control'),'no-store');
 assert.deepEqual(new Uint8Array(await image.arrayBuffer()),webp);
 assert.match(calls.at(-1).url,/magic_claim_talk_art$/);
 assert.deepEqual(calls.at(-1).body,{p_code:code,p_draw:state.draw});
 assert.equal((await post({code,ticket,paint:true})).status,403);
 const same=await turn({code,ticket,reply});
 assert.equal(same.turn.art,'');
 assert.equal(decode(same.ticket).draw,null);
 mock.answer={...opening,art:'a friendly green dinosaur in a fern forest'};
 const changed=await turn({code,ticket:same.ticket,reply});
 assert.notEqual(decode(changed.ticket).draw,state.draw);
 mock.art=false;
 assert.equal((await post({code,ticket:changed.ticket,paint:true})).status,403);
 assert.deepEqual(drawings,[opening.art]);
 mock.answer={...opening,art:'a photo of a child'};
 const invalid=await turn({code,ticket:changed.ticket,reply});
 assert.equal(invalid.turn.line,opening.line);
 assert.equal(invalid.turn.art,'');
 assert.equal((await post({code,ticket:invalid.ticket,paint:true})).status,400);
});

test('only signed speech can be replayed and each replay checks the family budget',async()=>{
 const {mock,turn,post,spoken,calls}=fixture();
 const {ticket}=await turn(start);
 for(const speak of ['line','example']){
  const sound=await post({code,ticket,speak});
  assert.equal(sound.headers.get('content-type'),'audio/wav');
  assert.deepEqual(new Uint8Array(await sound.arrayBuffer()),wav);
  assert.equal(spoken.at(-1),opening[speak]);
  assert.match(calls.at(-1).url,/magic_claim_talk_turn$/);
 }
 mock.claim=false;
 assert.equal((await post({code,ticket,speak:'example'})).status,403);
 assert.equal(spoken.length,3);
});

test('English and privacy checks, moderation and budget fail closed',async()=>{
 const spec=prompt({level:'short',history:[],lastPaint:0,progress:0,seed:0},null);
 for(const patch of [{line:'그래!'}, {example:'Try 딸기'}, {thread:'New 상황.'},{line:'How old are you?'},
  {example:'My phone number.'},{thread:'A secret.'},{line:'Who? Where?'},{line:'Look at https://example.invalid'}])
  assert.throws(()=>clean({...opening,...patch},spec));
 for(const claim of [false,null,1,'true',{}]){
  const {mock,post,calls}=fixture();
  mock.claim=claim;
  assert.equal((await post(start)).status,403);
  assert.equal(calls.length,1);
 }
 for(const missing of ['serviceKey','key','url','secret']){
  const {post,calls}=fixture({[missing]:''});
  assert.equal((await post(start)).status,503);
  assert.equal(calls.length,0);
 }
 for(const patch of [{flagged:true},{flagged:null},{answer:{...opening,line:'안녕!'}}]){
  const {mock,post,spoken,drawings}=fixture();
  Object.assign(mock,patch);
  const rejected=await post(start);
  assert.equal(rejected.status,503);
  assert.equal(await rejected.text(),'');
  assert.deepEqual(spoken,[]);
  assert.deepEqual(drawings,[]);
 }
});

test('media failures do not expose upstream errors or interrupt the conversation',async()=>{
 const fail=async()=>{throw Error('private model error')};
 const {turn,post}=fixture({speak:fail,paint:fail});
 const first=await turn(start);
 assert.equal(first.wav,null);
 assert.equal(first.turn.line,opening.line);
 for(const action of [{paint:true},{speak:'example'}]){
  const res=await post({code,ticket:first.ticket,...action});
  assert.equal(res.status,503);
  assert.equal(await res.text(),'');
 }
 assert.equal((await turn({code,ticket:first.ticket,reply})).turn.end,false);
});

test('novel nouns are chosen by index from the signed text, never from the request',async()=>{
 const {mock,turn,post,lastContext}=fixture();
 mock.answer={...opening,line:'A marmot waddled by. What should we play?',art:'a marmot in a red hat'};
 const first=await turn(start);
 const data={code,ticket:first.ticket,reply:{act:'unknown',ids:[],language:'en',picks:[0]}};
 await turn(data);
 assert.deepEqual(lastContext().latestIdea,{act:'say',concepts:['marmot']});
 for(const picks of [['marmot'],[-1],[12345],[0,0],[]]){
  assert.equal((await post({...data,reply:{...data.reply,picks}})).status,400);
 }
});
