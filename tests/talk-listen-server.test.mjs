// Synthetic credentials and mocked transport only. No device, family or live API.
import test from 'node:test';
import assert from 'node:assert/strict';
import {listenHandler} from '../supabase/functions/talk-listen/handler.mjs';

const origin='https://01chungee10.github.io';
const config={url:'https://family.invalid',serviceKey:'server-only-test',key:'model-only-test',verifiedProject:'proj_fixture_only'};
const code='synthetic-pairing-code_12345',value='ek_synthetic_limited_token';
const now=()=>Math.floor(Date.now()/1000);
const session={type:'transcription',audio:{input:{format:{type:'audio/pcm',rate:24000},turn_detection:null,
 transcription:{model:'gpt-live-transcribe',languages:['en','ko']}}}};
const valid=()=>({session:structuredClone(session),value,expires_at:now()+15});

function fixture({verify=()=>Response.json(true),mint=()=>Response.json(valid()),...overrides}={}){
 const calls=[];
 const handler=listenHandler({...config,...overrides,request:async (url,init)=>{
  calls.push({url,...init,body:JSON.parse(init.body)});
  return url.startsWith(config.url)?verify():mint();
 }});
 const call=(data={code},method='POST',headers={},signal)=>handler(new Request('https://edge.invalid/listen',{
  method,headers:{origin,'Content-Type':'application/json',...headers},signal,
  body:method==='POST'?(typeof data==='string'||data instanceof Uint8Array?data:JSON.stringify(data)):undefined
 }));
 return {call,calls};
}
test('readiness is server-controlled, private and free of credentials',async()=>{
 const {call,calls}=fixture();
 const check=await call(null,'GET');
 assert.deepEqual(await check.json(),{ready:true});
 assert.match(check.headers.get('Cache-Control'),/no-store/);
 assert.equal((await call(null,'OPTIONS')).status,204);
 assert.equal((await call(null,'DELETE')).status,405);
 for(const bad of ['',origin+'.bad','http://localhost.bad','null']){
  const result=await call({code},'POST',{origin:bad});
  assert.equal(result.status,403);assert.equal(result.headers.has('access-control-allow-origin'),false);
 }
 assert.equal(calls.length,0);
 for(const setting of [{key:''},{url:''},{serviceKey:''},...[undefined,null,'','none','unknown','true','proj_test'].map(verifiedProject=>({verifiedProject}))]){
  const disabled=fixture(setting);
  assert.deepEqual(await (await disabled.call(null,'GET')).json(),{ready:false});
  assert.equal((await disabled.call({code,verifiedProject:config.verifiedProject})).status,412);
  assert.equal(disabled.calls.length,0);
 }
});

test('only a bounded pairing code is accepted; audio, text and session overrides are rejected',async()=>{
 const {call,calls}=fixture();
 for(const body of ['{',null,[],{},{code:1},{code:[code]},{code:'too-short'},{code:code+'/'},{code:'a'.repeat(129)},
   {code,audio:'blob'},{code,text:'hi'},{code,who:'child'},{code,session},{code,project:config.verifiedProject},
   ' '.repeat(193)+JSON.stringify({code}),new Uint8Array([0xff,0xff])]){
  assert.equal((await call(body)).status,400);
 }
 for(const headers of [{'content-type':'audio/webm'},{'content-type':'multipart/form-data'},{'content-length':'193'}])
  assert.equal((await call({code},'POST',headers)).status,400);
 assert.equal(calls.length,0);
});

test('reserve quota before requesting a short-lived, project-bound transcription session',async()=>{
 const token=valid();
 const {call,calls}=fixture({mint:()=>Response.json({...token,debug:config.key},{headers:{'openai-project':config.verifiedProject}})});
 const result=await call();
 assert.equal(result.status,200);assert.equal(result.headers.get('Access-Control-Allow-Origin'),origin);
 assert.match(result.headers.get('Cache-Control'),/no-store/);
 assert.deepEqual(await result.json(),{value,expires_at:token.expires_at});
 assert.equal(calls.length,2);
 const [claim,mint]=calls;
 assert.equal(claim.url,config.url+'/rest/v1/rpc/magic_claim_talk_turn');
 assert.deepEqual(claim.body,{p_code:code});
 assert.equal(claim.headers.Authorization,'Bearer '+config.serviceKey);
 assert.equal(mint.url,'https://api.openai.com/v1/realtime/client_secrets');
 assert.equal(mint.headers.Authorization,'Bearer '+config.key);
 assert.equal(mint.headers['OpenAI-Project'],config.verifiedProject);
 assert.deepEqual(mint.body,{expires_after:{anchor:'created_at',seconds:15},session});
 for(const request of calls){assert.equal(request.method,'POST');assert.equal(request.redirect,'error')}
 assert.ok(!JSON.stringify(mint).includes(code)&&!JSON.stringify(mint).includes(config.serviceKey));
 assert.ok(!JSON.stringify(claim).includes(config.key));
});

test('rejected, aborted and failed pairing never reach the credential endpoint',async()=>{
 for(const result of [false,0,1,'true',null,{valid:true}]){
  const {call,calls}=fixture({verify:()=>Response.json(result)});
  assert.equal((await call()).status,403);assert.equal(calls.length,1);
 }
 const controller=new AbortController();
 const {call,calls}=fixture({verify:()=>{controller.abort();return Response.json(true)}});
 assert.equal((await call({code},'POST',{},controller.signal)).status,408);
 assert.equal(calls.length,1);
});

test('reject stale, excessive or malformed tokens and unexpected projects, models and VAD',async()=>{
 const variants=[{value:config.key},{value:'ek_short'},{value:'ek_'+'a'.repeat(1025)},{value:123},
  {expires_at:now()-10},{expires_at:now()+90},{expires_at:'never'},{session:{type:'realtime'}},
  {session:{...session,audio:{input:{transcription:{model:'other'}}}}},
  {session:{...session,audio:{input:{...session.audio.input,turn_detection:{type:'server_vad'}}}}}];
 const error=()=>{throw Error(config.key+' '+config.serviceKey+' '+code)};
 const leak=()=>new Response(config.key,{status:500,headers:{'x-debug':value}});
 for(const fixtureOptions of [{verify:leak},{verify:error},{mint:error},{mint:leak},
  {mint:()=>Response.json(valid(),{headers:{'openai-project':'proj_other_project'}})},
  ...variants.map(fields=>({mint:()=>Response.json({...valid(),...fields})}))]){
  const {call}=fixture(fixtureOptions);
  const result=await call();
  assert.equal(result.status,503);assert.equal(await result.text(),'');assert.equal(result.headers.has('x-debug'),false);
 }
});
