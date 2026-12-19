// Service worker sederhana: simpan cangkang aplikasi; permintaan API tidak pernah di-cache.
const CACHE = 'tka-v17';
const ASET = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASET))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    const salinan = r.clone(); caches.open(CACHE).then(c => c.put(e.request, salinan)); return r;
  }).catch(() => caches.match(e.request)));
});
