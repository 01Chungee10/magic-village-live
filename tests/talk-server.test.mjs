import assert from 'node:assert/strict';
import test from 'node:test';
import {chooseTurn,createHandler} from '../supabase/functions/talk-turn/handler.mjs';

const origin='https://01chungee10.github.io';
const body={code:'test-pairing-code-0123456789',scene:'bakery',level:'short',path:[0]};
const lesson={history:['What would you like?','A roll, please.'],options:[
  {id:'size',line:'A big roll or a small roll?',target:'size'},
  {id:'drink',line:'Would you like some milk?',target:'offer'}
]};
const config={url:'https://village.test',serviceKey:'fake-service',key:'fake-api',
  plan:(scene,level,path)=>scene==='bakery'&&level==='short'&&path[0]===0?lesson:null};
const result=(id='size')=>({status:'completed',output:[{type:'reasoning'},
  {type:'message',content:[{type:'output_text',text:JSON.stringify({id})}]}]});
function setup({claim=true,answer=result(),...overrides}={}){
  const calls=[];
  const handler=createHandler({...config,fetchImpl:async(url,init)=>{
    calls.push({url,...init,body:JSON.parse(init.body)});
    return Response.json(url.startsWith(config.url)?claim:answer);
  },...overrides});
  function run(data=body,options={}){
    const {method='POST',...headers}=options;
    return handler(new Request('https://village.test/functions/v1/talk-turn',{
      method,headers:{origin,'content-type':'application/json',...headers},
      body:method==='POST'?(typeof data==='string'?data:JSON.stringify(data)):undefined
    }));
  }
  return {calls,run};
}

test('claim before paid request, strict lesson-only payload and ID-only output',async()=>{
  const {calls,run}=setup();
  const response=await run();
  assert.equal(response.status,200);
  assert.equal(response.headers.get('access-control-allow-origin'),origin);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.deepEqual(await response.json(),{id:'size'});
  assert.equal(calls.length,2);
  const [rpc,model]=calls;
  assert.equal(rpc.url,config.url+'/rest/v1/rpc/magic_claim_talk_turn');
  assert.deepEqual(rpc.body,{p_code:body.code});
  assert.equal(rpc.headers.Authorization,'Bearer '+config.serviceKey);
  assert.equal(model.url,'https://api.openai.com/v1/responses');
  assert.equal(model.headers.Authorization,'Bearer '+config.key);
  assert.equal(model.body.store,false);
  assert.equal(model.body.model,'gpt-5.4-mini');
  assert.equal(model.body.reasoning.effort,'none');
  assert.deepEqual(JSON.parse(model.body.input),lesson);
  assert.deepEqual(model.body.text.format.schema.properties.id.enum,['size','drink']);
  assert.equal(model.body.text.format.strict,true);
  assert.equal(JSON.stringify(model).includes(body.code),false);
  assert.equal(JSON.stringify(model).includes(config.serviceKey),false);
  assert.equal(JSON.stringify(rpc).includes(config.key),false);
  assert.ok(calls.every(c=>c.redirect==='error'&&c.signal instanceof AbortSignal));
});

test('preflight allowed only on trusted origins',async()=>{
  const {calls,run}=setup();
  for(const o of [origin,'http://localhost','http://127.0.0.1:8500']){
    const r=await run(body,{method:'OPTIONS',origin:o});
    assert.equal(r.status,204);
    assert.equal(r.headers.get('access-control-allow-origin'),o);
  }
  for(const o of ['',origin+'.test','http://localhost.example','null','http://01chungee10.github.io']){
    const r=await run(body,{origin:o});
    assert.equal(r.status,403);
    assert.equal(r.headers.has('access-control-allow-origin'),false);
  }
  assert.equal((await run(body,{method:'GET'})).status,405);
  assert.equal(calls.length,0);
});

test('reject text, audio, extra fields, bad paths and oversized streams before RPC',async()=>{
  const {calls,run}=setup();
  for(const patch of [{text:'hi'},{audio:'clip'},{who:'learner'},{code:'short'},
    {code:[body.code]},{code:'x'.repeat(129)},{scene:'unknown'},{scene:'bad/scene'},
    {level:'advanced'},{path:[1]},{path:[4]},{path:[-1]},{path:[]},{path:['0']},
    {path:[0.5]},{path:[0,0,0,0,0,0]}]){
    assert.equal((await run({...body,...patch})).status,400);
  }
  for(const text of ['{','null',' '.repeat(513)+JSON.stringify(body)])
    assert.equal((await run(text)).status,400);
  assert.equal((await run(body,{'content-length':'513'})).status,400);
  assert.equal((await run(body,{'content-type':'text/plain'})).status,400);
  assert.equal(calls.length,0);
});

test('missing credentials, pairing failures and quota exhaustion never reach model',async()=>{
  for(const claim of [false,null,1,'true',{ok:true}]){
    const {calls,run}=setup({claim});
    assert.equal((await run()).status,403);
    assert.equal(calls.length,1);
  }
  for(const name of ['url','serviceKey','key']){
    const {calls,run}=setup({[name]:''});
    assert.equal((await run()).status,503);
    assert.equal(calls.length,0);
  }
});

test('refusals, invalid IDs, timeouts and upstream failures cannot leak text or credentials',async()=>{
  for(const answer of [result('unpublished'),{...result(),status:'incomplete'},
    {status:'completed',output:[{type:'message',content:[{type:'refusal'}]}]},{}]){
    const r=await setup({answer}).run();
    assert.equal(r.status,503);
    assert.equal(await r.text(),'');
  }
  for(const fail of [1,2]){
    let attempt=0;
    const r=await setup({fetchImpl:async()=>{
      if(++attempt!==fail)return Response.json(true);
      throw Error('private details from upstream');
    }}).run();
    assert.equal(r.status,503);
    assert.equal(await r.text(),'');
    assert.equal(attempt,fail);
  }
  await assert.rejects(chooseTurn(lesson,'example','other-model',async(_,init)=>{
    assert.equal(JSON.parse(init.body).model,'other-model');
    return new Response('internal details',{status:429});
  }),/^Error: OpenAI status 429$/);
});
