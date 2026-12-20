// A freshly invented object may have no entry in the local lexicon. The child
// can still name something the otter just said. Send positions, never text.
// Both ends reconstruct this small list from the same moderated, signed turn.
const ignore=new Set(('the a an and or then here there about just when who what how which where why your you yours mine '+
 'have has had they them his her with from that this their these those could would should can will shall want like '+
 'out for any next one are were was did does our let yes please try say tell yes no use might what know look now way '+
 'all really little over more take into see some too get comes will shall while need together think very').split(' '));
const tokens=s=>s.toLowerCase().match(/[a-z]{3,22}/g)||[];
function choices(turn){
 return [...new Set(tokens([turn.line,turn.example,turn.art].join(' ')).filter(t=>!ignore.has(t)))];
}
export function echoReply(text,input,turn){
 if(input.language!=='en'||!['say','ask','agree','decline','offer','unknown'].includes(input.act))return input;
 if(input.act==='unknown'&&!/^(?:(?:a|the|an) )?[a-z-]+[.!?]?$/i.test(text))return input;
 const words=choices(turn);
 const picks=[...new Set(tokens(text).map(w=>words.indexOf(w)).filter(i=>i>=0&&!input.ids.includes(words[i])))].slice(0,3);
 return picks.length?{...input,picks}:input;
}
export function selected(turn,picks){
 const list=choices(turn);
 if(!Array.isArray(picks)||picks.length<1||picks.length>3||new Set(picks).size!==picks.length||
    picks.some(n=>!Number.isInteger(n)||n<0||n>=list.length))return null;
 return picks.map(i=>list[i]);
}
