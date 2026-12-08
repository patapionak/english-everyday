// Карточки: spaced-repetition sessions.

import {
  h, add, segmented, altText, cardsWord
} from '../ui.js';
import { loadTopic, itemsById } from '../data.js';
import { settings, setSetting, getCard, setCard } from '../store.js';
import {
  grade, cardKey, buildSession, dueEntries, isDue, SESSION_SIZE
} from '../srs.js';
import { speak, speakButton } from '../speech.js';

// Russian-letter transcription only (no IPA on flashcards),
// same size as the Russian translation.
const ruPron = (item) =>
  h('div.answer.card-rp', { text: '«' + item.ruPron + '»' });

export default async function cards(el, [scope], ctx) {
  const isDueScope = scope === 'due';
  let topic = null;
  if (isDueScope) {
    ctx.setTitle('Повторение', null);
  } else {
    topic = await loadTopic(scope);
    if (!topic) {
      location.replace('#/');
      return;
    }
    ctx.setTitle('Карточки: ' + topic.title, '#/topic/' + topic.id);
  }
  const byId = isDueScope ? await itemsById() : null;

  function entries() {
    if (isDueScope) return dueEntries(byId).slice(0, SESSION_SIZE);
    return buildSession(topic.items, settings().cardDir);
  }

  function startScreen() {
    const list = entries();
    const children = [];
    if (!isDueScope) {
      const dir = settings().cardDir;
      const due = topic.items.filter((it) =>
        isDue(getCard(cardKey(it.id, dir)))).length;
      const fresh = topic.items.filter((it) =>
        !getCard(cardKey(it.id, dir))).length;
      children.push(
        h('p', 'Направление:'),
        segmented([['f', 'Английский → русский'],
          ['r', 'Русский → английский']], dir, (v) => {
          setSetting('cardDir', v);
          startScreen();
        }),
        h('p.hint', `К повторению: ${due}. Новых: ${fresh}.`));
    } else {
      children.push(h('p', list.length
        ? 'Карточки, которые пора повторить, из всех тем.'
        : 'На сегодня всё повторено. Возвращайтесь завтра ' +
          'или выберите тему на главной, чтобы учить новое.'));
    }
    if (list.length) {
      children.push(h('button.btn.primary.wide.big', {
        style: 'margin-top:16px',
        onclick: () => run(list)
      }, `Начать: ${cardsWord(list.length)}`));
    } else if (!isDueScope) {
      children.push(h('p.empty', 'Все карточки этой темы ' +
        'повторены на сегодня. Отличная работа!'));
    }
    if (isDueScope && !list.length) {
      children.push(h('a.btn.wide', { href: '#/' }, 'На главную'));
    }
    el.replaceChildren(...children);
  }

  function run(list) {
    const queue = list.map((e) => ({ ...e, again: false }));
    const tally = [0, 0, 0];
    let done = 0;
    const total = queue.length;
    showCard(true);

    function showCard(fromTap) {
      const e = queue.shift();
      if (!e) {
        finish();
        return;
      }
      const { item, dir } = e;
      const face = h('div.card-face');
      const front = dir === 'f'
        ? [h('div.front', { text: item.en }), speakButton(item.en)]
        : [h('div.front', { text: item.ru })];
      face.append(...front);

      const showBtn = h('button.btn.primary.wide.big', {
        onclick: reveal
      }, 'Показать ответ');
      const controls = h('div.actions-fixed', showBtn);

      el.replaceChildren(
        h('p.counter', `Карточка ${Math.min(done + 1, total)} ` +
          `из ${total}` + (e.again ? ' · ещё раз' : '')),
        face, controls);
      if (dir === 'f' && fromTap) speak(item.en);

      function reveal() {
        face.append(h('hr'));
        if (dir === 'f') {
          face.append(h('div.answer', { text: item.ru }));
          if (item.alt && item.alt.length) {
            face.append(h('div.hint', { text: altText(item).slice(3) }));
          }
          face.append(ruPron(item));
        } else {
          add(face,
            h('div.front', { text: item.en }),
            item.alt && item.alt.length
              ? h('div.hint', { text: altText(item).slice(3) }) : null,
            ruPron(item),
            speakButton(item.en));
          speak(item.en);
        }
        if (item.note) face.append(h('div.hint', { text: item.note }));
        const b = (cls, label, g) => h('button.btn.' + cls, {
          onclick: () => answer(g)
        }, label);
        controls.replaceChildren(h('div.grade',
          b('no', 'Не знаю', 0),
          b('hard', 'Трудно', 1),
          b('yes', 'Знаю', 2)));
        controls.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      function answer(g) {
        if (!e.again) {
          const key = cardKey(item.id, dir);
          setCard(key, grade(getCard(key), g));
          tally[g]++;
          done++;
        }
        if (g === 0 && !e.again) queue.push({ ...e, again: true });
        showCard(true);
      }
    }

    function finish() {
      el.replaceChildren(
        h('div.card-face',
          h('div.front', 'Сессия завершена 👏'),
          h('div.answer', `Знаю: ${tally[2]} · Трудно: ${tally[1]} · ` +
            `Не знаю: ${tally[0]}`),
          h('p.hint', 'Трудные и незнакомые карточки вернутся ' +
            'раньше, знакомые — позже.')),
        h('div.stack', { style: 'margin-top:16px' },
          h('button.btn.primary.wide.big', { onclick: startScreen },
            'Ещё карточки'),
          h('a.btn.wide', { href: topic ? '#/topic/' + topic.id : '#/' },
            topic ? 'К теме' : 'На главную')));
    }
  }

  startScreen();
}
