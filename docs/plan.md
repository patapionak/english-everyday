# Stage 1 plan: structure, data schema, screens

## Tech choice

**Plain HTML + CSS + JavaScript (ES modules), no build step.**

- Safari on iOS 16+ supports ES modules, CSS variables,
  `prefers-color-scheme`, safe-area `env()` and service workers.
  Nothing here needs a bundler.
- No build means GitHub Pages serves the repo as-is: editing a
  JSON file on github.com and committing is the whole
  "redeploy". That matters for a non-developer maintainer.
- Node is used **only** for dev tooling (`scripts/validate.mjs`),
  never needed to run the app. No npm dependencies.
- Routing uses the URL hash (`#/topic/pharmacy`), which works on
  GitHub Pages without server rewrites.

## File structure

```
/
├── index.html              app shell (one page)
├── manifest.webmanifest    PWA manifest (name, icons, standalone)
├── sw.js                   service worker (offline cache)
├── css/
│   └── app.css             all styles, light/dark via variables
├── js/
│   ├── main.js             start-up, router, tab bar
│   ├── data.js             loads topics + content JSON, search index
│   ├── store.js            progress/settings in localStorage
│   ├── srs.js              spaced repetition (SM-2 lite)
│   ├── speech.js           speechSynthesis wrapper with iOS fixes
│   ├── ui.js               small DOM helpers, toggles, dialogs
│   ├── item.js             one word/phrase row
│   └── screens/
│       ├── home.js         Главная
│       ├── topic.js        Тема → Слова / Фразы / Диалоги
│       ├── cards.js        Карточки
│       ├── quiz.js         Тесты
│       ├── dialogue.js     Диалог (чтение и роли)
│       ├── progress.js     Прогресс
│       └── settings.js     Настройки
├── content/
│   ├── topics.json         list of topics, order, icons
│   ├── basics.json         Базовые фразы и общение
│   ├── grocery.json        Продуктовый магазин
│   ├── pharmacy.json       Аптека
│   ├── cafe.json           Кафе и ресторан
│   ├── transport.json      Транспорт и дорога
│   ├── home-services.json  Жильё и услуги
│   └── doctor.json         Врач и экстренные ситуации
├── icons/                  apple-touch-icon 180, PWA 192/512
├── scripts/
│   └── validate.mjs        content validation (node scripts/validate.mjs)
└── docs/
    ├── plan.md             this file
    ├── transcription.md    ruPron style guide
    ├── content-review.md   stage 5: open questions on content
    └── how-to-update.md    stage 6: guide for the maintainer
```

## Data schema

### `content/topics.json`

```json
{
  "version": 1,
  "topics": [
    { "id": "pharmacy", "title": "Аптека", "icon": "💊",
      "file": "pharmacy.json" }
  ]
}
```

### One topic file, e.g. `content/pharmacy.json`

```json
{
  "id": "pharmacy",
  "title": "Аптека",
  "intro": "Короткое пояснение к теме (необязательно).",
  "items": [ ... ],
  "dialogues": [ ... ]
}
```

### Item

```json
{
  "id": "pharmacy-012",
  "type": "phrase",
  "level": "A1",
  "group": "Лекарства и рецепт",
  "en": "Do I need a prescription?",
  "ru": "Мне нужен рецепт?",
  "ipa": "/duː aɪ niːd ə prɪˈskrɪpʃən/",
  "ruPron": "ду ай нид э прискри́пшн?",
  "speaker": "me",
  "alt": [],
  "note": ""
}
```

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | `<topic>-NNN`, unique across all files, never reused |
| `type` | yes | `word` or `phrase` (decides the Слова / Фразы tab) |
| `level` | yes | `A1` or `A2` |
| `group` | no | sub-heading inside the list, in Russian |
| `en` | yes | English text, international variant first |
| `ru` | yes | Russian translation |
| `ipa` | yes | GA IPA in slashes |
| `ruPron` | yes | Russian-letter pronunciation (see `transcription.md`) |
| `speaker` | phrases | `me` = я говорю, `them` = мне скажут |
| `alt` | no | other variants: `[{"en": "chemist's", "tag": "брит."}]`, shown as «pharmacy / chemist's (брит.)» |
| `note` | no | short Russian note shown under the item |

Changes from the brief: added `group` (to break 50 items
into readable sections) and structured `alt` instead of
writing "/ check (амер.)" into `en`, so the main English text
stays clean for audio, flashcards and quizzes.

