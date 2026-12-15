import {REWARD_ITEMS,OUTFIT_SLOTS} from '../platform/reward-catalog.js';
import {read} from '../platform/learner.js';
import {drawPet as drawCompanion} from './treat-art.js';

export const giftKey='sparkle-rewards-v1';
const catalog=new Map(REWARD_ITEMS.map(g=>[g.id,g]));
const slots=[...OUTFIT_SLOTS,'light'];
const colors=['#ff6098','#ff9453','#ffc33e','#8cdd55','#33deda','#5eb1ff','#be8aff'];
const {round,sin,cos,PI}=Math;

// Presentation only. Purchases and their validation stay with the rewards module.
export function readGifts(who){
 const profile=read(giftKey)?.profiles?.[who],gifts={};
 if(!profile)return gifts;
 for(const slot of slots){
  const choice=slot==='light'?profile.equipped:profile.outfit?.[slot];
  const g=catalog.get(choice?.id);
  if(g?.category!==slot)continue;
  const key='cosmetic-'+g.id,receipt=profile.purchases?.[key];
  if(receipt?.rewardId!==g.id)continue;
  if(g.wardrobe&&(receipt.id!==key||receipt.cost!==g.cost||!Number.isSafeInteger(receipt.at)))continue;
  gifts[slot]=g;
 }
 return gifts;
}
export function glimmer(ctx,item,x,y,t){
 const e=item.effect;
 const tone=e.color?'#'+e.color.toString(16).padStart(6,'0'):e.halo?'#ff9fcf':'#ffdb68';
 function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(round(x),round(y),w,h)}
 function star(x,y,c){
  box(x-1,y,3,1,c);box(x,y-1,1,3,c);box(x,y,1,1,'#ffffd1');
 }
 if(e.ring||e.halo){
   const a=e.halo?11:22,b=e.halo?3:7;
   const top=e.halo?y-44:y-6;
   for(let j=0;j<68;j++){
     const angle=2*PI*j/68;
     box(x+a*cos(angle),top+b*sin(angle),1,1,e.rainbow?colors[j%7]:tone);
   }
 }
 if(e.comet)for(const dir of [-1,1]){
  for(let i=0;i<4;i++)star(x+dir*(13+3*i),y-13-i*2+sin(t*3),i<2?tone:'#ffe7b6');
 }
 for(let j=0;j<(e.count||0);j++){
   const angle=t*(e.speed||1)+2*PI*j/e.count;
   const px=x+20*cos(angle),py=y-19+14*sin(angle);
   star(px,py,e.rainbow?colors[j%7]:tone);
   if(e.gemScale)box(px,py+2,1,1,tone);
 }
}
export function badgeArt(id){
 if(!/^(friend|mark)-/.test(id))return '';
 const icon=document.createElement('canvas');
 icon.width=icon.height=22;
 drawCompanion(icon.getContext('2d'),id,11,11,0);
 return icon.toDataURL();
}
export function presentGifts(ctx,gifts,x,y,t,width){
 if(gifts.friend)drawCompanion(ctx,gifts.friend.id,x+(x<33?22:-22),y-9,t);
 if(gifts.mark)drawCompanion(ctx,gifts.mark.id,x+(x>width-30?-16:16),y-28,t);
}
