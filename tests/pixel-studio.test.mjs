import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readPick,savePick,selectionKey,isTemporary} from '../pixel/preferences.js';
import {looks,people,walker,stamp,frame} from '../pixel/sprites.js';

test('the default is never recorded and two choices stay separate from scores',()=>{
 const records=new Map([['sparkle-learning-progress-v3','unchanged']]);
 globalThis.localStorage={getItem:key=>records.get(key)??null,setItem:(key,val)=>records.set(key,val)};
 assert.equal(readPick('tae'),null);
 records.set(selectionKey('se'),'7');
 assert.equal(readPick('se'),null);
 savePick('tae',1);
 savePick('se',2);
 assert.equal(readPick('tae'),1);assert.equal(readPick('se'),2);
 assert.equal(records.get('sparkle-learning-progress-v3'),'unchanged');
 assert.equal(records.size,3);
 assert.throws(()=>savePick('se',3));
 assert.throws(()=>savePick('other',0));
 assert.equal(readPick('se'),2);
});

test('a blocked save is kept in page memory with an explicit temporary status',()=>{
 globalThis.localStorage={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
 savePick('se',0);assert.equal(readPick('se'),0);
 assert(isTemporary('se'));assert.equal(readPick('tae'),null);
});

test('six costumes, six distinct poses each, bounded sprite coordinates and four directions',()=>{
 for(const id of Object.keys(people)){
  const src=[id,id+'-actions'];
  assert.equal(new Set(looks[id]).size,3);
  for(const name of src){
   const bytes=readFileSync(new URL('../pixel/assets/'+name+'.webp',import.meta.url));
   assert.equal(bytes.toString('ascii',8,12),'WEBP');
   assert.equal(bytes.toString('ascii',12,16),'VP8X');
   assert.equal(bytes.readUIntLE(24,3)+1,627);
   assert.equal(bytes.readUIntLE(27,3)+1,627);
  }
  const unique=new Set();
  const ctx={save(){},restore(){},translate(){},scale(){},fillRect(){},
   drawImage(sheet,sx,sy,sw,sh,dx,dy,w,h){
    assert(src.includes(sheet));
    assert([sx,sy,sw,sh,dx,dy,w,h].every(Number.isInteger));
    assert(sx>=0&&sy>=0&&sw>0&&sh>0&&sx+sw<=627&&sy+sh<=627);
    unique.add([sheet,sx,sy].join('-'));
   }};
  for(let i=0;i<3;i++){
   for(const pose of Object.values(frame))stamp(ctx,src,id,i,112,210,176,pose);
   const draw=walker(src,id,i);
   for(const dir of ['front','left','back','right']){
    for(const t of [0,110,220,330])draw(ctx,8,10,34,dir,true,t);
    draw(ctx,8,10,34,dir,false,200,160);
   }
  }
  assert.equal(unique.size,18);
 }
});
