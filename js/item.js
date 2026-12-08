// One word or phrase as a list row.

import { h, pron, altText, speakerTag } from './ui.js';
import { speakButton } from './speech.js';

// opts.showRu / opts.showPron: false hides the part until tapped.
export function itemRow(item, opts = {}) {
  const showRu = opts.showRu !== false;
  const showPron = opts.showPron !== false;
  const ru = h('div.ru', { text: item.ru });
  const pr = pron(item);
  if (!showRu) ru.classList.add('hidden-text');
  if (!showPron) pr.classList.add('hidden-text');
  const row = h('div.item',
    h('div.body',
      speakerTag(item),
      h('div.en', item.en, item.alt && item.alt.length
        ? h('span.alt', { text: altText(item) }) : null),
      ru,
      pr,
      item.note ? h('div.note', { text: item.note }) : null,
      opts.topicTitle
        ? h('div.hint', { text: opts.topicTitle }) : null),
    speakButton(item.en));
  if (!showRu || !showPron) {
    row.addEventListener('click', () => {
      ru.classList.remove('hidden-text');
      pr.classList.remove('hidden-text');
    });
  }
  return row;
}
