// Run only on a trusted build machine from the repository root. No key or private data in the site.
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {nodes} from '../early/path.js';
import {card} from '../festival/rules.js';
import {getTask} from '../festival/season/engine.js';
import {preparePlayableGame} from '../platform/catalog.js';
import {cue,earlyParts,choiceLang,words,voiceKey} from '../platform/voice-text.js';
const dir='assets/audio/voice/';
const queue=new Map();
let priority=1;
function add(value,lang='ko'){
  if(!value)return;
  const part=cue(typeof value==='object'?value:{text:value,lang});
  if(!part || part.text.length>520 || !/[가-힣a-z0-9㐀-鿿]/i.test(part.text))return;
  const key=part.lang+'\n'+part.text;
  if(!queue.has(key))queue.set(key,{...part,priority,input:String(value.text??value).replace(/\{\{name\}\}|태희/g,'루미').replace(/세희/g,'모모').replace(/\{\{place\}\}/g,'마법마을').trim()});
}
const items=Object.values(nodes).flatMap(n=>n.items.map(q=>({q,en:n.p.id.startsWith('en-')})));
const stories=Array.from({length:216},(_,j)=>{
 const n=1+Math.floor(j/36),i=Math.floor(j%36/6),g=(j>>1)%3,v=j%2;
 return n===1?card(i,g,v):getTask(n,i,g,v);
});
add('배움, 탐험, 꾸미기, 설정 메뉴에서 원하는 활동을 고르세요.');
for(const s of ['맞았어!','같이 살펴보자.','하나씩 살펴보세요.','문제를 읽고 답을 고르세요.'])add(s);
for(let i=1;i<=12;i++)add(i+'번');
for(const {q,en} of items)for(const p of earlyParts(q,en).parts)add(p);
for(const t of stories){add(t.prompt);add(t.clue);add(t.context);add(t.listen,'en');}
const bank=JSON.parse(fs.readFileSync('games/catalog.json')).filter(e=>e.source).map(e=>preparePlayableGame(JSON.parse(fs.readFileSync(e.source)),e));
for(const game of bank)for(const q of game.questions){add(q.prompt);add(q.cue);add(q.speak)}
priority=2;
for(const {q,en} of items){
 const {parts,add:push}=earlyParts(q,en);parts.length=0;
 push(q.hint);push(q.why);
 const values=q.order||q.choices||[];
 if(!values.some(v=>v.startsWith('@')||/[㐀-鿿]/u.test(v)))for(const v of values)push(v,choiceLang(v));
 for(const p of parts)add(p);
}
for(const t of stories){
 for(const v of [t.hint,t.tip,t.yes,t.product,t.explain,...(t.outcomes||[])])add(v);
 for(const o of [...(t.scene||[]),...(t.options||[])])add(typeof o==='string'?o:words(o));
}
priority=3;
for(const game of bank)for(const q of game.questions){
 if(q.problemImage){add(q.title);continue;}
 add(q.story);
 for(const s of q.choiceLabels||q.choices||[])add(s,game.subject==='english'&&!q.choiceLabels?'en':'ko');
}
priority=4;
import {roleplayLines} from '../platform/roleplay-lines.js';
import {legend,names,label} from '../festival/rules.js';
for(const scene of Object.values(roleplayLines))for(const line of scene.lines.flat())add(line);
for(const s of JSON.parse(fs.readFileSync('tools/voice-side.json')))add(s);
for(const t of stories){
 if(t.correction)add(t.correction);
 if(t.mode==='assign'){
  add('카드를 누를 때마다 바뀝니다. '+t.bins.join(' · '));
  for(const o of t.options)add('「'+o.label+'」 카드를 어디에 놓을지 다시 생각해 봐.');
 }
 if(t.id===0)add('이 조합을 찾아봐. '+t.key.map(i=>t.options[i]).join(' 그리고 '));
 if(t.id===1)add(t.g?'사는 곳과 배지가 모두 맞는 건 '+names[t.key]+'야. 그림을 짚어 봐.':'생김새가 같은 '+names[t.key]+'를 찾아봐.');
 if(t.id===2){
  const example=(t.variant?['2 + 2','5 + 3 + 2','6 + 4 + 2 + 2']:['2 + 2 + 1','5 + 3 + 3','6 + 4 + 4 + 2'])[t.g];
  add('비우고 '+example+' 순서로 놓아 봐.');
 }
 if(t.id===3)add(t.compare==='same'?t.solution+'로 맞춰 봐.':t.compare==='water'?'빛은 왼쪽처럼 맞추고, 물은 한 방울만 줘.':'물은 왼쪽과 똑같이 맞추고 빛만 바꿔 봐.');
 if(t.id===5){
  const extra=t.photos[1].filter(x=>!t.photos[0].includes(x));
  add('위쪽을 모두 골라 봐.'+(extra.length?' 아래에서는 '+legend(extra)+' 표식만 더해.':' 아래쪽에는 모두 같은 친구들이야.'));
 }
}
for(const v of label)add(v+' 표식 친구를 두 번 골랐어. 한 장만 남겨 봐.');
for(let i=1;i<=16;i++)add('목표까지 '+i+'개 더 필요해.');
for(const file of ['festival/rules.js','festival/season/season.js','festival/festival.js','festival/season/engine.js','village/village-ui.js']){
 const lines=fs.readFileSync(file,'utf8').split('\n');
 for(const line of lines.filter(s=>/voiceText=|return '|notice==='full'|msg=|const endings=|const tip=/.test(s))){
  for(const match of line.matchAll(/'([^'<>\n]{4,170}[.!?!”])'/g))if(/[가-힣]/.test(match[1])&&!/[{}$]/.test(match[1])&&!match[1].startsWith(' '))add(match[1]);
 }
}
for(const s of ['맞았어요.','풀이를 함께 봐요.','고래가 답장을 보냈어!','고래가 물에서도 축제를 보려면?','같은 카드를 여러 번 써도 됩니다.','같은 무늬를 여러 번 써도 됩니다.','다시 누르면 선택이 취소됩니다.','카드를 누를 때마다 바뀝니다.'])add(s);
for(const game of bank)for(const q of game.questions){
 const a=q.interaction;
 if(a){
  for(const text of a.left||[])add(text,a.leftLang||'ko');
  for(const text of a.rightLabels||a.right||[])add(text,/[a-z]/i.test(text)?'en':'ko');
  for(const text of a.itemLabels||a.items||[])add(text,a.leftLang||(game.subject==='english'&&!a.itemLabels?'en':'ko'));
 }
 if(q.problemImage)add(q.story);
}

if(fs.existsSync('tools/voice-supplement.json'))for(const s of JSON.parse(fs.readFileSync('tools/voice-supplement.json')))add(s);
priority=5;
add('이 글자의 뜻과 소리입니다.');
add('화면에서 낱말과 예문도 확인해 보세요.');
for(const game of bank)for(const q of game.questions){
 if(q.hanjaTask){
  const gloss=q.explanation?.[0]?.match(/훈음은 ‘([^’]+)’/)?.[1];
  if(gloss)add(gloss);
 }else{
  for(const s of q.explanation||[])add(s);
  for(const s of q.choiceFeedback||[])add(s);
 }
}
const level=Number(process.env.LEVEL||1),limit=Number(process.env.LIMIT||0);
const published=new Set(fs.existsSync(dir)?fs.readdirSync(dir):[]);
const repair=process.env.REPAIR?new Set(JSON.parse(fs.readFileSync(process.env.REPAIR))):null;
const engine=process.env.SPEECH_ENGINE||'realtime';
if(!['realtime','speech'].includes(engine))throw Error('Unknown speech engine');
const jobs=[];
for(const p of queue.values()){
 p.hash=await voiceKey(p);
 if(repair?repair.has(p.hash):(p.priority>=Number(process.env.FROM||1)&&p.priority<=level&&!published.has(p.hash+'.mp3')))jobs.push(p);
}
for(let i=1;i<=5;i++){
 const a=[...queue.values()].filter(j=>j.priority===i);
 console.log('group',i,'cues',a.length,'characters',a.reduce((n,p)=>n+p.input.length,0),'missing',jobs.filter(j=>j.priority===i).length);
}
if(process.env.INDEX&&limit)throw Error("Rebuild the index separately after synthesis");
if(process.env.INDEX){
 const index=[...queue.values()].map(j=>j.hash).filter(h=>published.has(h+'.mp3')).sort();
 fs.writeFileSync(dir+'index.json',JSON.stringify(index)+'\n');
}
if(!limit)process.exit(0);
if(!process.env.OPENAI_API_KEY)throw Error('Set OPENAI_API_KEY on the build machine only');
fs.mkdirSync(dir,{recursive:true});
let cursor=0,finished=0,failed=0,halt=false,bytes=0;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function convert(input,path){
 return new Promise((ok,fail)=>{
  const cp=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-vn','-map_metadata','-1','-ar','24000','-ac','1','-codec:a','libmp3lame','-b:a','40k','-threads','1','-f','mp3',path+'.part'],{stdio:['pipe','ignore','inherit']});
  cp.on('error',fail);cp.stdin.on('error',()=>{});cp.stdin.end(input);
  cp.on('close',c=>c?fail(Error('conversion')):ok());
 });
}
async function render(j){
 const path=dir+j.hash+'.mp3';
 const lang=j.lang==='en'?'American English':'standard Korean';
 const input=(repair?j.input.replace(/[.?!]*$/,'')+'.':j.input).replaceAll('−',' 빼기 ').replaceAll('×',' 곱하기 ').replaceAll('□',' 빈칸 ').replaceAll('→',' 다음 ').replaceAll('=',' 은 ').replaceAll(' + ',' 더하기 ');
 let audio;
 if(engine==='realtime'){
  const {realtimeSpeech}=await import('./voice-realtime.mjs');
  const result=await realtimeSpeech(input,lang);
  // Do not publish an improvised answer to a workbook question.
  const words=t=>t.normalize('NFC').toLowerCase().replace(/[^a-z가-힣0-9]/gu,'');
  if(!result.transcript||(!/[0-9㐀-鿿+×÷=]/u.test(input)&&words(input)!==words(result.transcript))){
   throw Error('Review transcript before release');
  }
  audio=result.audio;
 }else{
  const response=await fetch('https://api.openai.com/v1/audio/speech',{method:'POST',signal:AbortSignal.timeout(45000),headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.OPENAI_API_KEY},body:JSON.stringify({
    model:'gpt-4o-mini-tts',voice:'coral',response_format:'pcm',input,
    instructions:'Read ONLY the supplied text exactly once in '+lang+', including isolated words and numbers. No introduction, no answer, no extra words or sound effects. Clear warm teacher voice for a young child. Pause briefly at punctuation. Read math symbols literally. Do not solve.'
  })});
  if(!response.ok){
   const data=await response.json().catch(()=>({}));
   if([401,402,403].includes(response.status)||data.error?.code==='insufficient_quota')halt=true;
   throw Error(String(response.status)+' '+data.error?.code);
  }
  audio=Buffer.from(await response.arrayBuffer());
 }
 if(audio.length<7000||audio.length>48000*Math.max(5,j.input.length*.7+3))throw Error('duration');
 // Short isolated vocabulary occasionally returns silent PCM even with HTTP 200.
 let first=-1,last=-1,peak=0;
 for(let offset=0;offset<audio.length-1;offset+=2){
  const volume=Math.abs(audio.readInt16LE(offset));
  if(volume>300){if(first<0)first=offset;last=offset}
  peak=Math.max(peak,volume);
 }
 if(peak<1600||last-first<6240||peak>32500)throw Error('Speech level');
 await convert(audio,path);
 fs.renameSync(path+'.part',path);
 bytes+=fs.statSync(path).size;
}
async function worker(){
 while(cursor<Math.min(jobs.length,limit)&&!halt){
  const j=jobs[cursor++];
  for(let n=0;n<5;n++){
   try{await render(j);finished++;if(finished%50===0)console.log('rendered',finished,'bytes',bytes,new Date().toISOString());break;}
   catch(e){if(n===4||halt){console.log('failed',j.hash,e.message);if(++failed>20)halt=true;break;}await pause(1500*(n+1));}
  }
 }
}
await Promise.all(Array.from({length:Math.min(20,Number(process.env.WORKERS||8))},worker));
console.log({finished,failed,bytes,halt});
if(failed)process.exitCode=1;
