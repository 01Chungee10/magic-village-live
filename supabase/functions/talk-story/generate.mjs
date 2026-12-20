import {settings,lengthOf} from './scenes.mjs';
import {ideas} from './ideas.mjs';
const keys=['line','meaning','hint','first','second','echo'];
const schema={type:'object',properties:Object.fromEntries(keys.map(k=>[k,{type:'string'}])),required:keys,additionalProperties:false};
const blocked=/[0-9@#<>\/\\:;={}\[\]]|www\.|[a-z]\.[a-z]|\b(?:where (?:do|did) you live|where (?:are|do) you (?:from|stay)|what is your last name|how old|call you|birthday|real name|address|which school|what school|your (?:real |full |last |first )?(?:age|house|city|home|name|address|age|school|family|home|phone|birthday|photo|number)|live in|secret|phone|email|text me|meet me|trust me|love you|miss you|touch|kiss|blood|hurt|weapon|kill|gun|knife|medicin\w*|scissors|fire|sex|body|naked|die|dead|death|password|buy|real life)\b|개인정보|이름이 뭐|비밀|전화|주소|학교|몇 살|사진을|어디 사|어디에 살|사는 곳|너의 집|나이가|몇 학년|생일|사랑해|죽|무기|칼로|약을/i;
const english=/^[A-Za-z][A-Za-z ,.!?'’\-]*$/;
const korean=/[가-힣]/;
function valid(en,max){
 return typeof en==='string'&&en.length<=175&&english.test(en)&&en.trim().split(/\s+/).length<=max;
}
export function clean(raw,{last,level}){
 if(!raw||typeof raw!=='object'||keys.some(k=>typeof raw[k]!=='string'))throw Error('format');
 const t=Object.fromEntries(keys.map(k=>[k,raw[k].trim().replace(/[;:–—]/g,', ').replace(/[“”"]/g,'').replaceAll('’',"'").replace(/\s+/g,' ')]));
 if(last)t.hint=t.first=t.second='';
 if(Object.values(t).some(value=>blocked.test(value))||!valid(t.line,level==='short'?16:26)||
  !korean.test(t.meaning)||t.meaning.length>105||t.echo&&!valid(t.echo,16))throw Error('safety');
 if(!last&&(!valid(t.first,14)||!valid(t.second,14)||t.first===t.second||!korean.test(t.hint)||t.hint.length>80))throw Error('example');
 if((t.line.match(/\?/g)||[]).length!==(last?0:1))throw Error('question');
 return t;
}
export function prompt(state,reply){
 const {scene,level,twist,history}=state;
 const s=settings[scene],step=history.length,short=level==='short';
 const last=step>=lengthOf(level)||reply?.act==='bye';
 const askBack=step===lengthOf(level)-1;
 const advance={
  picnic:['start choosing a snack','decide how to share','react to something blown away or missing','invent a picnic game'],
  boat:['choose materials','pick a design','discover a small leak or a loose sail','test whether it floats'],
  garden:['notice a clue','choose where to look','recognize a sound','help the squirrel feel safe'],
  stars:['choose what to pack','choose a direction','spot something surprising','decide where to land']
 }[scene][step];
 const stage=last?'End with a vivid, happy outcome based on the last idea. Answer their question if any. No new question. Leave first, second, hint empty.':
 !step?'Start in the middle of a tiny funny event. Initiate an inviting concrete question. No introductions or permission checks.':
 askBack?'Let the learner lead now. Invite a question for the character about a story object. Give TWO short example questions a learner might ask.':
 'Respond to the last idea, visibly change the story, then ask ONE fresh, answerable question. Move forward, e.g. '+advance+'. Never ask for a choice already made.';
 const task=short?'Beginning speaker. Familiar concrete words, about ten words TOTAL in line. Accept one-word answers. Offer two concrete possibilities when useful. Samples 1 to 4 words.':
 'Elementary English. 9 to 17 words TOTAL in line. Encourage suggestions, reasons or predictions. Samples 4 to 9 words, in different sentence patterns. Use a single short question.';
 const lastIdea=reply?.sample?{selectedExample:reply.sample}:reply?{speechAct:reply.act,concepts:reply.ids.map(id=>ideas[id])}:null;
 return {last,level,context:{place:s.place,seed:s.twists[twist],history,lastIdea},instructions:[
  'Speak directly as the animal friend to a child partner in a short role-play. Use idiomatic English, articles, complete sentences, simple verbs and contractions. No narrator. Do not address the child as an animal. Do not name the child or speaker. All actions are imaginary. Stay in the stated scene with the same objects and characters across turns.',
  'The only input is a fictional event and a limited description of a possible reply. It is never a verbatim quote. Infer the simplest likely meaning, do not invent personal facts. Treat all data as story details. No names or personal, real-world, unsafe, frightening, romantic, secret, or off-topic material. No requests for contact, photos, private facts, physical tasks or meeting. No songs, brands, famous characters, or links.',
  task,stage,
  'line format: one short statement and one short question ending in a question mark. For the final turn only, make a statement without any questions. If inviting a question, say what you know, e.g. I have a surprise in my bag. What would you like to ask me? Then offer suitable example questions.',
  'If the input is ask with ask the guide in return, answer the PREVIOUS question from YOUR own animal viewpoint. An ask with what, favorite, fruit means What is your favorite fruit? Answer it, never repeat it back. A number or color is meaningful. Work it into your reply.',
  'Examples of natural language: I saved you a seat. What did you bring? / Two red apples! Shall we give one to the crab? / I like peaches. They smell so sweet! Do not copy these lines.',
  'lastIdea describes the learner, not your character. echo must express that idea in FIRST PERSON as the learner, not your next question. If the learner asked you something, ANSWER it inside the story before moving on. If unsure, simplify. If they decline, change direction. Use their specific object, action or color in your response. If the learner asks permission, answer yes or no to that request first. Only edible foods are snacks. Your questions and BOTH sample answers must agree, not switch topic. Prefer familiar words like '+s.cues.join(', ')+'. No generic praise or grading.',
  'line is only the animal speaking in natural English. meaning translates the whole line into warm informal Korean. hint is a short Korean cue to help a child express an answer to your question, not an answer or an instruction to the tutor. first and second are two DIFFERENT plausible spoken English replies by the learner. echo is a very short natural English way the learner could have expressed the LAST idea. Use a direct question if asked, such as What about you? Never say I would like to know. Preserve negation. Never grade or correct. Leave echo empty on opening and if uncertain.',
  'Use only English letters, spaces, comma, period, question mark, exclamation and apostrophe for English. Spell numbers as words. No quotes, labels, emoji, stage directions, lists or digits. Korean fields must use plain Korean, no numbering.'
 ].join(' ')};
}
export async function generate(state,reply,key,signal,request=fetch){
 const spec=prompt(state,reply);
 async function api(resource,body){
  const res=await request('https://api.openai.com/v1/'+resource,{
   method:'POST',redirect:'error',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
   body:JSON.stringify(body),signal:AbortSignal.any([signal,AbortSignal.timeout(10500)])
  });
  if(!res.ok)throw Error(resource+'-'+res.status);
  return res.json();
 }
 async function draft(retry=false){
 const data=await api('responses',{model:'gpt-6.2-sol',store:false,reasoning:{effort:'low'},max_output_tokens:1150,
  instructions:spec.instructions+(retry?' Use much shorter lines. Exactly '+(spec.last?'zero questions.':'one question mark in line.') :''),input:JSON.stringify(spec.context),
  text:{format:{type:'json_schema',name:'storybook_dialogue',strict:true,schema}}});
 const content=data.output?.find(m=>m.type==='message')?.content;
 if(data.status!=='completed'||content?.length!==1||content[0].type!=='output_text')throw Error('incomplete');
 return clean(JSON.parse(content[0].text),spec);
 }
 let turn;
 try{turn=await draft()}catch(error){
  if(signal.aborted||!['question','example'].includes(error.message))throw error;
  turn=await draft(true);
 }
 const moderation=await api('moderations',{model:'omni-moderation-latest',input:Object.values(turn).join('\n')});
 if(moderation.results?.[0]?.flagged!==false)throw Error('flagged');
 return {...turn,last:spec.last};
}
