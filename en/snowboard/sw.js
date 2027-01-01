// Nätet först, så att ändringar syns direkt. Utan täckning används den sparade kopian.
const BOX = 'snow-en-1', FILES = ['./', '../../snowboard/600.woff2', '../../snowboard/800.woff2', 'manifest.webmanifest', '../../snowboard/icon-192.png', '../../snowboard/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(BOX).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('snow-en-') && n !== BOX).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const saved = () => caches.open(BOX).then((c) => c.match(e.request, { ignoreSearch: true }));
  const net = fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(BOX).then((c) => c.put(e.request, copy))); } return r; });
  // Segt nät i liften: vänta högst 2,5 sekunder om det finns en sparad kopia
  const slow = new Promise((ok) => setTimeout(ok, 2500)).then(saved).then((r) => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then((r) => r || Response.error())));
});
