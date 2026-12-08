// Настройки.

import { h, segmented, toast, applyTheme } from '../ui.js';
import { settings, setSetting } from '../store.js';
import {
  speak, pickVoice, supported, hasEnglishVoice
} from '../speech.js';

export const APP_VERSION = '1.0';

export default async function settingsScreen(el, _p, ctx) {
  ctx.setTitle('Настройки', null);
  const s = settings();

  const row = (label, control, col) =>
    h('div.setting' + (col ? '.col' : ''),
      h('span', { text: label }), control);

  const sw = (key, extra) => {
    const input = h('input.switch', {
      type: 'checkbox',
      role: 'switch',
      onchange: () => {
        if (extra && !extra(input.checked)) {
          input.checked = !input.checked;
          return;
        }
        setSetting(key, input.checked);
      }
    });
    input.checked = !!s[key];
    return input;
  };

  const voiceInfo = h('p.hint');
  function describeVoice() {
    if (!supported) {
      voiceInfo.textContent = 'Этот браузер не умеет озвучивать ' +
        'текст. Откройте приложение в Safari.';
      return;
    }
    const v = pickVoice();
    voiceInfo.textContent = v
      ? `Используется голос: ${v.name} (${v.lang}).`
      : 'Английский голос не найден. На iPhone: Настройки → ' +
        'Универсальный доступ → Устное содержимое → Голоса → ' +
        'English — загрузите голос.';
  }

  el.append(
    h('h2', 'Звук'),
    h('div.panel',
      row('Голос', segmented([['us', 'Американский'],
        ['uk', 'Британский']], s.voice, (v) => {
        setSetting('voice', v);
        describeVoice();
      }), true),
      row('Скорость речи', segmented([['normal', 'Обычная'],
        ['slow', 'Медленная']], s.rate, (v) => {
        setSetting('rate', v);
      }), true),
      h('div.setting.col',
        h('button.btn.wide', {
          onclick: () => {
            describeVoice();
            if (supported && !hasEnglishVoice()) {
              toast('Английский голос не найден');
            }
            speak('Hello! Thank you very much.');
          }
        }, '🔊 Проверить звук'),
        voiceInfo)),
    h('p.hint', 'Если звука нет, проверьте, что на iPhone не ' +
      'включён беззвучный режим и громкость не на нуле.'),

    h('h2', 'Транскрипция'),
    h('div.panel',
      row('Международная (IPA)', sw('showIpa', (on) => {
        if (!on && !settings().showRuPron) {
          toast('Оставьте хотя бы одну транскрипцию');
          return false;
        }
        return true;
      })),
      row('Русскими буквами', sw('showRuPron', (on) => {
        if (!on && !settings().showIpa) {
          toast('Оставьте хотя бы одну транскрипцию');
          return false;
        }
        return true;
      }))),

    h('h2', 'Оформление'),
    h('div.panel',
      row('Тема', segmented([['auto', 'Как в системе'],
        ['light', 'Светлая'], ['dark', 'Тёмная']], s.theme, (v) => {
        setSetting('theme', v);
        applyTheme();
      }), true),
      row('Размер шрифта', segmented([['m', 'Обычный'],
        ['l', 'Крупный'], ['xl', 'Очень крупный']],
      s.fontSize, (v) => {
        setSetting('fontSize', v);
        applyTheme();
      }), true),
      h('div.setting', h('span.sample',
        'Пример: ', h('b', 'pharmacy'), ' — аптека'))),

    h('h2', 'О приложении'),
    h('p.hint', `Версия ${APP_VERSION}. Приложение работает без ` +
      'интернета после первого открытия. Прогресс хранится ' +
      'только на этом устройстве.'),
    h('p.hint', 'Важно: если приложение установлено на экран ' +
      '«Домой», у него свой прогресс, отдельный от вкладки ' +
      'в Safari.'));
  describeVoice();
  setTimeout(describeVoice, 800);
}
