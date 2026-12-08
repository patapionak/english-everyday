// Тест: 10 mixed questions for one topic.

import { h, pron, shuffle } from '../ui.js';
import { loadTopic, normalize } from '../data.js';
import { markActive } from '../store.js';
import { speak, speakButton } from '../speech.js';

const COUNT = 10;

const KIND_TITLE = {
  en2ru: 'Выберите перевод',
  ru2en: 'Выберите английскую фразу',
  listen: 'Послушайте и выберите, что прозвучало',
  build: 'Соберите фразу из слов',
  fill: 'Какая реплика пропущена в диалоге?'
};

// Words of a phrase for the "build" exercise.
function tokens(en) {
  return en.replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean);
}

function pickDistractors(pool, right, key, n = 3) {
  const seen = new Set([normalize(right[key])]);
  const out = [];
  for (const x of shuffle(pool)) {
    const v = normalize(x[key]);
    if (seen.has(v)) continue;
    seen.add(v);
    out.push(x);
    if (out.length === n) break;
  }
  return out;
}

function makeQuestions(t) {
  const items = t.items;
  const phrases = items.filter((i) => i.type === 'phrase');
  const buildable = phrases.filter((i) => {
    const n = tokens(i.en).length;
    return n >= 3 && n <= 8;
  });
  const fills = [];
  for (const d of t.dialogues) {
    d.lines.forEach((line, i) => {
      if (i > 0) fills.push({ d, i });
    });
  }
  const allLines = t.dialogues.flatMap((d) => d.lines);

  const plan = ['en2ru', 'ru2en', 'listen', 'en2ru', 'build',
    'ru2en', 'listen', 'fill', 'build', 'fill'];
  const used = new Set();
  const fresh = (list) => {
    const l = shuffle(list).find((x) => !used.has(x.id || x));
    if (l) used.add(l.id || l);
    return l;
  };

  const qs = [];
  for (const kind of plan) {
    if (kind === 'build' && buildable.length) {
      const it = fresh(buildable);
      if (it) qs.push({ kind, item: it });
    } else if (kind === 'fill' && fills.length) {
      const f = fresh(fills);
      if (!f) continue;
      const right = f.d.lines[f.i];
      const sameRole = allLines.filter((l) => l.role === right.role);
      const pool = sameRole.length >= 4 ? sameRole : allLines;
      qs.push({
        kind, item: right, dlg: f.d, index: f.i,
        options: shuffle([right, ...pickDistractors(pool, right, 'en')])
      });
    } else {
      const it = fresh(items);
      if (!it) continue;
      const same = items.filter((x) => x.type === it.type);
      const key = kind === 'en2ru' ? 'ru' : 'en';
      qs.push({
        kind: kind === 'build' || kind === 'fill' ? 'en2ru' : kind,
        item: it,
        options: shuffle([it, ...pickDistractors(same, it, key)])
      });
    }
  }
  return qs.slice(0, COUNT);
}

