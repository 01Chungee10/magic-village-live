// Explicit offline build only. Input is authored lesson text, never a learner recording.
import {vocabulary} from '../supabase/functions/talk-turn/lessons.mjs';
import {requests} from '../talk/missions.js';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const dir='talk/audio/';
const lines=[...vocabulary(),...requests];
const index=Object.fromEntries(lines.map(line=>[line,createHash('sha256').update(line).digest('hex').slice(0,16)]));
const missing=Object.keys(index).filter(line=>!existsSync(dir+index[line]+'.mp3'));
console.log(lines.length,'lines, missing',missing.length);
if(!missing.length||process.argv.includes('--build')){
 mkdirSync(dir,{recursive:true});
 const clean=t=>t.normalize('NFC').toLowerCase().replace(/[^가-힣a-z0-9]/g,'');
 if(missing.length){
  if(!process.env.OPENAI_API_KEY)throw Error('Set OPENAI_API_KEY outside the repository.');
  const {realtimeSpeech}=await import('./voice-realtime.mjs');
  const queue=missing.slice(0,Number(process.env.LIMIT)||missing.length);
  const render=async()=>{
   while(queue.length){
    const line=queue.shift();
    try{
     const {audio,transcript}=await realtimeSpeech(line,requests.includes(line)?'standard Korean':'American English');
     if(clean(transcript)!==clean(line))throw Error('transcript mismatch');
     const result=spawnSync('ffmpeg',['-v','error','-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-map_metadata','-1','-c:a','libmp3lame','-b:a','56k','-f','mp3','pipe:1'],{input:audio});
     if(result.status!==0||result.stdout.length<1400)throw Error('bad audio');
     writeFileSync(dir+index[line]+'.mp3',result.stdout);
    }catch(err){console.error('Failed:',index[line],err.message);process.exitCode=1}
   }
  };
  await Promise.all(Array.from({length:4},render));
 }
 const left=missing.filter(line=>!existsSync(dir+index[line]+'.mp3'));
 console.log('Left:',left.length);
 if(!left.length)writeFileSync(dir+'index.js','export const clips='+JSON.stringify(index,null,1)+';\n');
}
