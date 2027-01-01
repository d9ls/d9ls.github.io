// Service worker: gör att appen startar och går att spela utan internet.
// VERSION byts av web/build.py vid varje bygge, så att telefonen hämtar den nya versionen.
const VERSION = '49d2c98abd';
const CACHE = 'patience-en-' + VERSION;
const SHELL = ['./', 'index.html', 'manifest.webmanifest', '../../patiens/icon-192.png', '../../patiens/icon-512.png', '../../patiens/icon-maskable-512.png', '../../patiens/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all([c.addAll(SHELL), c.add("/typsnitt/fell.woff2").catch(() => {})])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('patience-en-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !font) return;

  // själva sidan: hämta från nätet först (så att nya versioner syns), annars från cachen
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('index.html', copy)); return res; })
      .catch(() => caches.match('index.html')));
    return;
  }
  // allt annat (ikoner, typsnitt): från cachen först, och uppdatera i bakgrunden
  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
