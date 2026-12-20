// Shared scenario seeds. Personalization is selected on-device. No learner
// names, ages, identifiers, dates or local records go into an AI request.
export const settings={
 picnic:{title:'바닷가 소풍',host:'포리',picture:'puffin',place:'a sunny beach picnic with a puffin',
  twists:['A crab puts the snacks in a funny order. Plan a snack for the crab.','A big shell becomes a pretend cafe. Make a new picnic menu.','The wind flips the blanket over. Rebuild the picnic together.'],
  cues:['apple','sandwich','share','juice','beach','crab','basket','blanket']},
 garden:{title:'정원에서 만난 친구',host:'송이',picture:'goat',place:'a flower garden with a goat and a little lost squirrel',
  twists:['Follow the tiny paw prints to reunite the squirrel with its family.','Help the squirrel use a flower to remember its path home.','A squirrel hears a soft sound near a tree. Find a cozy nest.'],
  cues:['rabbit','tree','duck','under','flower','look','bird','follow']},
 boat:{title:'빗방울 조선소',host:'다미',picture:'duck',place:'a toy boat workshop on a rainy afternoon with a duck',
  twists:['Build a paper boat for a mouse. It needs a seat.','A sail has a funny hole. Invent a colorful patch.','Choose a flag and take a tiny boat on a pretend puddle trip.'],
  cues:['paper','boat','blue','sail','big','fold','flag','wood']},
 stars:{title:'별빛 열기구 여행',host:'누리',picture:'seal',place:'a pretend balloon ride under a starry sky with a seal',
  twists:['A little star wants to get back to the moon. Pick a path.','A cloud hides a gold star. Use the map to find it.','Pack for a trip to an island in the sky. Look for places to land.'],
  cues:['moon','star','sky','map','fly','left','rocket','light']}
};
export const lengthOf=level=>level==='short'?3:5;
