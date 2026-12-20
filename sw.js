// Network first for our own files, the cached copy when offline. Developer-only files are never cached.
const CACHE = 'kolong-brain-v6';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'css/base.css', 'css/app.css', 'css/devnotes.css',
  'js/app.js', 'js/play.js', 'js/core.js', 'js/texts.js', 'js/ui.js', 'js/bones.js', 'js/dev-view.js', 'js/devnotes.js', 'js/devnotes-core.js',
  ...['registry', 'baseball', 'baseball-view', 'auction', 'auction-view', 'digits', 'digits-view', 'grid', 'grid-view', 'span', 'keypad'].map(n => `js/games/${n}.js`),
  ...['front', 'main', 'main-hearts', 'love', 'curious', 'tired', 'lying', 'default', 'surprised'].map(n => `sprites/${n}.webp`),
  'board.html', 'css/board.css', 'js/board.js', ...['duel', 'logic', 'move', 'levels'].map(n => `js/board/${n}.js`),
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
