// Evidence for the next lesson is independent of IRT evidence. A fresh, unaided
// success on another day can show progress even for a previously exposed skill.
export const schoolDay=(ms=Date.now())=>Math.floor((ms+9*3600000)/86400000);
export const isSupport=slot=>slot===0||slot===4;
const itemPattern=/^([a-z]{2}-[a-z-]+-[012]):([0-5])$/;

export function observeStudy(entry,row){
 if(row.source!=='early'||row.practice||row.event!=='answer'||typeof row.correct!=='boolean')return;
 const tick=row.tick??row.at;
 const solo=row.correct&&!row.assisted;
 const next={...entry.study,last:tick,attempts:(entry.study?.attempts||0)+1};
 if(solo)next.win=row.at;
 else next.miss=row.at;
 entry.study=next;
}

// Group by precise skill AND grade. A retry, a scaffold or solving the same
// item again never erases the need for a different problem on a later day.
export function checkins(table,today=schoolDay()){
 const groups=new Map();
 for(const [itemId,item] of Object.entries(table)){
  const match=itemPattern.exec(itemId);
  if(!match||!item?.study)continue;
  const [,key,s]=match;
  if(!groups.has(key))groups.set(key,{key,items:[]});
  const g=groups.get(key);
  g.items.push({slot:+s,...item.study});
  if(item.study.miss>(g.miss??-1)){g.miss=item.study.miss;g.slot=+s}
 }
 const out=[];
 for(const g of groups.values()){
  if(g.miss==null)continue;
  const due=schoolDay(g.miss)+1;
  const resolved=g.items.some(i=>i.slot!==g.slot&&!isSupport(i.slot)&&i.win!=null&&schoolDay(i.win)>=due);
  out.push({key:g.key,slot:g.slot,miss:g.miss,due,resolved,ready:!resolved&&due<=today});
 }
 return out.sort((a,b)=>Number(a.resolved)-Number(b.resolved)||a.miss-b.miss||a.key.localeCompare(b.key));
}

// At least two short adventures between repeats whenever the pool permits.
// In small pools leave enough options to choose by difficulty.
export function excludeRecent(items,table){
 if(items.length<3)return items;
 const used=items.filter(i=>table[i.itemId]?.study).sort((a,b)=>table[b.itemId].study.last-table[a.itemId].study.last);
 const remove=new Set(used.slice(0,Math.min(6,items.length-2)).map(i=>i.itemId));
 return items.filter(i=>!remove.has(i.itemId));
}
