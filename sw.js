// Service worker: aplikasi terbuka instan dari cache, lalu diperbarui diam-diam di latar belakang. API tidak pernah di-cache.
const CACHE = 'tka-v36';
const ASET = ['./', 'index.html', 'config.js', 'soal.js?v=36', 'paket.js?v=36', 'ujian.js?v=36', 'alur.js?v=36', 'pwa.js?v=36', 'hasil.js?v=36', 'laporan.js?v=36', 'kartu.js?v=36', 'dialog.js?v=36', 'peserta.js?v=36', 'aman.js?v=36', 'analisis.js?v=36',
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
