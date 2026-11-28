// Service worker: appfiler nätet först (så telefonen inte fastnar på gammal version), cache som reserv offline.
const VERSION = 'pixelboy-v3';
const FILER = [
  './',
  'index.html',
  'styles.css',
  'ljud.js',
  'musik.js',
  'konsol.js',
  'kassetter/tetris/motor.js',
  'kassetter/tetris/kassett.js',
  'kassetter/tegelkross/motor.js',
  'kassetter/tegelkross/kassett.js',
  'kassetter/stjarnjakt/motor.js',
  'kassetter/stjarnjakt/kassett.js',
  'manifest.webmanifest',
  'fonts/press-start-2p.woff2',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILER)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nycklar) => Promise.all(nycklar.filter((n) => n !== VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/rapport/')) return;
  e.respondWith(
    fetch(e.request)
      .then((svar) => {
        const kopia = svar.clone();
        caches.open(VERSION).then((c) => c.put(e.request, kopia));
        return svar;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
