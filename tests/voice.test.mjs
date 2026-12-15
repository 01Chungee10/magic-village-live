import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {nodes} from '../early/path.js';
import {getTask} from '../festival/season/engine.js';
import {card} from '../festival/rules.js';
import {cue,earlyParts,choiceLang,words,voiceKey} from '../platform/voice-text.js';
const dir=new URL('../assets/audio/voice/',import.meta.url);
const inventory=new Set(JSON.parse(fs.readFileSync(new URL('index.json',dir))));
test('The voice index contains only published nonempty MP3s',()=>{
 for(const hash of inventory){
  assert.match(hash,/^[0-9a-f]{20}$/);
  assert.ok(fs.statSync(new URL(hash+'.mp3',dir)).size>600,hash);
 }
 assert.equal(fs.readdirSync(dir).filter(n=>n.endsWith('.mp3')).length,inventory.size);
});
test('Speaker keys are stable across profiles and distinct across languages',async()=>{
 assert.equal(await voiceKey(cue('{{name}}')),await voiceKey(cue('루미.')));
 assert.notEqual(await voiceKey(cue('A')),await voiceKey(cue({text:'A',lang:'en'})));
});
async function check(parts){
 const absent=[];
 for(const p of parts){
  const v=cue(p);
  if(!v||!/[가-힣a-z0-9㐀-鿿]/i.test(v.text))continue;
  if(!inventory.has(await voiceKey(v)))absent.push(v.text);
 }
 assert.deepEqual(absent,[]);
}
test('All 522 questions, supporting text, hints, feedback and shuffled verbal options have voice clips',async()=>{
 for(const n of Object.values(nodes)){
  for(const q of n.items){
   const {parts,add}=earlyParts(q,n.p.id.startsWith('en-'));
   add(q.hint);add(q.why);
   const options=q.order||q.choices||[];
   if(!options.some(v=>v.startsWith('@')||/[㐀-鿿]/u.test(v)))options.forEach((v,i)=>{add((i+1)+'번');add(v,choiceLang(v))});
   await check(parts);
  }
 }
});
test('216 story prompts, clues and English listening tasks have voice clips',async()=>{
 for(let j=0;j<216;j++){
  const n=1+Math.floor(j/36),i=Math.floor(j%36/6),g=(j>>1)%3,v=j%2;
  const t=n===1?card(i,g,v):getTask(n,i,g,v);
  const lines=[t.prompt,t.clue,t.context,t.hint,t.explain,t.tip,t.product,t.yes];
  if(t.listen)lines.push({text:t.listen,lang:'en'});
  if(n>1)lines.push(...[...(t.scene||[]),...t.options].map(words));
  await check(lines);
 }
});
test('Garden and post office narration have matching static clips',async()=>{
 await check(JSON.parse(fs.readFileSync(new URL('../tools/voice-side.json',import.meta.url))));
});

import {preparePlayableGame} from '../platform/catalog.js';
import {reviewLines} from '../platform/voice-text.js';
test('Published lesson stems, spoken cues and feedback clips are indexed',async()=>{
 const parts=new Map();
 const root=new URL('../',import.meta.url);
 const entries=JSON.parse(fs.readFileSync(new URL('games/catalog.json',root)));
 for(const entry of entries.filter(e=>e.source)){
  const game=preparePlayableGame(JSON.parse(fs.readFileSync(new URL(entry.source,root))),entry);
  for(const q of game.questions){
   for(const p of [q.prompt,q.cue,q.speak,q.story,...reviewLines(q)]){
    const v=cue(p);
    if(v)parts.set(v.lang+' '+v.text,v);
   }
  }
 }
 await check([...parts.values()]);
});
