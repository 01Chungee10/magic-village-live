// All text in the model request comes from the published lesson, never from
// browser text, credentials, profiles or a microphone. Only known IDs can leave.
const defaultModel='gpt-5.4-mini';

export async function chooseTurn({history,options},key,model=defaultModel,fetchImpl=fetch,signal){
  const ids=options.map(o=>o.id);
  if(!key||!ids.length||ids.some(id=>typeof id!=='string'))throw Error('Missing lesson choices');
  const response=await fetchImpl('https://api.openai.com/v1/responses',{
    method:'POST',redirect:'error',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(6000)]):AbortSignal.timeout(6000),
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({
      model,store:false,max_output_tokens:96,
      ...(model===defaultModel?{reasoning:{effort:'none'}}:{}),
      instructions:'You coach English role-play for young beginners. Choose the next tutor line that best responds to the last turn and practices its target. Prefer a natural exchange, avoid repeating earlier prompts. Return only the selected option ID in the required JSON.',
      input:JSON.stringify({history,options:options.map(({id,line,target})=>({id,line,target}))}),
      text:{format:{type:'json_schema',name:'english_turn',strict:true,schema:{
        type:'object',properties:{id:{type:'string',enum:ids}},required:['id'],additionalProperties:false
      }}}
    })
  });
  if(!response.ok)throw Error('OpenAI status '+response.status);
  const result=await response.json();
  const parts=result.output?.find(item=>item.type==='message')?.content;
  if(result.status!=='completed'||parts?.length!==1||parts[0].type!=='output_text')throw Error('No turn');
  const id=JSON.parse(parts[0].text)?.id;
  if(!ids.includes(id))throw Error('Unknown turn');
  return id;
}

async function readBody(req){
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return null;
  const limit=512;
  if(!req.body||Number(req.headers.get('content-length'))>limit)return null;
  // Enforce the same byte limit for chunked requests.
  const reader=req.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
  let bytes=0,text='';
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    if((bytes+=value.byteLength)>limit){await reader.cancel();return null}
    text+=decoder.decode(value,{stream:true});
  }
  const data=JSON.parse(text+decoder.decode());
  if(!data||Object.keys(data).sort().join(',')!=='code,level,path,scene')return null;
  const {code,scene,level,path}=data;
  if(typeof code!=='string'||!/^[A-Za-z0-9_-]{20,128}$/.test(code)||
     typeof scene!=='string'||!/^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/.test(scene)||
     !['short','full'].includes(level)||!Array.isArray(path)||!path.length||path.length>5||
     !path.every(i=>Number.isInteger(i)&&i>=0&&i<=3))return null;
  return data;
}

export function createHandler({plan,url,serviceKey,key,model,fetchImpl=fetch}){
  return async req=>{
    const origin=req.headers.get('origin')||'';
    if(origin!=='https://01chungee10.github.io'&&!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(origin))
      return new Response(null,{status:403});
    const headers={
      'Access-Control-Allow-Origin':origin,'Vary':'Origin','Cache-Control':'no-store',
      'Access-Control-Allow-Methods':'POST, OPTIONS',
      'Access-Control-Allow-Headers':'content-type, apikey, x-client-info, authorization'
    };
    const empty=status=>new Response(null,{headers,status});
    if(req.method==='OPTIONS')return empty(204);
    if(req.method!=='POST')return empty(405);
    if(!url||!serviceKey||!key)return empty(503);
    try{
      const data=await readBody(req).catch(()=>null);
      if(!data)return empty(400);
      const lesson=plan(data.scene,data.level,data.path);
      if(!lesson?.options?.length)return empty(400);
      // CORS is not authorization. Require the family's code and reserve a
      // quota slot atomically before making even one paid request.
      const claim=await fetchImpl(url+'/rest/v1/rpc/magic_claim_talk_turn',{
        method:'POST',redirect:'error',signal:AbortSignal.any([req.signal,AbortSignal.timeout(2500)]),
        headers:{apikey:serviceKey,Authorization:'Bearer '+serviceKey,'Content-Type':'application/json'},
        body:JSON.stringify({p_code:data.code})
      });
      if(!claim.ok)return empty(503);
      if(await claim.json()!==true)return empty(403);
      if(req.signal.aborted)return empty(408);
      const id=await chooseTurn(lesson,key,model,fetchImpl,req.signal);
      return Response.json({id},{headers});
    }catch{return empty(503)}
  };
}
