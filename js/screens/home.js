// Главная: search, «Повторить сегодня», topic grid.

import { h, add, cardsWord, plural } from '../ui.js';
import { loadAll, search, itemsById } from '../data.js';
import { topicStats, dueEntries } from '../srs.js';
import { settings, setSetting } from '../store.js';
import { itemRow } from '../item.js';

function installBanner() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = navigator.standalone === true ||
    matchMedia('(display-mode: standalone)').matches;
  if (!ios || standalone || settings().hideInstall) return null;
  const box = h('div.banner',
    h('p', 'Установите приложение: нажмите «Поделиться» ',
      h('b', '⬆︎'), ' внизу экрана, затем «На экран «Домой»». ' +
      'Так оно будет работать и без интернета.'),
    h('button', {
      'aria-label': 'Скрыть',
      onclick: () => {
        setSetting('hideInstall', true);
        box.remove();
      }
    }, '✕'));
  return box;
}

export default async function home(el, _params, ctx) {
  ctx.setTitle('Английский на каждый день');
  const topics = await loadAll();
  const due = dueEntries(await itemsById()).length;

  const results = h('div');
  const main = h('div');
  const input = h('input.search', {
    type: 'search',
    placeholder: 'Поиск по-русски или по-английски',
    'aria-label': 'Поиск',
    autocomplete: 'off',
    autocorrect: 'off',
    enterkeyhint: 'search'
  });

  let timer = null;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const q = input.value.trim();
      if (q.length < 2) {
        results.replaceChildren();
        main.hidden = false;
        return;
      }
      const found = await search(q);
      main.hidden = true;
      if (!found.length) {
        results.replaceChildren(
          h('p.empty', 'Ничего не найдено. Попробуйте другое слово.'));
        return;
      }
      results.replaceChildren(...found.map((g) => h('section',
        h('h3', { text: g.topic.icon + ' ' + g.topic.title }),
        h('div.items', g.items.slice(0, 40).map((it) => itemRow(it))))));
    }, 200);
  });

  const dueBtn = due > 0
    ? h('a.btn.primary.wide.big.due-btn', { href: '#/cards/due' },
      'Повторить сегодня', h('span.count', { text: due }))
    : h('div.btn.wide.due-btn', { 'aria-disabled': 'true' },
      'На сегодня повторять нечего 🎉');

  const tiles = topics.map((t) => {
    const n = t.items.length;
    if (!n) {
      return h('div.tile.soon',
        h('div.emoji', { text: t.icon }),
        h('div.name', { text: t.title }),
        h('div.meta', 'Скоро'));
    }
    const s = topicStats(t.items);
    const pct = Math.round((s.learned / n) * 100);
    return h('a.tile', { href: '#/topic/' + t.id },
      h('div.emoji', { text: t.icon }),
      h('div.name', { text: t.title }),
      h('div.meta', `Выучено ${s.learned} из ${n}`),
      h('div.bar', h('i', { style: `width:${pct}%` })));
  });

  const total = topics.reduce((a, t) => a + t.items.length, 0);
  add(main,
    dueBtn,
    due > 0 ? h('p.hint.center',
      `Сегодня к повторению: ${cardsWord(due)}`) : null,
    h('h2', 'Темы'),
    h('div.grid', tiles),
    h('p.hint.center', `Всего: ${total} ` +
      plural(total, 'слово и фраза', 'слова и фразы', 'слов и фраз')));

  add(el, installBanner(), input, results, main);
}
