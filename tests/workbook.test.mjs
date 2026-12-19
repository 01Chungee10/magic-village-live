import test from 'node:test';
import assert from 'node:assert/strict';
import {nodes} from '../early/path.js';
import {earlyParts} from '../platform/voice-text.js';

const items=Object.fromEntries(Object.entries(nodes).flatMap(([key,n])=>n.items.map((q,i)=>[key+':'+i,q])));

test('Directions state the response form, including pairs, written numbers and sequences',()=>{
 for(const [key,q] of Object.entries(items)){
  if(q.pick===2)assert.match(q.q,/두 |둘|모두/,key);
  if(q.answer!==undefined)assert.doesNotMatch(q.q,/고르세요|누르세요|놓으세요/,key);
  if(q.order)assert.match(q.q,/순|차례|놓으|이으|바꾸|표시/,key);
  if(q.spoken){
   assert.equal(typeof q.spoken,'string',key);
   assert.ok(q.spoken.trim(),key);
   assert.notEqual(q.spoken,q.q,key);
   const {parts}=earlyParts(q,key.startsWith('en-'));
   assert.deepEqual(parts,earlyParts({q:q.spoken,text:q.text},key.startsWith('en-')).parts,key);
  }
 }
});

test('Each numeric response is checked against the quantities or diagram in its problem',()=>{
 // Keep the arithmetic independent of stored answer keys. An added numeric
 // item must include a solution before this check can pass.
 const ruler=id=>{const [,a,b]=items[id].art;return b-a};
 const count=id=>items[id].art.slice(1).length;
 const chart=id=>{
  const values=items[id].art.slice(1);
  return Object.fromEntries(values.flatMap((label,i)=>i%2?[]:[[label,values[i+1]]]));
 };
 const mail=chart('ma-data-2:1');
 const values={
  'ma-count-1:1':10*3+7, 'ma-count-1:5':(4*10+9+1)/10,
  'ma-count-2:1':7*10,'ma-count-2:3':6*1000+2*10,'ma-count-2:5':4000+5*10+8,
  'ma-compare-1:0':17+1,'ma-compare-2:1':(750+850)/2,'ma-compare-2:3':3*100+5,
  'ma-split-1:0':items['ma-split-1:0'].text.match(/□/g).length,'ma-split-1:3':4+7+6,'ma-split-2:1':8-2,
  'ma-add-1:1':15-7,'ma-add-1:5':14-8,'ma-add-2:0':36+27,'ma-add-2:2':58-(45-7),'ma-add-2:5':15+16+18,
  'ma-box-1:0':10-6,'ma-box-1:3':12-5,'ma-box-1:5':8+4-9,'ma-box-2:0':43-18,
  'ma-box-2:2':20+6-9,'ma-box-2:5':32-8+14,
  'ma-times-1:0':6+2,'ma-times-1:5':2+3*4,'ma-times-2:0':4*3,'ma-times-2:2':8*(6-1),'ma-times-2:5':6*3*2,
  'ma-shape-2:2':3+4,'ma-shape-2:4':3,'ma-shape-2:5':2*4-1,
  'ma-space-2:0':5-2,'ma-space-2:1':1+2+3,'ma-space-2:5':2+3+2-3,
  'ma-measure-1:1':count('ma-measure-1:1'),'ma-measure-1:4':count('ma-measure-1:4'),
  'ma-measure-2:0':ruler('ma-measure-2:0'),'ma-measure-2:1':ruler('ma-measure-2:1'),'ma-measure-2:2':100-65,
  'ma-time-2:1':4*60+10-(3*60+45),'ma-time-2:4':items['ma-time-2:4'].art[2],
  'ma-pattern-2:0':15+3,'ma-pattern-2:1':37-5,'ma-pattern-2:2':2*2**3,'ma-pattern-2:5':7-(11-7),
  'ma-data-1:1':7-4,'ma-data-1:5':3+2,'ma-data-2:1':mail.편지-mail.소포,'ma-data-2:2':4+3+2,
  'ma-data-2:4':chart('ma-data-2:4').별
 };
 const numeric=Object.keys(items).filter(key=>items[key].answer!==undefined);
 assert.deepEqual(Object.keys(values).sort(),numeric.sort());
 for(const key of numeric)assert.equal(items[key].answer,values[key],key);
});

test('Choice units match the requested count and only the intended choices satisfy each condition',()=>{
 const hats=items['ma-compare-0:5'];
 assert(hats.choices.every(choice=>/^\d+개$/.test(choice)));
 assert.equal(hats.choices[0],hats.art[1]+'개');
 function only(key,predicate){
  const q=items[key];
  assert.deepEqual(q.choices.filter(predicate),q.choices.slice(0,q.pick||1),key);
 }
 only('ma-count-1:3',x=>Math.floor(parseInt(x)/10)%10===6);
 only('ma-compare-1:3',x=>+x>39&&+x<42);
 only('ma-compare-2:2',x=>+x>2040&&+x<2100);
 only('ma-compare-2:5',x=>+x>=960&&+x<=1080&&(+x-960)%20===0);
 only('ma-times-1:2',x=>Number(x)%5===0);
 only('ma-box-1:2',x=>parseInt(x)-4===7);
 only('ma-split-1:1',x=>x.split(/[과와] /).map(Number).reduce((a,b)=>a+b)===10);
 only('ma-split-2:5',x=>x.split(' + ').map(Number).reduce((a,b)=>a+b)===58+17);
 only('en-sound-2:2',x=>x.endsWith('ight'));
 only('hj-world-1:2',x=>x.split(' ').reduce((sum,k)=>sum+({木:1,林:2,森:3})[k],0)===5);
 only('hj-world-2:1',x=>x.includes('水'));
 only('hj-life-2:1',x=>x.includes('校'));
});

test('English category tasks require the English cue in print and narration',()=>{
 const leaks=['동물','과일','새','식물'];
 for(const [i,word] of leaks.entries()){
  const q=items['en-words-1:'+i];
  const {parts}=earlyParts(q,true);
  assert.equal(q.q.includes(word),false);
  assert.equal(parts[0].text.includes(word),false);
  assert.equal(parts[1].lang,'en');
  assert.equal(parts[1].text,q.text);
 }
});
