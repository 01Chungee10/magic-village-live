// The village entrance only needs the profile selection, not the scoring engine.
export const LEARNER_KEY='sparkle-learner-v1';
export const LEGACY_KEY='fairy-math-garden-v1';
export const LEARNERS={
 tae:{name:'태희',emoji:'🌸',defaultGrade:'G2',defaultStage:{math:4,korean:4,english:3,hanja:1},roundSize:5},
 se:{name:'세희',emoji:'🌙',defaultGrade:'K',defaultStage:{math:1,korean:1,english:1,hanja:1},roundSize:3}
};

let selected = 'tae';
export let storageAvailable = true;

export function setStorageAvailable(value) {
  storageAvailable = value;
}

export function read(key) {
  let raw;
  try { raw = localStorage.getItem(key); }
  catch { storageAvailable = false; return null; }
  try { return raw ? JSON.parse(raw) : null; }
  catch { return null; }
}

export function write(key, value) {
  // Only a successful full progress save clears an earlier storage failure.
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { storageAvailable = false; return false; }
}

export function validLearner(who) {
  if (!Object.hasOwn(LEARNERS, who)) throw new Error('아이를 선택해 주세요.');
  return who;
}

export function learner() {
  const shared = read(LEARNER_KEY);
  if (shared && Object.hasOwn(LEARNERS, shared.id)) {
    selected = shared.id;
  } else {
    const legacy = read(LEGACY_KEY);
    if (legacy && Object.hasOwn(LEARNERS, legacy.selected)) selected = legacy.selected;
  }
  return selected;
}

export function selectLearner(id) {
  selected = validLearner(id);
  write(LEARNER_KEY, { id });
}
