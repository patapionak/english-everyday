// Content validation. Run from the repo root:
//   node scripts/validate.mjs
// Exits with code 1 if any error is found.
// Rules: docs/transcription.md, docs/plan.md.

import { readFileSync, existsSync } from 'node:fs';

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

const ACUTE = '́';
const VOWELS = 'аеёиоуыэюя';
const PRON_OK = new RegExp(`^[а-яё ${ACUTE}?!,.\\-]+$`);
const FUNCTION_WORDS = new Set([
  'э', 'эн', 'зэ', 'зи', 'ай', 'ю', 'юр', 'из', 'ар', 'эм',
  'кэн', 'ту', 'тэ', 'фор', 'фэр', 'эв', 'энд', 'эн', 'ор',
  'бат', 'ин', 'он', 'эт', 'ит', 'итс', 'айм', 'айд', 'ду',
  'даз', 'хи', 'ши', 'уи', 'зэй', 'май', 'хиз', 'ауэр',
  'сэм', 'фрэм', 'уил', 'вуд', 'шуд', 'зэтс'
]);
const LEVELS = new Set(['A1', 'A2']);
const TYPES = new Set(['word', 'phrase']);
const SPEAKERS = new Set(['me', 'them']);

function load(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    err(path, 'cannot read JSON: ' + e.message);
    return null;
  }
}

// Number of vowel groups (runs of vowel letters) in a word.
function vowelGroups(word) {
  const plain = word.replaceAll(ACUTE, '');
  let n = 0;
  let inRun = false;
  for (const ch of plain) {
    const v = VOWELS.includes(ch);
    if (v && !inRun) n++;
    inRun = v;
  }
  return n;
}

const marks = (w) =>
  [...w].filter((c) => c === ACUTE || c === 'ё').length;

function checkPron(where, obj, single) {
  const { ruPron, ipa } = obj;
  if (typeof ipa !== 'string' || !ipa.trim()) {
    err(where, 'empty ipa');
  } else if (!/^\/[^/]+\/$/.test(ipa)) {
    err(where, `ipa must be in slashes: ${ipa}`);
  }
  if (typeof ruPron !== 'string' || !ruPron.trim()) {
    err(where, 'empty ruPron');
    return;
  }
  const rp = ruPron.normalize('NFC');
  if (rp !== rp.toLowerCase()) err(where, 'ruPron must be lower-case');
  if (!PRON_OK.test(rp.toLowerCase())) {
    err(where, `ruPron has unexpected characters: «${ruPron}»`);
  }
  if (/[́]{2}/.test(rp)) err(where, 'double stress mark');
  if (new RegExp(`[^${VOWELS}]${ACUTE}`).test(rp) ||
      rp.startsWith(ACUTE)) {
    err(where, `stress mark not on a vowel: «${ruPron}»`);
  }
  const words = rp.split(/[\s,.?!]+/).filter(Boolean);
  let total = 0;
  for (const w of words) {
    const m = marks(w);
    total += m;
    const g = vowelGroups(w);
    if (m > 1) err(where, `«${w}» has ${m} stress marks`);
    if (g >= 2 && m === 0) err(where, `«${w}» needs a stress mark`);
    const bare = w.replaceAll(ACUTE, '');
    if (!single && m > 0 && g <= 1 && FUNCTION_WORDS.has(bare)) {
      warn(where, `«${bare}» is stressed; fine only if it is not ` +
        'a function word (eye/eat, not I/it)');
    }
    if (w.includes('ё') && w.includes(ACUTE)) {
      err(where, `«${w}»: ё is already stressed, remove the accent`);
    }
  }
  if (single && total === 0) {
    err(where, 'a single word must have a stress mark');
  }
  if (typeof ipa === 'string') {
    const ipaMarks = (ipa.match(/[ˈˌ]/g) || []).length;
    if (ipaMarks !== total) {
      err(where, `stress count differs: ipa ${ipaMarks}, ` +
        `ruPron ${total} («${ruPron}» ${ipa})`);
    }
  }
}

function req(where, obj, field) {
  if (typeof obj[field] !== 'string' || !obj[field].trim()) {
    err(where, `missing "${field}"`);
    return false;
  }
  return true;
}

