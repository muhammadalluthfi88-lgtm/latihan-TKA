// Service worker: aplikasi terbuka instan dari cache, lalu diperbarui diam-diam di latar belakang. API tidak pernah di-cache.
const CACHE = 'tka-v32';
const ASET = ['./', 'index.html', 'config.js', 'soal.js?v=32', 'paket.js?v=32', 'ujian.js?v=32', 'alur.js?v=32', 'pwa.js?v=32', 'hasil.js?v=32', 'laporan.js?v=32', 'kartu.js?v=32', 'dialog.js?v=32', 'peserta.js?v=32',
  'manifest.json', 'icon-192.png', 'icon-512.png', 'logo-sekolah.jpg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASET.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request).then(ada => {
    const jaringan = fetch(e.request).then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(() => ada);
    return ada || jaringan;
  })));
});
