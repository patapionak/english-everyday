// Диалог: read and listen, or role-play.

import { h, pron, chipToggle, segmented } from '../ui.js';
import { loadTopic } from '../data.js';
import { settings, setSetting, markActive } from '../store.js';
import { speak, speakButton, stop } from '../speech.js';

export default async function dialogue(el, [topicId, dlgId], ctx) {
  const t = await loadTopic(topicId);
  const d = t && t.dialogues.find((x) => x.id === dlgId);
  if (!d) {
    location.replace('#/topic/' + topicId + '/dialogues');
    return;
  }
  ctx.setTitle(d.title, `#/topic/${t.id}/dialogues`);

  // mode: 'read' or the role the learner plays ('me' / 'them')
  let mode = 'read';
  let playing = false;
  const chat = h('div.chat');
  const bubbles = [];

  function lineBubble(line, i) {
    const s = settings();
    const hiddenRole = mode !== 'read' && line.role === mode;
    const who = d.roles[line.role] || '';
    const body = h('div.body', h('div.who', { text: who }));
    const b = h('div.bubble.' + line.role, body);

    function full() {
      body.replaceChildren(
        h('div.who', { text: who }),
        h('div.en', { text: line.en }),
        s.dlgRu || hiddenRole ? h('div', { text: line.ru }) : null,
        pron(line));
      b.append(speakButton(line.en));
    }

    if (hiddenRole) {
      body.append(
        h('div', { text: line.ru }),
        h('div.hint', 'Скажите это по-английски вслух, ' +
          'затем проверьте себя.'),
        h('button.btn', {
          style: 'margin-top:8px',
          onclick: () => {
            markActive();
            full();
            speak(line.en);
          }
        }, 'Показать'));
    } else {
      full();
    }
    bubbles[i] = b;
    return b;
  }

  function draw() {
    stop();
    playing = false;
    playBtn.textContent = '▶︎ Прослушать всё';
    chat.replaceChildren(...d.lines.map(lineBubble));
  }

  async function playAll() {
    if (playing) {
      draw();
      return;
    }
    playing = true;
    playBtn.textContent = '■ Остановить';
    for (let i = 0; i < d.lines.length && playing; i++) {
      const b = bubbles[i];
      b.classList.add('current');
      b.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const pitch = d.lines[i].role === 'me' ? 1.08 : 0.95;
      await speak(d.lines[i].en, { pitch });
      b.classList.remove('current');
      if (playing) await new Promise((r) => setTimeout(r, 350));
    }
    playing = false;
    playBtn.textContent = '▶︎ Прослушать всё';
  }

  const playBtn = h('button.btn.primary.wide', { onclick: playAll });

  el.append(
    h('p.hint', 'Читать диалог или играть роль:'),
    segmented([
      ['read', 'Чтение'],
      ['me', d.roles.me],
      ['them', d.roles.them]
    ], mode, (v) => {
      mode = v;
      hintBox.hidden = mode === 'read';
      draw();
    }),
    h('div.toggles',
      chipToggle('Перевод', settings().dlgRu, (v) => {
        setSetting('dlgRu', v);
        draw();
      })),
    h('p.hint.rp-hint', { hidden: true }),
    playBtn,
    chat);
  const hintBox = el.querySelector('p.rp-hint');
  hintBox.textContent = 'Ролевая игра: ваши реплики скрыты. ' +
    'Прочитайте перевод, скажите фразу по-английски, ' +
    'затем нажмите «Показать».';
  draw();
}
