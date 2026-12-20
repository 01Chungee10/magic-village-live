// Generate only developer-authored warm-up material. No learner input is used.
// node tools/chat-build.mjs --build [--art-only] requires a server-side key.
import {mkdirSync,readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {illustrate} from '../supabase/functions/talk-chat/picture.mjs';
import {narrate} from '../supabase/functions/talk-story/voice.mjs';
const key=process.env.OPENAI_API_KEY, dir='talk/warmup', build=process.argv.includes('--build');
const artwork={
 kite:'A bright red star-shaped kite with a trail of colorful bows aloft above a breezy wildflower meadow on a tiny island by the sea.',
 dinosaur:'A friendly little round green dinosaur with a curious smile and three purple polka-dot eggs in a nest of ferns in a lush sunlit forest.',
 picnic:'Two strawberry ice cream cones with fresh strawberries and a gingham picnic basket on a sandy beach with sparkling turquoise waves.',
 balloon:'A big yellow hot air balloon with a wicker basket floating just above fluffy white clouds with golden light and little flying swallows.'
};
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,16);
async function workers(todo,fn,n){
 await Promise.all(Array.from({length:n},async()=>{while(todo.length)await fn(todo.shift())}));
}
function write(path,bytes){
 const tmp=path+'.'+process.pid+'.part';
 writeFileSync(tmp,bytes);renameSync(tmp,path);
}
if(build){
 if(!key)throw Error('Set OPENAI_API_KEY outside the repository.');
 mkdirSync(dir,{recursive:true});
}
await workers(Object.entries(artwork),async ([id,description])=>{
 const path=dir+'/'+id+'.webp';
 if(build&&!existsSync(path)){
  const get=async(...args)=>{
   const res=await fetch(...args);
   if(!res.ok)console.warn('Image service',res.status,(await res.clone().json()).error?.code);
   return res;
  };
  write(path,await illustrate(description,key,undefined,get));
 }
 if(readFileSync(path).toString('ascii',8,12)!=='WEBP')throw Error(id);
 console.log('Verified',id);
},2);
if(!process.argv.includes('--art-only')){
 const {lines}=await import('../talk/practice-chat.mjs');
 const clips=Object.fromEntries(lines.map(line=>[line,hash(line)]));
 await workers(Object.entries(clips),async([line,id])=>{
  const path=dir+'/'+id+'.mp3';
  if(build&&!existsSync(path)){
   let wav;
   for(let i=0;i<3;i++){
    try{wav=await narrate(line,key,new AbortController().signal);break}
    catch(e){if(i===2)throw Error('Voice failed '+id)}
   }
   const result=spawnSync('ffmpeg',['-v','error','-f','wav','-i','pipe:0','-map_metadata','-1','-c:a','libmp3lame','-b:a','56k','-f','mp3','pipe:1'],{input:wav});
   if(result.status!==0||result.stdout.length<1100)throw Error('Encoding failed '+id);
   write(path,result.stdout);
  }
  if(readFileSync(path).length<1100)throw Error('Missing clip '+id);
 },4);
 const index=dir+'/index.js';
 const source='export const warmClips='+JSON.stringify(clips,null,1)+';\n';
 if(build)write(index,source);
 if(source!==readFileSync(index,'utf8'))throw Error('Rebuild the voice index');
 console.log('Verified',Object.keys(clips).length,'voice clips');
}
