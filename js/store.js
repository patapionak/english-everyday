// Progress and settings, stored on the device (localStorage).

const KEY = 'eel.v1';

const DEFAULT_SETTINGS = {
  voice: 'us',        // 'us' | 'uk'
  rate: 'normal',     // 'normal' | 'slow'
  showIpa: true,
  showRuPron: true,
  theme: 'auto',      // 'auto' | 'light' | 'dark'
  fontSize: 'm',      // 'm' | 'l' | 'xl'
  listRu: true,       // topic list: show translation
  listPron: true,     // topic list: show transcription
  dlgRu: true,        // dialogues: show translation
  cardDir: 'f',       // flashcards: 'f' en→ru, 'r' ru→en
  hideInstall: false
};

function fresh() {
  return { cards: {}, days: [], settings: { ...DEFAULT_SETTINGS } };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const s = JSON.parse(raw);
    return {
      cards: s.cards || {},
      days: s.days || [],
      settings: { ...DEFAULT_SETTINGS, ...(s.settings || {}) }
    };
  } catch (e) {
    return fresh();
  }
}

let state = load();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    // Storage full or blocked: keep working in memory.
  }
}

// Ask the browser not to evict our data.
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}

export function today(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return today(new Date(y, m - 1, d + n));
}

export const settings = () => state.settings;

export function setSetting(key, value) {
  state.settings[key] = value;
  save();
}

export const getCard = (key) => state.cards[key];
export const allCards = () => state.cards;

export function setCard(key, card) {
  state.cards[key] = card;
  markActive();
}

export function markActive() {
  const t = today();
  if (state.days[state.days.length - 1] !== t) {
    state.days.push(t);
    if (state.days.length > 400) state.days.shift();
  }
  save();
}

export function streak() {
  const days = new Set(state.days);
  let d = today();
  if (!days.has(d)) d = addDays(d, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export const activeDays = () => state.days.length;

export function resetProgress() {
  state.cards = {};
  state.days = [];
  save();
}
