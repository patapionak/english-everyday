// Small DOM helpers shared by all screens.

import { settings } from './store.js';

// h('div.cls', {attr}, child, child...)
export function h(tag, attrs, ...children) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node ||
      Array.isArray(attrs))) {
    children.unshift(attrs);
    attrs = null;
  }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, children);
  return el;
}

export function add(el, ...children) {
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : String(c));
  }
}

let toastTimer = null;
export function toast(msg, ms = 2600) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

// Confirmation dialog in Russian (native confirm() buttons
// follow the phone's language, which may be English).
export function confirmDialog(title, text, okLabel, danger = true) {
  return new Promise((resolve) => {
    const close = (v) => {
      back.remove();
      resolve(v);
    };
    const back = h('div.modal-back', { onclick: (e) => {
      if (e.target === back) close(false);
    } },
    h('div.modal', { role: 'dialog', 'aria-modal': 'true' },
      h('h2', { text: title }),
      h('p', { text: text }),
      h('div.stack',
        h('button.btn.wide' + (danger ? '.danger' : '.primary'),
          { onclick: () => close(true) }, okLabel),
        h('button.btn.wide', { onclick: () => close(false) },
          'Отмена'))));
    document.body.append(back);
  });
}

// "pharmacy / chemist's (брит.)"
export function altText(item) {
  if (!item.alt || !item.alt.length) return '';
  return item.alt
    .map((a) => ' / ' + a.en + (a.tag ? ' (' + a.tag + ')' : ''))
    .join('');
}

// IPA + Russian transcription, respecting settings.
export function pron(obj, force = false) {
  const s = settings();
  const parts = [];
  if (s.showIpa || force === 'all') {
    parts.push(h('span.ipa', { text: obj.ipa }));
  }
  if (s.showRuPron || force === 'all' || !s.showIpa) {
    parts.push(h('span.rp', { text: '«' + obj.ruPron + '»' }));
  }
  return h('div.pron', parts);
}

export function speakerTag(item) {
  if (item.type !== 'phrase' || !item.speaker) return null;
  return item.speaker === 'me'
    ? h('span.tag.me', { text: 'Я говорю' })
    : h('span.tag.them', { text: 'Мне скажут' });
}

export function plural(n, one, few, many) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export const cardsWord = (n) =>
  n + ' ' + plural(n, 'карточка', 'карточки', 'карточек');

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function segmented(options, value, onChange) {
  const wrap = h('div.seg', { role: 'group' });
  for (const [val, label] of options) {
    const b = h('button', {
      type: 'button',
      'aria-pressed': String(val === value),
      onclick: () => {
        for (const x of wrap.children) {
          x.setAttribute('aria-pressed', String(x === b));
        }
        onChange(val);
      }
    }, label);
    wrap.append(b);
  }
  return wrap;
}

export function chipToggle(label, on, onChange) {
  const b = h('button.chip-toggle', {
    type: 'button',
    'aria-pressed': String(on),
    onclick: () => {
      const v = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(v));
      onChange(v);
    }
  }, label);
  return b;
}

export function applyTheme() {
  const t = settings().theme;
  const root = document.documentElement;
  if (t === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', t);
  const scale = FONT_SCALE[settings().fontSize] || 1;
  root.style.setProperty('--fs', String(scale));
}

export const FONT_SCALE = { m: 1, l: 1.15, xl: 1.3 };
