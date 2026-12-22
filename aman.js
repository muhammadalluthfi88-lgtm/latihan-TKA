/* Pencegah tangkapan layar (deterrent). Aktif hanya di layar ujian dan pembahasan murid.
   Catatan: aplikasi web/PWA tidak bisa memblokir tombol screenshot ponsel; watermark membuat pelakunya bisa dikenali. */
(function(){
  'use strict';
  var akar = document.documentElement, aktif = false, tanda = null, tirai = null, teksTanda = '';

  var css = document.createElement('style');
  css.textContent = 'html.tkaAman body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}'
    + 'html.tkaAman input,html.tkaAman textarea{-webkit-user-select:text;user-select:text}'
    + 'html.tkaAman img{-webkit-user-drag:none;pointer-events:none}'
    + '#tkaTanda{position:fixed;inset:0;z-index:100000;pointer-events:none;background-repeat:repeat}'
    + '#tkaTirai{position:fixed;inset:0;z-index:100001;background:#0b2a5b;color:#fff;display:none;align-items:center;justify-content:center;text-align:center;padding:24px;font-size:18px;line-height:1.6;cursor:pointer}'
    + '#tkaTirai.on{display:flex}'
    + '@media print{html.tkaAman body>*{display:none!important}html.tkaAman body::after{content:"Soal ujian tidak boleh dicetak."}}';
  document.head.appendChild(css);

  function layarDijaga(){
    var u = document.getElementById('vUjian');
    return (!!u && !u.classList.contains('hide')) || !!document.querySelector('#vAlur:not(.hide) .tkaBody.lebar');
  }

  function gambarTanda(){
    var u = (window.ALUR && ALUR.user) || {};
    var siapa = [u.nama, u.kelas && 'Kelas ' + u.kelas, u.username].filter(Boolean).join(' · ') || 'Peserta TKA';
    var waktu = new Date().toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
    if (siapa + waktu === teksTanda) return;
    teksTanda = siapa + waktu;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180">'
      + '<g transform="rotate(-24 160 90)" fill="#1e3a8a" fill-opacity="0.13" font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">'
      + '<text x="160" y="84">' + esc(siapa) + '</text><text x="160" y="104">' + esc(waktu) + '</text></g></svg>';
    tanda.style.backgroundImage = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }

  function tutup(){ if (aktif) tirai.classList.add('on'); }
  function buka(){ tirai.classList.remove('on'); }

  function periksa(){
    var perlu = layarDijaga();
    if (perlu) {
      if (!tanda) {
        tanda = document.createElement('div'); tanda.id = 'tkaTanda'; tanda.setAttribute('aria-hidden', 'true');
        tirai = document.createElement('div'); tirai.id = 'tkaTirai';
        tirai.innerHTML = '<div><b>Layar disembunyikan</b><br>Dilarang mengambil tangkapan layar.<br>Ketuk untuk kembali.</div>';
        tirai.onclick = buka;
      }
      if (!tanda.parentNode) { document.body.appendChild(tanda); document.body.appendChild(tirai); }
      gambarTanda();
    } else if (aktif) { buka(); tanda.remove(); tirai.remove(); teksTanda = ''; }
    if (perlu !== aktif) { aktif = perlu; akar.classList.toggle('tkaAman', perlu); }
  }

  new MutationObserver(periksa).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  setInterval(function(){ if (aktif) gambarTanda(); }, 30000);

  // Pindah aplikasi, buka daftar aplikasi terbaru, atau alat potong layar: tutup soal.
  window.addEventListener('blur', tutup);
  window.addEventListener('focus', buka);
  window.addEventListener('pagehide', tutup);
  document.addEventListener('visibilitychange', function(){ document.hidden ? tutup() : buka(); });

  // Pintasan keyboard (laptop/komputer).
  function papan(e){
    if (!aktif) return;
    var k = String(e.key || '').toLowerCase();
    if (k === 'printscreen') {
      tutup();
      try { navigator.clipboard.writeText('').catch(function(){}); } catch (x) {}
    } else if ((e.ctrlKey || e.metaKey) && (k === 'p' || k === 's')) e.preventDefault();
    else if (e.metaKey && e.shiftKey) tutup();
  }
  document.addEventListener('keydown', papan, true);
  document.addEventListener('keyup', papan, true);

  ['copy', 'cut', 'contextmenu', 'dragstart'].forEach(function(n){
    document.addEventListener(n, function(e){ if (aktif) e.preventDefault(); }, true);
  });
  periksa();
})();
