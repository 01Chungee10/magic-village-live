// A draft can be resumed in either room. Keep answer IDs and printed option numbers intact.
export function choiceOrder(question, roundId = '') {
  const choices = question.choices ?? [];
  const indices = choices.map((_, index) => index);
  if (indices.length < 2 || question.problemImage || choices.every(text => /^[①②③④⑤]$/.test(text))) return indices;
  // An ascending or descending scale carries information about magnitude.
  const numbers = choices.map(value => /^(-?\d+(?:\.\d+)?)\s*([^\d\s]*)$/.exec(value.trim()));
  if (numbers.every(row => row && row[2] === numbers[0][2])) {
    const ascending = numbers.every((row,i) => !i || Number(row[1]) > Number(numbers[i-1][1]));
    const descending = numbers.every((row,i) => !i || Number(row[1]) < Number(numbers[i-1][1]));
    if (ascending || descending) return indices;
  }
  let seed = 2166136261;
  for (const character of String(roundId) + '/' + question.id) seed = Math.imul(seed ^ character.charCodeAt(0),16777619) >>> 0;
  for (let i = indices.length - 1; i > 0; i--) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i+1));
    [indices[i],indices[j]] = [indices[j],indices[i]];
  }
  return indices;
}
