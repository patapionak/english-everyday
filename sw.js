// Service worker: makes the app work offline.
//
// App code: cache-first. After changing any file in css/, js/,
// icons/ or index.html, increase VERSION by one so phones
// download the new code.
// Content (content/*.json): served from cache, refreshed in the
// background, so content edits reach users on the next launch
// without changing VERSION.

const VERSION = 6;
const CACHE = 'eel-v' + VERSION;

const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'js/main.js',
  'js/ui.js',
  'js/item.js',
  'js/data.js',
  'js/store.js',
  'js/srs.js',
  'js/speech.js',
  'js/screens/home.js',
  'js/screens/topic.js',
  'js/screens/cards.js',
  'js/screens/quiz.js',
  'js/screens/dialogue.js',
  'js/screens/progress.js',
  'js/screens/settings.js',
  'icons/icon.svg',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'content/topics.json',
  'content/basics.json',
  'content/grocery.json',
  'content/food.json',
  'content/pharmacy.json',
  'content/cafe.json',
  'content/transport.json',
  'content/travel.json',
  'content/home-services.json',
  'content/children.json',
  'content/doctor.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FILES.map((f) =>
        new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith('eel-') && k !== CACHE)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (url.pathname.includes('/content/')) {
    event.respondWith(staleWhileRevalidate(req, event));
  } else if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('index.html', { ignoreSearch: true })
        .then((r) => r || fetch(req)));
  } else {
    event.respondWith(
      caches.match(req, { ignoreSearch: true })
        .then((r) => r || fetch(req)));
  }
});

async function staleWhileRevalidate(req, event) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req, { ignoreSearch: true });
  const network = fetch(req, { cache: 'no-cache' })
    .then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  return (await network) ||
    new Response('{}', { headers: { 'Content-Type': 'application/json' } });
}
