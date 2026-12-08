// Text-to-speech via the Web Speech API, with iOS workarounds:
// - speech must start inside a tap handler (we never autoplay
//   on page load);
// - voices load asynchronously and iOS may never fire
//   `voiceschanged`, so we also poll a few times;
// - we pick an English voice explicitly, with fallbacks.

import { settings } from './store.js';
import { toast } from './ui.js';

const synth = window.speechSynthesis;
export const supported = !!synth &&
  typeof window.SpeechSynthesisUtterance === 'function';

let voices = [];

// Novelty voices on Apple devices that sound odd for learning.
const NOVELTY = new Set([
  'albert', 'bad news', 'bahh', 'bells', 'boing', 'bubbles',
  'cellos', 'good news', 'jester', 'organ', 'superstar',
  'trinoids', 'whisper', 'wobble', 'zarvox', 'junior',
  'ralph', 'fred', 'kathy', 'grandma', 'grandpa', 'eddy',
  'flo', 'reed', 'rocko', 'sandy', 'shelley'
]);

const PREFERRED = {
  'en-US': ['samantha', 'ava', 'allison', 'susan', 'alex',
    'nicky', 'tom', 'google us english'],
  'en-GB': ['daniel', 'kate', 'serena', 'arthur', 'martha',
    'oliver', 'google uk english female',
    'google uk english male']
};

function refresh() {
  if (supported) voices = synth.getVoices() || [];
}

if (supported) {
  refresh();
  if ('onvoiceschanged' in synth) {
    synth.addEventListener('voiceschanged', refresh);
  }
  let tries = 0;
  const poll = setInterval(() => {
    refresh();
    if (voices.length || ++tries > 20) clearInterval(poll);
  }, 250);
}

const norm = (lang) => (lang || '').replace('_', '-').toLowerCase();

function baseName(v) {
  return v.name.toLowerCase().replace(/\s*\(.*\)\s*/, '').trim();
}

function rank(v, lang) {
  const name = baseName(v);
  const pref = PREFERRED[lang] || [];
  const i = pref.findIndex((p) => name.startsWith(p));
  let r = i === -1 ? 50 : i;
  if (/enhanced|premium|улучш/i.test(v.name)) r -= 20;
  if (!v.localService) r += 5;
  return r;
}

export function targetLang() {
  return settings().voice === 'uk' ? 'en-GB' : 'en-US';
}

export function pickVoice() {
  refresh();
  const lang = targetLang();
  const usable = voices.filter((v) => !NOVELTY.has(baseName(v)));
  const exact = usable.filter((v) => norm(v.lang) === norm(lang));
  const pool = exact.length
    ? exact
    : usable.filter((v) => norm(v.lang).startsWith('en'));
  if (!pool.length) return null;
  return pool.slice().sort((a, b) => rank(a, lang) - rank(b, lang))[0];
}

export function hasEnglishVoice() {
  refresh();
  return voices.some((v) => norm(v.lang).startsWith('en'));
}

let current = null;

// Speak English text. Returns a promise that resolves when done.
export function speak(text, opts = {}) {
  if (!supported) {
    toast('Озвучка не поддерживается в этом браузере');
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else {
      u.lang = targetLang();
    }
    u.rate = settings().rate === 'slow' ? 0.7 : 1;
    u.pitch = opts.pitch || 1;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (current === u) current = null;
      resolve();
    };
    u.onend = finish;
    u.onerror = finish;
    // Safety net: iOS sometimes never fires onend.
    const ms = 2500 + text.length * 160 / u.rate;
    setTimeout(finish, ms);
    if (synth.speaking || synth.pending) synth.cancel();
    if (synth.paused) synth.resume();
    current = u;
    synth.speak(u);
  });
}

export function stop() {
  if (supported) synth.cancel();
  current = null;
}

// A speaker button that plays `text` on tap.
export function speakButton(text, label = 'Прослушать') {
  const b = document.createElement('button');
  b.className = 'speak';
  b.type = 'button';
  b.textContent = '🔊';
  b.setAttribute('aria-label', label);
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    b.classList.add('playing');
    speak(text).then(() => b.classList.remove('playing'));
  });
  return b;
}
