// Тема: Слова / Фразы / Диалоги.

import { h, add, segmented, chipToggle, plural } from '../ui.js';
import { loadTopic } from '../data.js';
import { settings, setSetting } from '../store.js';
import { itemRow } from '../item.js';

const TABS = [
  ['words', 'Слова'],
  ['phrases', 'Фразы'],
  ['dialogues', 'Диалоги']
];

const linesWord = (n) =>
  n + ' ' + plural(n, 'реплика', 'реплики', 'реплик');

function grouped(items, s) {
  const out = [];
  let group = null;
  for (const it of items) {
    if (it.group && it.group !== group) {
      group = it.group;
      out.push(h('h3', { text: group }));
    }
    out.push(itemRow(it, { showRu: s.listRu, showPron: s.listPron }));
  }
  return out;
}

export default async function topicScreen(el, [id, tab], ctx) {
  const t = await loadTopic(id);
  if (!t) {
    location.replace('#/');
    return;
  }
  ctx.setTitle(t.icon + ' ' + t.title, '#/');
  if (!TABS.some(([k]) => k === tab)) tab = 'words';

  const body = h('div');
  const toggles = h('div.toggles');

  function draw() {
    const s = settings();
    toggles.hidden = tab === 'dialogues';
    if (tab === 'dialogues') {
      body.replaceChildren(t.dialogues.length
        ? h('div.dlg-list', t.dialogues.map((d) =>
          h('a.dlg-link', { href: `#/dialogue/${t.id}/${d.id}` },
            d.title, h('span', linesWord(d.lines.length) + ' ›'))))
        : h('p.empty', 'В этой теме пока нет диалогов.'));
      return;
    }
    const type = tab === 'words' ? 'word' : 'phrase';
    const list = t.items.filter((it) => it.type === type);
    body.replaceChildren(...(list.length
      ? [h('div.items', grouped(list, s))]
      : [h('p.empty', 'Здесь пока пусто.')]));
    if (!s.listRu || !s.listPron) {
      body.prepend(h('p.hint', 'Нажмите на карточку, чтобы увидеть ' +
        'скрытое.'));
    }
  }

  toggles.append(
    chipToggle('Перевод', settings().listRu, (v) => {
      setSetting('listRu', v);
      draw();
    }),
    chipToggle('Транскрипция', settings().listPron, (v) => {
      setSetting('listPron', v);
      draw();
    }));

  const actions = h('div.row', { style: 'margin:12px 0' },
    h('a.btn.primary', { href: '#/cards/' + t.id }, '🃏 Карточки'),
    h('a.btn', { href: '#/quiz/' + t.id }, '✅ Тест'));

  add(el,
    t.intro ? h('p.hint', { text: t.intro }) : null,
    t.note ? h('div.note-box', { text: t.note }) : null,
    actions,
    segmented(TABS, tab, (v) => {
      tab = v;
      history.replaceState(null, '', `#/topic/${t.id}/${v}`);
      draw();
    }),
    toggles,
    body);
  draw();
}
