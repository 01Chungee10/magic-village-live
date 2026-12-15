import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {layout,trails,names} from '../village/landscape.js';
import {readGifts,giftKey} from '../pixel/gifts.js';
import {drawPet} from '../pixel/treat-art.js';
import {REWARD_ITEMS} from '../platform/reward-catalog.js';

test('entrance has exactly two characters and one link to enter',()=>{
 const page=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.deepEqual([...page.matchAll(/<button [^>]*data-person="(.*?)"/g)].map(m=>m[1]),['tae','se']);
 assert.equal((page.match(/<(button|input|a|select|summary|nav|menu)\b/g)||[]).length,3);
 assert.match(page,/<a [^>]*href="\.\/village\/\?who=tae">마법마을 입장<\/a>/);
});

test('all buildings fit, and the bridge is the only way across the water',()=>{
 for(const [width,height] of [[320,509],[568,270],[390,785],[768,965],[1024,709],[1440,841],[1920,646]]){
   const map=layout(width,height);
   assert.deepEqual(map.houses.map(h=>h.id).sort(),Object.keys(names).sort());
   const grid=trails({...map,walls:map.houses.map(h=>({...h,rx:37,ry:25}))});
   for(const h of map.houses){
     assert(h.x>=50&&h.x+50<=map.w&&h.y>=84&&h.y+19<map.h);
     const route=grid.route(map.spawn,{x:h.x,y:h.y+12});
     assert(route.length>0);
     assert(route.every(p=>grid.open(p.x,p.y)));
   }
   assert(!grid.open(map.left,map.h-8));
   assert(grid.open(map.mid,map.h-8));
 }
});

test('every companion and badge has a distinct pixel drawing',()=>{
 const drawings=new Set();
 for(const g of REWARD_ITEMS.filter(i=>['friend','mark'].includes(i.category))){
  const pixels=[];
  const ctx={save(){},restore(){},fillRect(...rect){pixels.push([this.fillStyle,...rect])}};
  drawPet(ctx,g.id,0,0,0);
  assert(pixels.length>0,g.id);
  drawings.add(JSON.stringify(pixels));
 }
 assert.equal(drawings.size,REWARD_ITEMS.filter(i=>['friend','mark'].includes(i.category)).length);
});

test('decoration display is per profile, read-only and ignores missing purchases',()=>{
 const profile={outfit:{friend:{id:'friend-cat'},mark:{id:'mark-heart'}},purchases:{'cosmetic-friend-cat':{rewardId:'friend-cat'}}};
 globalThis.localStorage={getItem:key=>key===giftKey?JSON.stringify({profiles:{se:profile}}):null};
 const gifts=readGifts('se');
 assert.equal(gifts.friend.id,'friend-cat');
 assert.equal(gifts.mark,undefined);
 assert.deepEqual(readGifts('tae'),{});
});
