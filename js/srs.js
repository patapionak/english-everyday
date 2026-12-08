// Spaced repetition: a simplified SM-2.
// Grades: 0 = «Не знаю», 1 = «Трудно», 2 = «Знаю».

import { today, addDays, getCard, allCards } from './store.js';

export const SESSION_SIZE = 12;
export const LEARNED_DAYS = 7;

export const cardKey = (id, dir) => (dir === 'r' ? id + ':r' : id);

export function grade(card, g) {
  const c = card
    ? { ...card }
    : { ef: 2.5, int: 0, reps: 0, lapses: 0, due: null };
  const t = today();
  if (g === 0) {
    c.ef = Math.max(1.3, c.ef - 0.2);
    c.int = 0;
    c.reps = 0;
    c.lapses += 1;
    c.due = addDays(t, 1);
  } else if (g === 1) {
    c.ef = Math.max(1.3, c.ef - 0.15);
    c.int = c.reps === 0 ? 1 : Math.max(1, Math.round(c.int * 1.2));
    c.reps += 1;
    c.due = addDays(t, c.int);
  } else {
    if (c.reps === 0) c.int = 1;
    else if (c.reps === 1) c.int = 3;
    else c.int = Math.round(c.int * c.ef);
    c.reps += 1;
    c.due = addDays(t, c.int);
  }
  c.last = t;
  return c;
}

export const isLearned = (c) => !!c && c.int >= LEARNED_DAYS;
export const isDue = (c) => !!c && !!c.due && c.due <= today();

// Items of one topic: due cards first, then new ones.
export function buildSession(items, dir, size = SESSION_SIZE) {
  const due = [];
  const fresh = [];
  for (const item of items) {
    const c = getCard(cardKey(item.id, dir));
    if (!c) fresh.push(item);
    else if (isDue(c)) due.push({ item, due: c.due });
  }
  due.sort((a, b) => (a.due < b.due ? -1 : 1));
  const list = due.map((d) => d.item).concat(fresh);
  return list.slice(0, size).map((item) => ({ item, dir }));
}

// Due cards across all topics, both directions.
export function dueEntries(itemsById) {
  const out = [];
  const cards = allCards();
  for (const key of Object.keys(cards)) {
    if (!isDue(cards[key])) continue;
    const rev = key.endsWith(':r');
    const id = rev ? key.slice(0, -2) : key;
    const item = itemsById.get(id);
    if (item) {
      out.push({ item, dir: rev ? 'r' : 'f', due: cards[key].due });
    }
  }
  out.sort((a, b) => (a.due < b.due ? -1 : 1));
  return out;
}

export function topicStats(items) {
  let learned = 0;
  let seen = 0;
  for (const it of items) {
    const c = getCard(it.id);
    if (c) seen++;
    if (isLearned(c)) learned++;
  }
  return { learned, seen, total: items.length };
}