### Dialogue

```json
{
  "id": "pharmacy-d1",
  "title": "Головная боль",
  "roles": { "me": "Вы", "them": "Фармацевт" },
  "lines": [
    { "role": "them", "en": "Hi, can I help you?",
      "ru": "Здравствуйте, чем могу помочь?",
      "ipa": "/ˈhaɪ kən aɪ ˈhelp juː/",
      "ruPron": "ха́й, кэн ай хэ́лп ю?" }
  ]
}
```

### Progress on the device (`localStorage`, key `eel.v1`)

```json
{
  "cards": {
    "pharmacy-012":   { "ef": 2.5, "int": 3, "reps": 2,
                         "due": "2026-12-11", "lapses": 0 },
    "pharmacy-012:r": { "...": "reverse direction, own schedule" }
  },
  "days": ["2026-12-07", "2026-12-08"],
  "settings": { "voice": "us", "rate": 1, "showIpa": true,
                "showRuPron": true, "showRu": true,
                "theme": "auto" }
}
```

- **SM-2 lite.** «Не знаю» → interval resets to 0 (card comes
  back in this session and tomorrow), ease −0.2. «Трудно» →
  interval ×1.2, ease −0.15. «Знаю» → 1 → 3 → interval×ease.
- **Выучено** = interval of 7 days or more in the forward
  direction. Topic progress = learned items ÷ all items.
- **Серия (streak)** = consecutive days with at least one
  answered card or test question.
- Session = 12 cards: due cards first, then new ones.

## Screens (all text in Russian)

Bottom tab bar: **Главная · Повторить · Прогресс · Настройки**.

1. **Главная** `#/` — search field; «Повторить сегодня (N)»
   button; grid of 7 topics with icon, title and a progress
   bar.
2. **Тема** `#/topic/pharmacy` — segmented control
   **Слова / Фразы / Диалоги**; buttons «Карточки» and
   «Тест» for this topic; list items show en, ru, IPA,
   ruPron, a speaker button, a «я говорю / мне скажут» tag
   on phrases; toggles «Перевод» and «Транскрипция».
3. **Поиск** — the search field on Главная searches en and ru
   in all topics (case- and accent-insensitive), results
   grouped by topic.
4. **Карточки** `#/cards/pharmacy` or `#/cards/due` — choose
   «Английский → русский» or «Русский → английский»; front,
   tap «Показать ответ», then «Не знаю / Трудно / Знаю»;
   end-of-session summary.
5. **Тест** `#/quiz/pharmacy` — 10 mixed questions of five
   kinds (en→ru, ru→en, listen and choose, build the phrase,
   fill the dialogue line); after a mistake it shows the
   right answer with a speaker button; score at the end.
6. **Диалог** `#/dialogue/pharmacy-d1` — lines as chat
   bubbles with speaker buttons, «Прослушать всё»; toggle
   «Перевод»; mode «Ролевая игра»: choose a role, your lines
   are hidden until you tap «Показать».
7. **Прогресс** `#/progress` — выучено, изучается, к
   повторению сегодня, серия дней, per-topic bars;
   «Сбросить прогресс» with confirmation.
8. **Настройки** `#/settings` — голос (американский /
   британский), скорость (обычная / медленная), тема (как в
   системе / светлая / тёмная), размер шрифта (обычный /
   крупный / очень крупный), button «Проверить звук»,
   note if no English voice is installed.

   Change after testing with learners: IPA is kept in the
   data (and checked by the validator) but is not shown in
   the app; only the Russian-letter transcription is shown,
   at the same size as the Russian translation.

## Speech (iOS details)

- `speechSynthesis.speak()` is only called inside a tap
  handler.
- Voices load asynchronously: read `getVoices()` and listen
  for `voiceschanged`; retry a few times on iOS, which may
  never fire the event.
- Pick by `lang`: `en-US` or `en-GB` per setting, falling back
  to any `en-*`; if none, set `utterance.lang` and let the
  system choose; if speech is missing entirely, speaker
  buttons show a Russian message instead of failing silently.
- Cancel the previous utterance before speaking a new one.
- Rate: обычная 1.0, медленная 0.7.

## Offline

- `sw.js` precaches the app shell and all `content/*.json` at
  install.
- Code: cache-first with a version number in `sw.js`.
- Content: stale-while-revalidate, so a content edit reaches
  users on their next launch without touching `sw.js`.
- The validation script checks that every file in
  `content/topics.json` is in the precache list.
