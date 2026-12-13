import {loadCatalog} from './catalog.js';
import * as Progress from './progress.js';

async function fetchIndex(filename) {
  const response = await fetch(new URL('../games/' + filename, import.meta.url));
  if (!response.ok) throw new Error('문항 색인을 불러오지 못했어요.');
  return response.json();
}

// The compact index stores common metadata once. Only use positional IDs when
// the catalog's entire sequence matches the version used to build the index.
export async function expandIndex(packed, catalog) {
  const ids = catalog.filter(game => game.kind === 'quiz').flatMap(game => game.questionIds);
  if (!Array.isArray(packed?.stems) || !Array.isArray(packed.rows) ||
      packed.header?.count !== ids.length || packed.rows.length !== ids.length) {
    throw new Error('문항 색인의 길이를 확인해 주세요.');
  }
  const bytes = new TextEncoder().encode(JSON.stringify(ids));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  if (hash !== packed.idsHash) throw new Error('다른 버전의 문항 목록입니다.');

  const items = packed.rows.map(([index, b, family], i) => {
    const item = {...packed.stems[index], id: ids[i], b};
    if (family !== undefined) item.family = family;
    return item;
  });
  return {...packed.header, items};
}

export async function loadLearningData() {
  const [catalog, packed] = await Promise.all([
    loadCatalog(),
    globalThis.crypto?.subtle ? fetchIndex('irt-compact.json?v=53').catch(() => null) : null
  ]);
  Progress.configureCatalog(catalog);
  if (packed) {
    try {
      const bank = await expandIndex(packed, catalog);
      Progress.configureIrtBank(bank);
      return {catalog};
    } catch {
      // A partial deployment must never apply an item to the wrong question.
    }
  }
  try {
    Progress.configureIrtBank(await fetchIndex('irt-bank.json?v=concept-baskets-v47-20261108'));
    return {catalog};
  } catch (bankError) {
    return {catalog, bankError};
  }
}
