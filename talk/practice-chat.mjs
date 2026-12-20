// A small, fully voiced warm-up for unpaired devices. Only authored lines
// can reach the audio player. No transcripts or generated speech are cached.
const subjects={
 dinosaur:{
  where:'Right by those spotted eggs! Shall we wave hello?',
  words:'dinosaur t_rex triceratops stegosaurus fossil jungle roar egg forest',
  change:'How about meeting a little dinosaur instead?',
  short:'A dinosaur!',full:'I see a dinosaur!',
  model:'Say it with me. A dinosaur!',
  start:'A tiny dinosaur just hatched! Shall we wave hello?',
  yes:"Let's wave!",
  next:'It wiggles its tail! What could we play with?',
  answer:'I like the green dinosaur. Can you see its little tail?',
  color:"It's green, with purple spots on the eggs. Shall we wave?"
 },
 kite:{
  where:'Up there over the grass! Want to hold the string?',
  words:'kite star wind string meadow',
  change:'How about flying a kite instead?',
  short:'A kite!',full:"Let's fly a kite!",
  model:'Say it with me. A kite!',
  start:'That red star is a kite! Shall we fly it?',
  yes:"Let's fly it!",
  next:"Up it goes! What's floating above it?",
  answer:'I like flying kites. Want to fly this one with me?',
  color:"It's red, like a strawberry! Shall we fly it?"
 },
 balloon:{
  where:'Just above the clouds! Want a ride?',
  words:'balloon cloud sky airplane ride space moon rocket',
  change:'How about a balloon ride instead?',
  short:'A balloon!',full:'I see a balloon!',
  model:'Say it with me. A balloon!',
  start:'Look at that big yellow balloon! Want a ride?',
  yes:"Let's go!",
  next:'I see a beach below us! What could we eat there?',
  answer:"I'd love a balloon ride. Will you come too?",
  color:"It's bright yellow, like the sun! Want a ride?"
 },
 picnic:{
  where:'Right by our picnic basket! Want a cone?',
  words:'picnic ice_cream strawberry snack hungry eat beach basket chocolate banana vanilla fruit lunch cake apple',
  change:'How about some ice cream instead?',
  short:'Ice cream!',full:"I'd like some ice cream.",
  model:'Say it with me. Ice cream!',
  start:'Two strawberry cones! Want to share?',
  yes:'Yes, please!',
  next:"Something's peeking out of our basket! What could it be?",
  answer:'Strawberry is my favorite flavor. Want some?',
  color:"It's pink! Would you like a cone?"
 }
};
const order=Object.keys(subjects);
const topics=new Map(order.flatMap(id=>subjects[id].words.split(' ').map(word=>[word,id])));
const extras={
 bye:'That was fun! See you next time!',
 hint:'Try one word with me.',
 yes:'Yes!',no:'No, thanks.',hello:'Hello!',
 agree:'You can say yes!',
 decline:'You can say no, thanks.',
 greet:'Hello! Can you say hello?'
};
export const lines=Object.freeze([...new Set([
 ...Object.values(subjects).flatMap(({words,...talk})=>Object.values(talk)),
 ...Object.values(extras)
])]);

// The next picture is a suggestion, never a lock. A recognized topic can
// interrupt any beat, and the learner can leave or ask for help at any time.
export function rehearsal(previous,reply,variant=0,level='short'){
 const first=order[Math.abs(variant|0)%order.length];
 const at=previous?.art||first;
 const next=order[(order.indexOf(at)+1)%order.length];
 const say=(art,line,example,phase=0,coaching=false,end=false)=>({line,example,art,coaching,end,phase});
 const open=id=>say(id,subjects[id].start,level==='short'?extras.yes:subjects[id].yes);
 if(!previous||!reply)return open(first);
 if(previous.end||reply.act==='repeat')return previous;
 const {act,language,ids=[]}=reply;
 const phase=previous.phase||0;
 const choices=ids.map(word=>topics.get(word)).filter(Boolean);
 const topic=choices.find(id=>id!==at)||choices[0];
 const sample=id=>subjects[id][level==='full'?'full':'short'];
 if(act==='bye')return say(at,extras.bye,'',phase,false,true);
 const coach=(line,example)=>say(at,line,example,phase,true);
 if(language!=='en'||['unsure','help','unknown'].includes(act)){
  if(act==='decline')return coach(extras.decline,extras.no);
  if(topic){
   const t=subjects[topic];
   return coach(previous.coaching?t.short:t.model,previous.coaching?t.short:sample(topic));
  }
  if(act==='agree')return coach(extras.agree,extras.yes);
  if(act==='greet')return coach(extras.greet,extras.hello);
  const example=phase?subjects[next].short:extras.yes;
  return coach(previous.coaching?example:extras.hint,example);
 }
 if(act==='decline'){
  const other=topic===next?order[(order.indexOf(next)+1)%order.length]:next;
  return say(other,subjects[other].change,extras.yes);
 }
 const id=topic||at;
 const t=subjects[id];
 if(act==='ask'){
  if(topic&&ids.includes('want')&&!ids.includes('where'))return open(topic);
  const answer=ids.includes('where')?t.where:ids.includes('color')?t.color:t.answer;
  return say(id,answer,extras.yes);
 }
 if(topic&&topic!==at)return open(topic);
 if(act==='greet')return open(at);
 if(phase)return open(next);
 return say(at,subjects[at].next,sample(next),1);
}
