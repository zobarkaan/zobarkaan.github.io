// Cosmivore: çevrimdışı çalışma. Önce önbellekten verir, arkada yenisini indirir; güncelleme bir sonraki açılışta görünür.
const CACHE = 'cosmivore-v4';
const FILES = ['./', 'index.html', 'three.module.min.js', 'diller.js', 'online.js', 'oxanium-latin.woff2', 'oxanium-latin-ext.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(u.search ? u.pathname : e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
