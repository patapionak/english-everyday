// Loads learning content from content/*.json.

let topicsPromise = null;
const topicCache = new Map();

export function loadTopics() {
  if (!topicsPromise) {
    topicsPromise = fetchJson('content/topics.json')
      .then((d) => d.topics);
  }
  return topicsPromise;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url);
  return res.json();
}

export async function loadTopic(id) {
  if (topicCache.has(id)) return topicCache.get(id);
  const topics = await loadTopics();
  const meta = topics.find((t) => t.id === id);
  if (!meta) return null;
  const p = fetchJson('content/' + meta.file)
    .then((d) => ({
      ...meta,
      ...d,
      items: d.items || [],
      dialogues: d.dialogues || []
    }))
    .catch(() => ({ ...meta, items: [], dialogues: [] }));
  topicCache.set(id, p);
  return p;
}

export async function loadAll() {
  const topics = await loadTopics();
  return Promise.all(topics.map((t) => loadTopic(t.id)));
}

export async function itemsById() {
  const all = await loadAll();
  const map = new Map();
  for (const t of all) {
    for (const it of t.items) map.set(it.id, { ...it, topic: t.id });
  }
  return map;
}

// Lower-case, no accents (so ё→е, й→и), no punctuation.
export function normalize(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function search(query) {
  const q = normalize(query);
  if (q.length < 2) return [];
  const all = await loadAll();
  const out = [];
  for (const t of all) {
    const hits = t.items.filter((it) => {
      const hay = normalize(
        [it.en, it.ru, ...(it.alt || []).map((a) => a.en)].join(' ')
      );
      return hay.includes(q);
    });
    if (hits.length) out.push({ topic: t, items: hits });
  }
  return out;
}
