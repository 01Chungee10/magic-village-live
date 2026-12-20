import {settings} from '../supabase/functions/talk-story/scenes.mjs?v=74';
import {read,write} from '../platform/learner.js';
const names=Object.keys(settings);
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<1e8?n:0;
const key=who=>'harbor-conversation-v1:'+who;
export function historyFor(who){
 const data=read(key(who));
 return {plays:Object.fromEntries(names.map(id=>[id,count(data?.plays?.[id])])),
  streak:Math.min(2,count(data?.streak)),support:Math.min(2,count(data?.support)),practice:count(data?.practice),questions:count(data?.questions)};
}
export function recommend(who,log=historyFor(who),day=new Date()){
 const start=(day.getDate()+(who==='tae'?0:2))%names.length;
 const list=names.slice(start).concat(names.slice(0,start));
 list.sort((a,b)=>log.plays[a]-log.plays[b]);
 return {scene:list[0],level:(who==='tae'&&log.support<2)||log.streak>=2?'full':'short'};
}
export function finishStory(who,scene,own,asked,total){
 const log=historyFor(who);
 log.plays[scene]++;
 log.practice+=own;
 log.questions+=asked;
 log.support=own<=1?Math.min(2,log.support+1):0;
 log.streak=own>=total-1?Math.min(2,log.streak+1):0;
 return write(key(who),log);
}
