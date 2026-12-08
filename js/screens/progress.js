// Прогресс: stats and reset.

import { h, confirmDialog, toast, plural } from '../ui.js';
import { loadAll, itemsById } from '../data.js';
import { topicStats, dueEntries, isLearned } from '../srs.js';
import {
  allCards, streak, activeDays, resetProgress
} from '../store.js';

export default async function progress(el, _p, ctx) {
  ctx.setTitle('Прогресс', null);
  const topics = await loadAll();
  const byId = await itemsById();
  const cards = allCards();

  let learned = 0;
  let learning = 0;
  for (const [key, c] of Object.entries(cards)) {
    if (key.endsWith(':r') || !byId.has(key)) continue;
    if (isLearned(c)) learned++;
    else learning++;
  }
  const due = dueEntries(byId).length;
  const st = streak();
  const days = activeDays();

  const stat = (n, label) => h('div.stat', h('b', { text: n }),
    h('span', { text: label }));

  el.append(
    h('div.stats',
      stat(learned, plural(learned, 'выучено', 'выучено', 'выучено')),
      stat(learning, 'изучается'),
      stat(due, 'к повторению сегодня'),
      stat(st, plural(st, 'день подряд', 'дня подряд',
        'дней подряд'))),
    h('p.hint', `Всего дней занятий: ${days}. Слово считается ` +
      'выученным, когда следующее повторение не раньше чем ' +
      'через 7 дней.'),
    h('h2', 'По темам'),
    h('div.panel', topics.map((t) => {
      const s = topicStats(t.items);
      const pct = s.total ? Math.round((s.learned / s.total) * 100) : 0;
      return h('div.topic-prog',
        h('div.top', h('b', { text: t.icon + ' ' + t.title }),
          h('span', { text: s.total
            ? `${s.learned} / ${s.total}` : 'скоро' })),
        h('div.bar', h('i', { style: `width:${pct}%` })));
    })),
    h('h2', 'Сброс'),
    h('p.hint', 'Удалит все результаты карточек и серию дней ' +
      'на этом устройстве. Настройки сохранятся.'),
    h('button.btn.danger.wide', {
      onclick: async () => {
        const ok = await confirmDialog('Сбросить прогресс?',
          'Это действие нельзя отменить.', 'Да, сбросить');
        if (!ok) return;
        resetProgress();
        toast('Прогресс сброшен');
        location.hash = '#/';
      }
    }, 'Сбросить прогресс'));
}
