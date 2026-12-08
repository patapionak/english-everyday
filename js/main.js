// Start-up and hash router.

import { h, applyTheme } from './ui.js';
import { stop } from './speech.js';
import home from './screens/home.js';
import topic from './screens/topic.js';
import cards from './screens/cards.js';
import quiz from './screens/quiz.js';
import dialogue from './screens/dialogue.js';
import progress from './screens/progress.js';
import settingsScreen from './screens/settings.js';

const routes = [
  [/^\/$/, home, 'home'],
  [/^\/topic\/([\w-]+)(?:\/(\w+))?$/, topic, 'home'],
  [/^\/cards\/(due)$/, cards, 'cards'],
  [/^\/cards\/([\w-]+)$/, cards, 'home'],
  [/^\/quiz\/([\w-]+)$/, quiz, 'home'],
  [/^\/dialogue\/([\w-]+)\/([\w-]+)$/, dialogue, 'home'],
  [/^\/progress$/, progress, 'progress'],
  [/^\/settings$/, settingsScreen, 'settings']
];

const view = document.getElementById('view');
const titleEl = document.getElementById('title');
const backBtn = document.getElementById('back');

// Screens call ctx.setTitle(text, backHash).
const ctx = {
  setTitle(text, back) {
    titleEl.textContent = text;
    document.title = text + ' — Английский';
    backBtn.hidden = !back;
    backBtn.onclick = () => {
      location.hash = back;
    };
  }
};

let renderId = 0;

async function render() {
  stop();
  const path = (location.hash.replace(/^#/, '') || '/')
    .split('?')[0];
  let match = null;
  let route = null;
  for (const r of routes) {
    match = path.match(r[0]);
    if (match) {
      route = r;
      break;
    }
  }
  if (!route) {
    location.replace('#/');
    return;
  }
  for (const a of document.querySelectorAll('.tabbar a')) {
    a.classList.toggle('active', a.dataset.tab === route[2]);
  }
  const id = ++renderId;
  const frag = h('div');
  try {
    await route[1](frag, match.slice(1), ctx);
  } catch (e) {
    console.error(e);
    frag.replaceChildren(h('p.empty',
      'Не удалось загрузить данные. Проверьте подключение ' +
      'к интернету и откройте приложение ещё раз.'));
  }
  if (id !== renderId) return; // a newer navigation won
  view.replaceChildren(frag);
  window.scrollTo(0, 0);
}

applyTheme();
window.addEventListener('hashchange', render);
render();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
