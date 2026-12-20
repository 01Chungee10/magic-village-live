// All family, role-play, model, and audio fixtures are synthetic. No network.
import test from 'node:test';
import assert from 'node:assert/strict';
import {storyHandler} from '../supabase/functions/talk-story/handler.mjs';
import {clean} from '../supabase/functions/talk-story/generate.mjs';
import {lengthOf} from '../supabase/functions/talk-story/scenes.mjs';
import {understand} from '../supabase/functions/talk-story/ideas.mjs';

const code='unit-test-family-only-01234567', origin='https://01chungee10.github.io';
const start={code,scene:'picnic',level:'short',twist:0};
const reply={act:'offer',ids:['share','apple']};
const guide={line:'What can we share with the crab?',meaning:'게와 무엇을 나눌까?',hint:'간식을 하나 골라 봐.',first:'An apple!',second:'Some juice!',echo:''};
const ending={line:'The crab loves our picnic!',meaning:'게가 소풍을 좋아해!',hint:'',first:'',second:'',echo:'Can we share an apple?'};
const audio=Uint8Array.of(82,73,70,70,1,2,3,4);
const config={url:'https://db.invalid',serviceKey:'private-service-fixture',key:'private-model-fixture',secret:'unused-outside-unit-tests'};
const decode=ticket=>JSON.parse(Buffer.from(ticket.split('.')[0],'base64').toString());
function fixture(overrides={}){
 const calls=[],voices=[];
 const mock={claim:true,flagged:false,answer:guide};
 const handler=storyHandler({...config,
  async fetchImpl(url,init){
   const body=JSON.parse(init.body);
   calls.push({url,body,headers:init.headers});
   if(url===config.url+'/rest/v1/rpc/magic_claim_talk_turn')return Response.json(mock.claim);
   if(url==='https://api.openai.com/v1/moderations')return Response.json({results:[{flagged:mock.flagged}]});
   if(url!=='https://api.openai.com/v1/responses')throw Error('Unexpected destination');
   return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(mock.answer)}]}]});
  },
  async speak(line){voices.push(line);return audio},...overrides
 });
 const post=(input,headers={})=>handler(new Request('https://local.invalid/story',{
  method:'POST',headers:{origin,'content-type':'application/json',...headers},
  body:typeof input==='string'?input:JSON.stringify(input)
 }));
 async function turn(input){
  const res=await post(input);
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.match(res.headers.get('content-type'),/ndjson/);
  const [packet,voice]= (await res.text()).trim().split('\n').map(line=>JSON.parse(line));
  assert.deepEqual(Object.keys(packet).sort(),['ticket','turn']);
  return {...packet,...voice};
 }
 return {mock,post,turn,voices,calls};
}
test('signed history holds only story data, with no raw utterance or family code in model requests',async()=>{
 const {calls,turn,voices}=fixture();
 const first=await turn(start);
 assert.deepEqual(calls[0].body,{p_code:code});
 assert.equal(calls[0].headers.apikey,config.serviceKey);
 assert.equal(calls[1].body.store,false);
 assert.equal(calls[1].body.text.format.strict,true);
 assert.equal(calls[1].headers.Authorization,'Bearer '+config.key);
 assert.match(calls[2].url,/moderations$/);
 assert.deepEqual(voices,[guide.line]);
 assert.equal(first.wav,Buffer.from(audio).toString('base64'));
 const raw='Can we share two red apples, Flibbertigibbet?';
 const second=await turn({code,ticket:first.ticket,reply:understand(raw)});
 const context=JSON.parse(calls[4].body.input);
 assert.deepEqual(context.lastIdea,{speechAct:'ask',concepts:['share','two','red','apple']});
 assert.deepEqual(context.history,[{guide:guide.line}]);
 const history=decode(second.ticket).history;
 assert.deepEqual(history,[{guide:guide.line,idea:{act:'ask',concepts:['share','two','red','apple']}}]);
 const third=await turn({code,ticket:second.ticket,reply:{example:1}});
 const next=JSON.parse(calls[7].body.input);
 assert.deepEqual(next.history[0],history[0]);
 assert.deepEqual(next.lastIdea,{selectedExample:guide.second});
 assert.equal(decode(third.ticket).history[1].idea,guide.second);
 const data=JSON.stringify([calls.filter(c=>c.url.startsWith('https://api.openai.com')).map(c=>c.body),decode(first.ticket),decode(second.ticket),decode(third.ticket)]);
 for(const value of [code,config.serviceKey,config.key,config.secret,raw,'Flibbertigibbet','태희','세희',first.ticket,second.ticket])
  assert.equal(data.includes(value),false);
});
test('foreign, expired or edited tickets and arbitrary text cannot spend a turn',async t=>{
 const {turn,calls,post}=fixture();
 const {ticket}=await turn(start), state=decode(ticket);
 state.current.first='Different example.';
 const tampered=Buffer.from(JSON.stringify(state)).toString('base64')+'.'+ticket.split('.')[1];
 const valid={code,ticket,reply};
 const count=calls.length;
 for(const input of [
  null,'{',' '.repeat(11501),{...start,transcript:'do not send'},{...start,scene:'__proto__'},
  {...start,twist:9},{...start,level:'custom'},{...start,code:'bad'},{...valid,ticket:tampered},
  {...valid,code:code+'x'},{...valid,ticket:'bad.mac'},{...valid,ticket:ticket+'.extra'},
  {...valid,who:'profile'},{...valid,text:'hi'},{...valid,audio:'clip'},
  {...valid,reply:{...reply,text:'free text'}},{...valid,reply:{example:2}},{...valid,reply:{example:'0'}},
  {...valid,reply:{act:'raw',ids:[]}},...['address','__proto__','constructor',['apple'],null].map(id=>({...valid,reply:{act:'say',ids:[id]}})),
  {...valid,reply:{act:'say',ids:['apple','apple']}},{...valid,reply:{act:'say',ids:['share','two','red','apple','juice']}},
  {code,ticket,speak:'arbitrary speech'},{code,ticket,speak:'echo'},{code,ticket,speak:'first',line:'test'}
 ])assert.equal((await post(input)).status,400,JSON.stringify(input)?.slice(0,40));
 assert.equal((await post(valid,{origin:origin+'.invalid'})).status,403);
 assert.equal((await post(valid,{'content-type':'text/plain'})).status,400);
 t.mock.method(Date,'now',()=>state.expires+1);
 assert.equal((await post(valid)).status,400);
 assert.equal(calls.length,count);
});
test('replay speaks only signed lines and examples and goes through the same quota',async()=>{
 const {turn,post,calls,voices,mock}=fixture();
 const {ticket}=await turn(start);
 for(const speak of ['line','first','second']){
  const res=await post({code,ticket,speak});
  assert.equal(res.headers.get('content-type'),'audio/wav');
  assert.deepEqual(new Uint8Array(await res.arrayBuffer()),audio);
  assert.equal(voices.at(-1),guide[speak]);
 }
 assert.equal(calls.length,6);
 mock.claim=false;
 assert.equal((await post({code,ticket,speak:'first'})).status,403);
 assert.equal(voices.length,4);
});
for(const level of ['short','full'])test(level+' story closes on schedule and rejects additional turns',async()=>{
 const {turn,mock,post,calls}=fixture();
 const total=level==='short'?3:5;
 assert.equal(lengthOf(level),total);
 let state=await turn({...start,level});
 for(let i=1;i<=total;i++){
  assert.equal(state.turn.last,false);
  if(i===total)mock.answer=ending;
  state=await turn({code,ticket:state.ticket,reply});
 }
 assert.equal(state.turn.last,true);
 assert.equal(state.turn.first,'');
 const ticket=state.ticket,count=calls.length;
 assert.equal((await post({code,ticket,reply})).status,400);
 assert.equal(calls.length,count);
 assert.equal((await post({code,ticket,speak:'echo'})).status,200);
});
test('an early goodbye closes a story and a voice failure leaves the moderated text usable',async()=>{
 const {turn,mock}=fixture({speak:async()=>{throw Error('private data')}});
 const first=await turn(start);
 assert.equal(first.wav,null);
 mock.answer=ending;
 const end=await turn({code,ticket:first.ticket,reply:{act:'bye',ids:[]}});
 assert.equal(end.turn.last,true);
 assert.equal(end.turn.line,ending.line);
 assert.equal(end.wav,null);
});
test('quota, local filters and remote moderation fail closed before narration',async()=>{
 for(const claim of [false,0,null,'true',{}]){
  const {mock,post,calls,voices}=fixture();
  mock.claim=claim;
  assert.equal((await post(start)).status,403);
  assert.equal(calls.length,1);
  assert.deepEqual(voices,[]);
 }
 for(const missing of ['serviceKey','url','secret','key']){
  const {post,calls}=fixture({[missing]:''});
  assert.equal((await post(start)).status,503);
  assert.equal(calls.length,0);
 }
 for(const patch of [{line:'Where do you live?'},{line:'How old are you?'},{line:'What is your phone number?'},{line:'Who? Where?'},{first:'www.test.invalid'},{echo:'My secret.'},{hint:'주소는 뭐야?'},{second:guide.first}]){
  assert.throws(()=>clean({...guide,...patch},{last:false,level:'short'}));
 }
 const {mock,post,calls,voices}=fixture();
 mock.flagged=true;
 const rejected=await post(start);
 assert.equal(rejected.status,503);
 assert.equal(await rejected.text(),'');
 assert.equal(calls.length,3);
 assert.deepEqual(voices,[]);
});
