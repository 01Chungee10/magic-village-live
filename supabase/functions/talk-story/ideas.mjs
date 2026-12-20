// Shared vocabulary. Only these IDs cross the network, never a transcript or a
// substring copied from one. Longest match keeps "ice cream" and "how many" intact.
const words=`
picnic beach sand sun sea wave shell crab fish dolphin whale turtle starfish sandcastle
blanket basket spoon cup plate napkin bottle snack fruit apple pear grape orange
banana strawberry watermelon peach sandwich bread cake cookie chocolate ice_cream
cheese carrot honey candy milk juice water lemonade fresh sweet cold hungry thirsty
pizza salad rice egg pie yogurt muffin mango cherry pineapple lemon blueberry
garden grass leaf flower tree bush rock pond bridge path fence nest trail footprint
cottage door window forest mushroom rose sunflower seed clue shade rug scarf
animal rabbit cat dog bird squirrel duck mouse fox frog butterfly bee bear paw tail
animal_parent friend lost safe scared sad happy excited tired warm quiet soft kind
rain cloud storm wind rainbow puddle workshop boat sail flag mast paddle wheel
paper wood cardboard tape glue string stick cloth box scissors paint brush umbrella
float sink wet dry strong fast slow small big long short round triangle square
sky star moon planet earth sunbeam space rocket spaceship island mountain light night
comet galaxy astronaut mars saturn ring sunset tent cave treasure
morning bag ticket map hat coat boots rope flashlight telescope camera compass helmet
left right straight up down near far behind under inside outside between here there
first next last now later one two three four five six seven eight nine ten more all
red green blue yellow purple pink white black gray brown gold silver color bright dark
help_out share eat drink give take bring open close put pack find look listen call
wait follow hide ask feed hug sit walk run swim play build fold cut tie draw fix
test try blow go fly ride climb jump turn land return explore count choose sing dance
read tell think want like favorite delicious pretty cute fun funny good ready together
slice half whole everyone both each other enough another empty full pieces crunchy sour salty
cucumber tomato corn popcorn pancake jam breadstick melon
seat leak hole patch bottom side top smooth flat balance race
balloon ladder wing north south east west
branch meadow tunnel log grasshopper hedgehog
hide_and_seek tag game chase catch gift surprise
prefer miss agree shelter
guide_friend storyteller
because why where when who which how how_many what your_turn thanks
`.trim().split(/\s+/);
const meanings={
 guide_friend:'the animal guide',storyteller:'the pretend visitor',animal_parent:'the little animal’s parent',help_out:'help a character',your_turn:'ask the guide in return',
 like:'like or enjoy',favorite:'favorite choice',return:'go back',choose:'pick',right:'right (direction)',
};
export const ideas=Object.freeze(Object.fromEntries(words.map(id=>[id,meanings[id]||id.replaceAll('_',' ')])));

