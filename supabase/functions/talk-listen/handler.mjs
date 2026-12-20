// Only the pairing code reaches this endpoint. Audio travels on a direct
// OpenAI socket. Never log the credential, the request body or upstream headers.
const model='gpt-live-transcribe';
const api='https://api.openai.com/v1/realtime/client_secrets';
const projectId=/^proj_[A-Za-z0-9_-]{8,120}$/;
async function readCode(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return '';
 if(!req.body||Number(req.headers.get('content-length'))>192)return '';
 const reader=req.body.getReader();let size=0,data='';
 while(true){
  const {value,done}=await reader.read();
  if(done)break;
  size+=value.length;
  if(size>192){await reader.cancel();return ''}
  data+=new TextDecoder('utf-8',{fatal:true}).decode(value);
 }
 const body=JSON.parse(data);
 if(!body||Object.keys(body).length!==1||typeof body.code!=='string'||!/^[A-Za-z0-9_-]{20,128}$/.test(body.code))return '';
 return body.code;
}
export async function issue(key,project,signal,request=fetch){
 if(!key||!projectId.test(project))throw Error('Unavailable');
 const response=await request(api,{
  method:'POST',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(7500)]),
  headers:{Authorization:'Bearer '+key,'OpenAI-Project':project,'Content-Type':'application/json'},
  body:JSON.stringify({
   expires_after:{anchor:'created_at',seconds:15},
   session:{type:'transcription',audio:{input:{format:{type:'audio/pcm',rate:24000},turn_detection:null,
    transcription:{model,languages:['en','ko']}}}}
  })
 });
 if(!response.ok)throw Error('Unavailable');
 const actual=response.headers.get('openai-project');
 if(actual&&actual!==project)throw Error('Wrong project');
 const {session,value,expires_at}=await response.json();
 const now=Math.floor(Date.now()/1000);
 if(!Number.isInteger(expires_at)||expires_at<=now||expires_at>now+25||
    typeof value!=='string'||!/^ek_[A-Za-z0-9_-]{10,1024}$/.test(value)||
    session?.type!=='transcription'||session.audio?.input?.transcription?.model!==model||
    session.audio.input.turn_detection!=null)throw Error('Invalid session');
 return {value,expires_at};
}
export function listenHandler({url,serviceKey,key,verifiedProject,request=fetch}){
 // Issuance stays off unless the operator has verified effective ZDR on
 // this exact project. A web client cannot change or assert eligibility.
 const ready=Boolean(url&&serviceKey&&key&&projectId.test(verifiedProject));
 return async function handler(req){
  const origin=req.headers.get('origin')||'';
  if(origin!=='https://01chungee10.github.io'&&!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(origin))
   return new Response(null,{status:403});
  const headers={'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Vary':'Origin',
   'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, GET, OPTIONS',
   'Access-Control-Allow-Headers':'apikey, content-type, authorization, x-client-info'};
  const empty=status=>new Response(null,{status,headers});
  if(req.method==='OPTIONS')return empty(204);
  if(req.method==='GET')return Response.json({ready},{headers});
  if(req.method!=='POST')return empty(405);
  if(!ready)return empty(412);
  const code=await readCode(req).catch(()=>'');
  if(!code)return empty(400);
  try{
   const verified=await request(url+'/rest/v1/rpc/magic_claim_talk_turn',{
    method:'POST',redirect:'error',signal:AbortSignal.any([req.signal,AbortSignal.timeout(3000)]),
    headers:{apikey:serviceKey,Authorization:'Bearer '+serviceKey,'Content-Type':'application/json'},
    body:JSON.stringify({p_code:code})
   });
   if(!verified.ok)return empty(503);
   if(await verified.json()!==true)return empty(403);
   if(req.signal.aborted)return empty(408);
   return Response.json(await issue(key,verifiedProject,req.signal,request),{headers});
  }catch{return empty(503)}
 };
}
