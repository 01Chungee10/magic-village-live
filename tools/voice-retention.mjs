// Operator-only check. The browser and Edge Function never receive an admin key.
// With --enable, only a verified project ID is saved on the family backend.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {CLOUD_CONFIG} from '../platform/cloud-config.js';
async function get(path,key){
 const res=await fetch('https://api.openai.com/v1/'+path,{
  redirect:'error',headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(12000)
 });
 if(!res.ok)throw Error('OpenAI returned HTTP '+res.status+' for '+path.split('/')[0]+'.');
 return res;
}
async function check(){
 const api=process.env.OPENAI_API_KEY,admin=process.env.OPENAI_ADMIN_KEY||process.env.OPENAI_ADMIN_API_KEY;
 if(!api||!admin)throw Error('The project credential and a separate local admin credential are required.');
 const project=(await get('models',api)).headers.get('openai-project');
 if(!/^proj_[A-Za-z0-9_-]{8,120}$/.test(project||''))throw Error('Cannot identify this project.');
 let policy=await (await get('organization/projects/'+project+'/data_retention',admin)).json();
 if(policy.object!=='project.data_retention')throw Error('Unexpected project policy.');
 if(policy.type==='organization_default')policy=await (await get('organization/data_retention',admin)).json();
 if(policy.type!=='zero_data_retention')throw Error('Standard Zero Data Retention was not confirmed.');
 console.log('Standard Zero Data Retention is enabled.');
 if(!process.argv.includes('--enable'))return;
 const env={...process.env};
 for(const k of ['OPENAI_ADMIN_KEY','OPENAI_API_KEY','OPENAI_ADMIN_API_KEY'])delete env[k];
 // A locally verified project must be the exact key that issues credentials.
 const secrets=JSON.parse(execFileSync('supabase',['secrets','list','--project-ref',CLOUD_CONFIG.projectRef,'-o','json'],
  {env,stdio:['ignore','pipe','ignore'],timeout:30000}));
 if(!Array.isArray(secrets)||secrets.find(row=>row.name==='TALK_OPENAI_API_KEY')?.value!==createHash('sha256').update(api).digest('hex'))
  throw Error('The deployed voice credential did not match the verified project key.');
 const dir=mkdtempSync(join(tmpdir(),'talk-voice-'));
 try{
  const path=join(dir,'project.env');
  writeFileSync(path,'TALK_ZDR_PROJECT='+project+'\n',{mode:0o600});
  execFileSync('supabase',['secrets','set','--env-file',path,'--project-ref',CLOUD_CONFIG.projectRef],{env,stdio:'ignore'});
  console.log('Project binding enabled for family transcription.');
 }finally{rmSync(dir,{recursive:true,force:true})}
}
check().catch(e=>{console.error(e.message.split('\n')[0].slice(0,125));process.exitCode=1});