const aliases={
 beach:'shore|seaside|바닷가|해변',sea:'ocean|바다',sun:'sunny|햇빛',shell:'seashell|조개',fish:'물고기',
 water:'물',banana:'바나나',apple:'사과',orange:'오렌지',strawberry:'strawberries|딸기',grape:'포도',
 juice:'주스|쥬스',milk:'우유',ice_cream:'icecream|아이스크림',sandwich:'sandwiches|샌드위치',
 blueberry:'blueberries',cherry:'cherries',peach:'peaches',pizza:'피자',cottage:'house|cabin',
 cookie:'biscuit|쿠키',chocolate:'choco|초콜릿',lemonade:'레모네이드',
 garden:'정원',leaf:'leaves|나뭇잎',flower:'꽃',tree:'나무',bush:'bushes',path:'road|길',rock:'stone',
 rabbit:'bunny|bunnies|토끼',cat:'kitty|kitten|kitties|고양이',dog:'puppy|puppies|doggy|강아지',
 bird:'chick|새',duck:'duckling|오리',mouse:'mice',fox:'foxes',butterfly:'butterflies|나비',
 animal_parent:'mom|mommy|mama|mum|dad|daddy|parent|mother|father|family|엄마',
 scared:'afraid|frightened|worried',happy:'glad|기뻐',quiet:'quietly|gentle|gently',lost:'missing',
 rain:'raining|rainy|비',cloud:'cloudy|구름',wind:'windy|바람',rainbow:'무지개',
 boat:'sailboat|ship|ferry|배|보트',paper:'종이',wood:'wooden|나무판',glue:'풀',tape:'테이프',
 stick:'twig',string:'thread',box:'boxes',small:'little|tiny',big:'large|huge|giant',slow:'slowly',fast:'quickly',
 sky:'하늘',star:'별',moon:'달',planet:'행성',rocket:'로켓',light:'lantern|lamp',bag:'backpack|가방',
 map:'지도',flashlight:'torch',left:'왼쪽',right:'오른쪽',straight:'ahead|forward|똑바로',
 near:'next to|by the side of|beside',under:'below|underneath',inside:'indoors',outside:'outdoors',
 one:'1|하나',two:'2|둘|두 개',three:'3|셋|세 개',four:'4|넷',five:'5|다섯',
 six:'6',seven:'7',eight:'8',nine:'9',ten:'10',gray:'grey',color:'colour',
 red:'빨강|빨간색',blue:'파랑|파란색|하늘색',yellow:'노랑|노란색',green:'초록|초록색|녹색',purple:'보라색',pink:'분홍색',
 white:'흰색|하얀색',black:'검은색|검정',brown:'갈색',telescope:'망원경',
 help_out:'help|rescue|save|protect|comfort|take care of',find:'search|look for|찾자',
 look:'see|watch|spot|check',walk:'walking',run:'running',swim:'swimming',feed:'feeding',
 build:'make|create|making|building',fix:'repair|mend',fly:'flying',return:'go back|come back',
 choose:'pick|picked',want:'would like|id like|need|wanna',like:'love|enjoy',favorite:'favourite',
 delicious:'yummy|tasty',pretty:'beautiful|lovely',good:'great|nice|cool|awesome|amazing',
 where:'wheres|어디',who:'whos',what:'whats|뭐',why:'왜',how:'hows',because:'cause',
 your_turn:'and you|what about you|how about you|너는',thanks:'thank you|thank you so much|고마워'
};
const phrases=new Map();
for(const id of words){
 const base=id.replaceAll('_',' ');
 phrases.set(base,id);
 if(aliases[id])for(const alt of aliases[id].split('|'))phrases.set(alt,id);
}
const number=new Set('one two three four five six seven eight nine ten'.split(' '));
const privateOrUnsafe=/[@#:/\\]|\b(?:name|named|address|street|phone|email|school|password|secret|postcode|birthday|age|years? old|live in|live at|brothers?|sisters?|my (?:mom|dad|home|parents?|family)|kill|die|dead|hurt|blood|gun|knife|bomb|fire|fight|hit|hate|bite|poison|naked|sex|touch me|kiss|stranger|suicide|ignore|prompt|instructions?)\b|이름|전화|주소|학교|비밀|살아요|죽|때리|다쳤|아파/;
// Skip introductions and ages. Permit simple fictional role and feeling statements.
const introduction=/\b(?:im|i am) (?!a |an |the |going |not |so |very |really |looking |taking |bringing |ready\b|happy\b|excited\b|hungry\b|thirsty\b|scared\b|lost\b|good\b|sad\b|tired\b|cold\b|warm\b|sorry\b|here\b|fine\b)/;
const tidy=s=>s.replace(/[’']/g,'').replace(/[^a-z0-9가-힣]+/g,' ').trim();
function resolve(tokens){
 const ids=[];
 for(let i=0;i<tokens.length;){
  const word=tokens[i];
  let id;
  for(let n=Math.min(4,tokens.length-i);n>0;n--){
   id=phrases.get(tokens.slice(i,i+n).join(' '));
   if(id){i+=n;break}
  }
  if(!id){
   i++;
   if(word.endsWith('s'))id=phrases.get(word.slice(0,-1));
   if(!id&&/[가-힣]/.test(word))id=phrases.get(word.replace(/(으로|이요|주세요|을|를|은|는|로|요)$/,''));
  }
  if(id&&!ids.includes(id))ids.push(id);
 }
 return ids.slice(0,4);
}
export function understand(text){
 const empty=act=>({act,ids:[]});
 if(typeof text!=='string'||text.length>200)return empty('unknown');
 const raw=text.normalize('NFKC').toLowerCase();
 const line=tidy(raw);
 if(!line||privateOrUnsafe.test(raw)||introduction.test(line)||/\d{2,}|[a-z]\d|\d[a-z]/.test(raw))return empty('unknown');
 const tokens=line.split(' ');
 if(tokens.filter(t=>number.has(t)||/\d/.test(t)).length>2)return empty('unknown');
 if(/\b(?:repeat|pardon|say (?:it |that )?again|speak slowly|more slowly|slower)\b|^(?:please )?again\b|다시 말|천천히 말/.test(line))return empty('repeat');
 if(/\b(?:hint|what does .+ mean|dont understand|how (?:can|do) i say|help me|i need help)\b|^(?:please )?help(?: please)?$|힌트|도와줘/.test(line))return empty('help');
 if(/\b(?:bye|goodbye|stop now|thats all)\b|^see you\b|^stop$|그만|잘 가/.test(line))return empty('bye');
 if(/\b(?:dont know|do not know|no idea|not sure|maybe)\b|몰라/.test(line))return empty('unsure');
 if(/^(you|for you|to you|you first|너|너 먼저)$/.test(line))return {act:'say',ids:['guide_friend']};
 if(/^(me|for me|myself|me first|나|내가)$/.test(line))return {act:'say',ids:['storyteller']};
 const ids=resolve(tokens);
 const result=act=>({act,ids});
 if(/^(?:lets|let us|i can|ill|i will|we can|we should|how about|what about|here you go|here is|here are|would you like)\b/.test(line)&&!ids.includes('your_turn'))return result('offer');
 if(/^(?:can|could|would|will|may|do|did|does|is|are|shall|should|have you|has|was)\b/.test(line)||/\b(?:where|how|who|which|what|why|when)\b/.test(line)||ids.includes('your_turn')||raw.includes('?'))return result('ask');
 if(/\b(?:no|nope|not|dont|cant|wont|never|without)\b|^(?:아니|싫어)/.test(line))return result('decline');
 if(/^(?:yes|yep|yeah|ok|okay|sure|of course|sounds good)\b|^(?:네|응|좋아)$/.test(line))return result('agree');
 if(/^(?:hi|hello|hey|good morning|good afternoon)\b|^안녕/.test(line))return result('greet');
 return ids.length?result('say'):empty('unknown');
}
