// Run from the repository root. Only --build makes paid requests. A normal
// rebuild reuses approved text and existing audio. --build --fresh rewrites text.
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {generate,clean} from '../supabase/functions/talk-story/generate.mjs';
import {settings} from '../supabase/functions/talk-story/scenes.mjs';
import {narrate} from '../supabase/functions/talk-story/voice.mjs';

const scenes=Object.keys(settings),dir='talk/sample',index=join(dir,'index.js');
const hash=text=>createHash('sha256').update(text).digest('hex').slice(0,16);
const args=process.argv.slice(2),key=process.env.OPENAI_API_KEY;
const file=line=>join(dir,hash(line)+'.mp3');
const goodAudio=line=>existsSync(file(line))&&readFileSync(file(line)).length>=1400;
function cues(samples){
 return [...new Set(scenes.flatMap(s=>{
  const {intro,ends}=samples[s];
  return [intro.line,intro.first,intro.second,...ends.map(t=>t.line)];
 }))];
}
function validate(turn,last){
 const t=clean(turn,{last,level:'short'});
 if(last!==turn.last||last===t.line.includes('?'))throw Error('Unexpected preview ending');
 return {...t,last};
}
function report(samples,clips){
 for(const scene of scenes){
  const intro=validate(samples[scene].intro,false),ends=samples[scene].ends;
  if(ends.length!==2||ends[0].line===ends[1].line)throw Error('Duplicate or missing ending in '+scene);
  console.log(scene,intro.line);
  for(const [i,reply] of [intro.first,intro.second].entries()){
   const line=validate(ends[i],true).line;
   console.log(grounded(reply,line)?' OK':' REVIEW',reply,'→',line);
  }
 }
 const lines=cues(samples);
 if(lines.some(line=>clips[line]!==hash(line)||!goodAudio(line)))throw Error('Preview voice coverage incomplete');
 console.log('Verified',scenes.length,'previews and',lines.length,'distinct voice clips');
}
// A review heuristic only. Natural paraphrases can lack lexical overlap.
function grounded(reply,line){
 const tokens=s=>s.toLowerCase().replace(/['’]/g,'').split(/[^a-z]+/).map(w=>w.replace(/ies$/,'y').replace(/s$/,''));
 const stop=new Set('a an the it i we he she my your our that thi me us they and please would like want can should have could let here there one to with is for try'.split(' '));
 const words=tokens(reply).filter(w=>w&&!stop.has(w));
 return words.length>0&&words.some(w=>tokens(line).includes(w));
}
async function retry(task){
 for(let attempt=1;attempt<=3;attempt++){
  try{return await task(attempt)}
  catch(e){
   if(attempt===3||/-(401|402|403)$/.test(e.message))throw e;
   await new Promise(resolve=>setTimeout(resolve,attempt*600));
  }
 }
}
function publish(path,contents){
 const part=path+'.'+process.pid+'.part';
 writeFileSync(part,contents,{mode:0o600});
 renameSync(part,path);
}
async function build(){
 if(!key||typeof WebSocket!=='function'||spawnSync('ffmpeg',['-version']).status!==0)
  throw Error('Set OPENAI_API_KEY outside this repo and install Node 22+ and FFmpeg.');
 const cache=join(homedir(),'.cache','magic-village','story-preview-'+hash(JSON.stringify(settings)));
 mkdirSync(cache,{recursive:true,mode:0o700});
 mkdirSync(dir,{recursive:true});
 const published=existsSync(index)?(await import('../talk/sample/index.js')).samples:{};
 const samples={};
 // One worker per scene. Each worker issues at most one network request at a time.
 async function sceneJob(scene){
  const path=join(cache,scene+'.json');
  const saved=args.includes('--fresh')?{}:published[scene]||(existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{});
  const state={scene,level:'short',twist:0,history:[]};
  const request=reply=>generate(state,reply,key,new AbortController().signal);
  const intro=saved.intro?validate(saved.intro,false):await retry(async()=>validate(await request(null),false));
  const ends=[];
  const checkpoint=()=>publish(path,JSON.stringify({intro,ends}));
  checkpoint();
  state.history=[{guide:intro.line}];
  for(const sample of [intro.first,intro.second]){
   const existing=saved.ends?.[ends.length];
   const ending=existing?validate(existing,true):await retry(async attempt=>{
    const turn=validate(await request({act:'bye',sample}),true);
    if(turn.line===ends[0]?.line||(!grounded(sample,turn.line)&&attempt<3))throw Error('Retry preview ending');
    return turn;
   });
   ends.push(ending);checkpoint();
   console.log(scene,sample,'→',ending.line);
  }
  samples[scene]={intro,ends};
 }
 const jobs=[...scenes];
 const worker=async queue=>{while(queue.length)await sceneJob(queue.shift())};
 await Promise.all(Array.from({length:Math.min(4,jobs.length)},()=>worker(jobs)));
 const lines=cues(samples),queue=lines.filter(line=>!goodAudio(line));
 async function voiceJob(){
  while(queue.length){
   const line=queue.shift();
   const wav=await retry(()=>narrate(line,key,new AbortController().signal));
   const result=spawnSync('ffmpeg',['-v','error','-f','wav','-i','pipe:0','-map_metadata','-1','-c:a','libmp3lame','-b:a','56k','-f','mp3','pipe:1'],{input:wav});
   if(result.status!==0||result.stdout.length<1400)throw Error('MP3 conversion failed for '+hash(line));
   publish(file(line),result.stdout);
  }
 }
 await Promise.all(Array.from({length:Math.min(4,queue.length)},voiceJob));
 const clips=Object.fromEntries(lines.map(line=>[line,hash(line)]));
 report(samples,clips);
 const ordered=Object.fromEntries(scenes.map(id=>[id,samples[id]]));
 publish(index,'export const samples='+JSON.stringify(ordered,null,1)+';\nexport const sampleClips='+JSON.stringify(clips,null,1)+';\n');
}
if(args.includes('--build')&&!args.includes('--check'))await build();
else if(existsSync(index)){
 const {samples,sampleClips}=await import('../talk/sample/index.js');
 report(samples,sampleClips);
}else if(args.includes('--check'))throw Error('Missing preview, run with --build');
else console.log('Dry run:',scenes.length,'scenes, up to',scenes.length*5,'voice clips. Add --build to generate.');