const ids = new Map();
function checkId(where, id, file) {
  if (ids.has(id)) err(where, `duplicate id (also in ${ids.get(id)})`);
  ids.set(id, file);
}

const index = load('content/topics.json');
const sw = existsSync('sw.js') ? readFileSync('sw.js', 'utf8') : '';
let itemCount = 0;
let dlgCount = 0;
const summary = [];

for (const meta of index ? index.topics : []) {
  const path = 'content/' + meta.file;
  for (const f of ['id', 'title', 'icon', 'file']) {
    req('topics.json/' + meta.id, meta, f);
  }
  if (!sw.includes("'" + path + "'")) {
    err('sw.js', `${path} is not in the offline file list`);
  }
  if (!existsSync(path)) {
    err(path, 'file is missing');
    continue;
  }
  const t = load(path);
  if (!t) continue;
  if (t.id !== meta.id) err(path, `id "${t.id}" ≠ "${meta.id}"`);
  const items = t.items || [];
  const dialogues = t.dialogues || [];

  items.forEach((it, i) => {
    const where = `${meta.file} ${it.id || '#' + (i + 1)}`;
    if (!req(where, it, 'id')) return;
    checkId(where, it.id, meta.file);
    if (!it.id.startsWith(meta.id + '-')) {
      err(where, `id should start with "${meta.id}-"`);
    }
    if (!TYPES.has(it.type)) err(where, `bad type "${it.type}"`);
    if (!LEVELS.has(it.level)) err(where, `bad level "${it.level}"`);
    for (const f of ['en', 'ru', 'ipa', 'ruPron']) req(where, it, f);
    if (it.type === 'phrase' && !SPEAKERS.has(it.speaker)) {
      err(where, 'phrase needs speaker "me" or "them"');
    }
    if (it.alt && !Array.isArray(it.alt)) err(where, 'alt must be a list');
    for (const a of it.alt || []) {
      if (!a.en) err(where, 'alt entry without "en"');
    }
    const single = it.type === 'word' && !/\s/.test(it.en.trim());
    checkPron(where, it, single);
  });

  dialogues.forEach((d, i) => {
    const where = `${meta.file} ${d.id || 'dialogue #' + (i + 1)}`;
    if (!req(where, d, 'id') || !req(where, d, 'title')) return;
    checkId(where, d.id, meta.file);
    if (!d.roles || !d.roles.me || !d.roles.them) {
      err(where, 'roles.me and roles.them are required');
    }
    const lines = d.lines || [];
    if (lines.length < 6 || lines.length > 10) {
      warn(where, `${lines.length} lines (target 6–10)`);
    }
    lines.forEach((l, j) => {
      const lw = `${where} line ${j + 1}`;
      if (!SPEAKERS.has(l.role)) err(lw, `bad role "${l.role}"`);
      for (const f of ['en', 'ru', 'ipa', 'ruPron']) req(lw, l, f);
      checkPron(lw, l, false);
    });
  });

  const words = items.filter((x) => x.type === 'word').length;
  const phrases = items.length - words;
  if (items.length && (items.length < 40 || items.length > 60)) {
    warn(meta.file, `${items.length} items (target 40–60)`);
  }
  if (items.length && (dialogues.length < 2 || dialogues.length > 3)) {
    warn(meta.file, `${dialogues.length} dialogues (target 2–3)`);
  }
  if (!items.length) warn(meta.file, 'no content yet');
  itemCount += items.length;
  dlgCount += dialogues.length;
  summary.push(`  ${meta.id.padEnd(14)} ${String(words).padStart(3)} ` +
    `words ${String(phrases).padStart(3)} phrases ` +
    `${dialogues.length} dialogues`);
}

console.log('Topics:');
console.log(summary.join('\n'));
console.log(`Total: ${itemCount} items, ${dlgCount} dialogues\n`);
if (warnings.length) {
  console.log(`Warnings (${warnings.length}):`);
  for (const w of warnings) console.log('  ! ' + w);
  console.log('');
}
if (errors.length) {
  console.log(`Errors (${errors.length}):`);
  for (const e of errors) console.log('  ✗ ' + e);
  process.exit(1);
}
console.log('✓ All checks passed.');
