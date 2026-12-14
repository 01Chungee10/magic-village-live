// Keep each child's journey independent of the shared character selector.
const pending = new Map();
const owners = new WeakMap();
const integer = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi;
const day = n => integer(n, 0, 100000000);
const plain = value => value !== null && typeof value === 'object' &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value)) &&
  !['__proto__', 'constructor', 'prototype'].some(k => Object.hasOwn(value, k));

export function keyFor(who) {
  if (who !== 'tae' && who !== 'se') throw new TypeError('아이를 확인해 주세요.');
  return 'magic-village-festival-v1:' + who;
}

export function newJourney() {
  return {done: [], flags: [], lights: [], ending: 0, bloom: 0, runs: {}, reviews: {}, gallery: []};
}

function list(value, maxLength, min, max, unique = false) {
  if (!Array.isArray(value) || value.length > maxLength) return null;
  const out = [];
  for (const item of value) {
    if (!integer(item, min, max) || (unique && out.includes(item))) return null;
    out.push(item);
  }
  return out;
}

export function reviveRun(raw) {
  if (!plain(raw) || typeof raw.session !== 'string' ||
      !raw.session.trim() || raw.session.length > 160) return null;
  const picks = raw.pick instanceof Set ? [...raw.pick] : raw.pick;
  const pick = list(picks === undefined ? [] : picks, 6, 0, 5, true);
  const seq = list(raw.seq === undefined ? [] : raw.seq, 5, 0, 6);
  const order = list(raw.order === undefined ? [] : raw.order, 6, 0, 5, true);
  const evidence = list(raw.evidence === undefined ? [] : raw.evidence, 4, 0, 3);
  if (!pick || !seq || !order || !evidence) return null;
  for (const field of ['solved', 'hinted']) {
    if (raw[field] !== undefined && typeof raw[field] !== 'boolean') return null;
  }
  const shownAt = integer(raw.shownAt, 0, 8640000000000000) ? raw.shownAt : Date.now();
  return {
    pick: new Set(pick), seq, order, evidence, session: raw.session,
    water: integer(raw.water, 1, 3) ? raw.water : 1,
    light: raw.light === 1 ? 1 : 0,
    variant: raw.variant === 1 ? 1 : 0,
    tries: integer(raw.tries, 0, Number.MAX_SAFE_INTEGER) ? raw.tries : 0,
    hinted: raw.hinted === true, solved: raw.solved === true, shownAt,
    day: day(raw.day) ? raw.day : Math.floor((shownAt + 32400000) / 86400000),
    msg: typeof raw.msg === 'string' ? raw.msg.slice(0, 512) : '',
    tone: raw.tone === 'ok' || raw.tone === 'hint' ? raw.tone : '',
    predicted: integer(raw.predicted, 0, 2) ? raw.predicted : 0
  };
}

function flag(value) {
  return Array.isArray(value) && value.length === 6 ? list(value, 6, 0, 3) : null;
}

function journey(raw) {
  const result = newJourney();
  if (!plain(raw)) return result;
  result.flags = flag(raw.flags) || [];
  result.lights = list(raw.lights, 5, 1, 6) || [];
  if (integer(raw.ending, 0, 2)) result.ending = raw.ending;
  if (integer(raw.bloom, 0, 3)) result.bloom = raw.bloom;
  if (Array.isArray(raw.done)) {
    result.done = [...new Set(raw.done.filter(i => integer(i, 0, 5)))];
  }
  if (Array.isArray(raw.gallery)) {
    result.gallery = raw.gallery.map(flag).filter(Boolean).slice(-8);
  }
  // Never replay arbitrary saved keys into objects. Salvage each house separately.
  const runs = plain(raw.runs) ? raw.runs : {};
  const reviews = plain(raw.reviews) ? raw.reviews : {};
  for (let i = 0; i < 6; i++) {
    const run = Object.hasOwn(runs, i) && reviveRun(runs[i]);
    if (run) result.runs[i] = run;
    const entry = Object.hasOwn(reviews, i) && reviews[i];
    if (!plain(entry) || !day(entry.day) || !day(entry.due)) continue;
    result.reviews[i] = {
      day: entry.day, due: entry.due,
      level: integer(entry.level, 0, 3) ? entry.level : 0,
      variant: entry.variant === 1 ? 1 : 0, solo: entry.solo === true
    };
  }
  return result;
}

function normalize(who, raw) {
  const valid = plain(raw) && raw.v === 1 && Array.isArray(raw.journeys) &&
    (!Object.hasOwn(raw, 'who') || raw.who === who);
  return {
    v: 1, grade: valid && integer(raw.grade, 0, 2) ? raw.grade : who === 'tae' ? 2 : 0,
    journeys: [0, 1, 2].map(i => journey(valid ? raw.journeys[i] : null))
  };
}

export function loadBook(who) {
  const key = keyFor(who);
  let raw;
  try {
    raw = JSON.parse(pending.get(key) ?? globalThis.localStorage.getItem(key));
  } catch { /* First visit, unavailable storage, or invalid JSON. */ }
  const book = normalize(who, raw);
  owners.set(book, who);
  return book;
}

export function saveBook(who, book) {
  const key = keyFor(who);
  if (!plain(book) || book.v !== 1 || !Array.isArray(book.journeys) ||
      (owners.has(book) && owners.get(book) !== who) ||
      (Object.hasOwn(book, 'who') && book.who !== who)) {
    throw new TypeError('현재 아이의 축제 기록을 확인해 주세요.');
  }
  owners.set(book, who);
  const snapshot = JSON.stringify({who, ...normalize(who, book)},
    (_, value) => value instanceof Set ? [...value] : value);
  try {
    globalThis.localStorage.setItem(key, snapshot);
    pending.delete(key);
    return true;
  } catch {
    // Keep the most recent unsaved value instead of loading a stale disk copy.
    pending.set(key, snapshot);
    return false;
  }
}