export default async function quiz(el, [id], ctx) {
  const t = await loadTopic(id);
  if (!t || !t.items.length) {
    location.replace('#/');
    return;
  }
  ctx.setTitle('Тест: ' + t.title, '#/topic/' + t.id);
  let qs = [];
  let n = 0;
  let score = 0;

  function start() {
    qs = makeQuestions(t);
    n = 0;
    score = 0;
    show(false);
  }

  function show(fromTap) {
    const q = qs[n];
    if (!q) {
      finish();
      return;
    }
    const prompt = h('div.q-prompt',
      h('div.q-kind', { text: KIND_TITLE[q.kind] }));
    const area = h('div');
    const feedback = h('div');
    const next = h('div', { style: 'margin-top:14px' });

    if (q.kind === 'en2ru') {
      prompt.append(h('div.q-text', { text: q.item.en }),
        speakButton(q.item.en));
    } else if (q.kind === 'ru2en' || q.kind === 'build') {
      prompt.append(h('div.q-text', { text: q.item.ru }));
    } else if (q.kind === 'listen') {
      prompt.append(h('button.btn.primary.big', {
        onclick: () => speak(q.item.en)
      }, '🔊 Прослушать'));
      if (fromTap) speak(q.item.en);
    } else if (q.kind === 'fill') {
      prompt.append(dialogueContext(q));
    }

    if (q.kind === 'build') buildArea(q, area, done);
    else optionsArea(q, area, done);

    el.replaceChildren(
      h('p.counter', `Вопрос ${n + 1} из ${qs.length} · ` +
        `верно: ${score}`),
      prompt, area, feedback, next);

    function done(ok) {
      markActive();
      if (ok) score++;
      const it = q.item;
      feedback.replaceChildren(h('div.feedback.' + (ok ? 'ok' : 'bad'),
        h('div.head', ok ? 'Верно! 👍' : 'Правильный ответ:'),
        h('div.line',
          h('div', { style: 'flex:1' },
            h('div', h('b', { text: it.en })),
            h('div', { text: it.ru }),
            pron(it)),
          speakButton(it.en))));
      if (!ok) speak(it.en);
      next.replaceChildren(h('button.btn.primary.wide.big', {
        onclick: () => {
          n++;
          show(true);
        }
      }, n + 1 < qs.length ? 'Дальше' : 'Результат'));
      feedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function finish() {
    const pct = Math.round((score / qs.length) * 100);
    const msg = pct >= 80 ? 'Отлично! 🎉'
      : pct >= 50 ? 'Хорошо! Ещё немного практики.'
        : 'Попробуйте повторить слова и пройти тест ещё раз.';
    el.replaceChildren(
      h('div.card-face',
        h('div.front', `${score} из ${qs.length}`),
        h('div.answer', { text: msg })),
      h('div.stack', { style: 'margin-top:16px' },
        h('button.btn.primary.wide.big', { onclick: start },
          'Пройти ещё раз'),
        h('a.btn.wide', { href: '#/topic/' + t.id }, 'К теме')));
  }

  start();
}

function dialogueContext(q) {
  const lines = q.dlg.lines;
  const from = Math.max(0, q.index - 2);
  const to = Math.min(lines.length, q.index + 2);
  const box = h('div.ctx', h('div.hint', { text: q.dlg.title }));
  for (let i = from; i < to; i++) {
    const l = lines[i];
    const who = q.dlg.roles[l.role] || '';
    box.append(h('div.bubble.' + l.role,
      h('div.body',
        h('div.who', { text: who }),
        i === q.index
          ? h('div.gap', '… ? …')
          : h('div.en', { text: l.en }))));
  }
  return box;
}

function optionsArea(q, area, done) {
  const key = q.kind === 'en2ru' ? 'ru' : 'en';
  const box = h('div.options');
  let answered = false;
  for (const opt of q.options) {
    const b = h('button.option', {
      type: 'button',
      onclick: () => {
        if (answered) return;
        answered = true;
        const ok = opt === q.item;
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) {
          [...box.children][q.options.indexOf(q.item)]
            .classList.add('right');
        }
        done(ok);
      }
    }, opt[key]);
    box.append(b);
  }
  area.append(box);
}

function buildArea(q, area, done) {
  const words = tokens(q.item.en);
  const answer = h('div.words', { 'aria-label': 'Ваш ответ' });
  const pool = h('div.words.pool');
  const picked = [];
  const check = h('button.btn.primary.wide.big', {
    disabled: true,
    style: 'margin-top:12px',
    onclick: () => {
      check.hidden = true;
      for (const b of [...pool.children, ...answer.children]) {
        b.disabled = true;
      }
      const got = normalize(picked.map((p) => p.w).join(' '));
      done(got === normalize(words.join(' ')));
    }
  }, 'Проверить');

  function update() {
    answer.replaceChildren(...picked.map((p, i) =>
      h('button.word', {
        type: 'button',
        onclick: () => {
          p.src.classList.remove('used');
          picked.splice(i, 1);
          update();
        }
      }, p.w)));
    check.disabled = picked.length !== words.length;
  }

  for (const w of shuffle(words)) {
    const b = h('button.word', {
      type: 'button',
      onclick: () => {
        if (b.classList.contains('used')) return;
        b.classList.add('used');
        picked.push({ w, src: b });
        update();
      }
    }, w);
    pool.append(b);
  }
  area.append(answer, pool, check);
}
