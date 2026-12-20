// Network first for our own files, the cached copy when offline. Developer-only files are never cached.
const CACHE = 'kolong-brain-v8';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'css/office.css', 'css/devnotes.css',
  'js/app.js', 'js/table.js', 'js/room.js', 'js/covers.js', 'js/play.js', 'js/core.js', 'js/texts.js', 'js/ui.js', 'js/bones.js', 'js/dev-view.js', 'js/devnotes.js', 'js/devnotes-core.js', 'js/quiz/data.js', 'js/quiz/quiz.js',
  ...['registry', 'baseball', 'baseball-view', 'auction', 'auction-view', 'digits', 'digits-view', 'grid', 'grid-view', 'span', 'keypad'].map(n => `js/games/${n}.js`),
  ...['front', 'main', 'main-hearts', 'love', 'curious', 'tired', 'lying', 'default', 'surprised'].map(n => `sprites/${n}.webp`),
  ...['kit', 'memory', 'reason', 'argue', 'words', 'case'].map(n => `js/mind/${n}.js`), ...['umbrella', 'coffee', 'cake', 'balloon', 'letter', 'fish', 'book', 'flower', 'gift', 'bulb'].map(n => `items/${n}.svg`),
  'board.html', 'css/board.css', 'js/board.js', ...['duel', 'logic', 'move', 'levels'].map(n => `js/board/${n}.js`),
  'cards.html', 'css/cards.css', 'js/cards.js', ...['deck', 'pre', 'poker', 'blackjack', 'indian', 'onecard', 'drill', 'notes'].map(n => `js/card/${n}.js`),
  'icon-180.png', 'icon-192.png', 'icon-512.png'];
const PRIVATE = /\/dev-private\//;

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(CACHE.replace(/\d+$/, '')) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || PRIVATE.test(url.pathname)) return;
  e.respondWith(fetch(e.request)
    .then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
