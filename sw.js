// Netzwerk zuerst (Updates kommen sofort an), Cache als Offline-Reserve.
const CACHE = 'azurarp-v1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'engine.js', 'data.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // github.io teilt sich den Cache-Speicher: nur eigene alte Caches löschen
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('azurarp-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(fetch(request).then(res => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(request, copy)));
    }
    return res;
  }).catch(async () => (await caches.match(request, { ignoreSearch: true })) ||
    (request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
