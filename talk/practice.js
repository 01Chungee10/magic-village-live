// Recognize familiar English locally. Never echo the child's words back into HTML,
// send them through the network, or score them as a pronunciation assessment.
const normalize=text=>text.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export function interpret(question,text){
 const phrase=normalize(text);
 if(!phrase)return 'retry';
 if(/\b(repeat|again|pardon|slower|slowly)\b/.test(phrase))return 'repeat';
 if(/\b(help|mean|meaning|understand|hint)\b/.test(phrase))return 'hint';
 const contains=key=>(' '+phrase+' ').includes(' '+key+' ');
 if(['spoon','topping','map'].includes(question.id)){
  const yes=['yes','sure','yeah'].some(contains);
  const no=['no','nope','not','dont','without','already','have one','got one','just ice cream'].some(contains);
  if(no&&yes)return 'retry';
  if(no)return 1;
  if(yes)return 0;
 }else if(/\b(no|not|dont|never|isnt|didnt|without)\b/.test(phrase))return 'retry';
 const hits=question.answers.map(a=>a.keywords.split('|').some(contains));
 if(hits[0]===hits[1])return 'retry';
 return hits[0]?0:1;
}
export const routeKey=(scene,level,path)=>[scene,level,path.join('')].join('-');
export function practiceKey(who){return 'magic-harbor-talk-v1:'+who}
export function readBook(raw){
 const safe={};
 for(const scene of ['cream','boat','lost']){
  const n=raw?.[scene];
  safe[scene]=Number.isSafeInteger(n)&&n>0?n:0;
 }
 return safe;
}
