/* Pencegah tangkapan layar (deterrent). Aktif hanya di layar ujian dan pembahasan murid.
   Catatan: aplikasi web/PWA tidak bisa memblokir tombol screenshot ponsel; jadi hanya ditampilkan peringatan. */
(function(){
  'use strict';
  var akar = document.documentElement, aktif = false, tirai = null;

  var css = document.createElement('style');
  css.textContent = 'html.tkaAman body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}'
    + 'html.tkaAman input,html.tkaAman textarea{-webkit-user-select:text;user-select:text}'
    + 'html.tkaAman img{-webkit-user-drag:none;pointer-events:none}'
    + '#tkaTirai{position:fixed;inset:0;z-index:100001;background:#b91c1c;color:#fff;display:none;align-items:center;justify-content:center;text-align:center;padding:24px;font-size:18px;line-height:1.6;}'
    + '#tkaTirai button{margin-top:8px;padding:12px 28px;border:0;border-radius:10px;background:#fff;color:#b91c1c;font-size:17px;font-weight:700}'
    + '#tkaTirai.on{display:flex}'
    + '@media print{html.tkaAman body>*{display:none!important}html.tkaAman body::after{content:"Soal ujian tidak boleh dicetak."}}';
  document.head.appendChild(css);

  function layarDijaga(){
    var u = document.getElementById('vUjian');
    return (!!u && !u.classList.contains('hide')) || !!document.querySelector('#vAlur:not(.hide) .tkaBody.lebar');
  }

  function tutup(){ if (aktif) tirai.classList.add('on'); }
  function buka(){ tirai.classList.remove('on'); }

  function periksa(){
    var perlu = layarDijaga();
    if (perlu === aktif) return;
    aktif = perlu; akar.classList.toggle('tkaAman', perlu);
    if (perlu) {
      if (!tirai) {
        tirai = document.createElement('div'); tirai.id = 'tkaTirai'; tirai.setAttribute('role', 'alertdialog');
        tirai.innerHTML = '<div><div style="font-size:72px;line-height:1">⚠️</div><b style="font-size:24px">DILARANG SCREENSHOT</b><p>Kamu tidak boleh mengambil tangkapan layar atau memotret soal.</p><button type="button">Saya mengerti</button></div>';
        tirai.querySelector('button').onclick = buka;
        document.body.appendChild(tirai);
      }
      tutup();   // peringatan muncul sekali setiap masuk layar ujian/pembahasan
    } else buka();
  }

  new MutationObserver(periksa).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });

  // Pintasan keyboard (laptop/komputer).
  function papan(e){
    if (!aktif) return;
    var k = String(e.key || '').toLowerCase();
    if (k === 'printscreen') {
      tutup();
      try { navigator.clipboard.writeText('').catch(function(){}); } catch (x) {}
    } else if ((e.ctrlKey || e.metaKey) && (k === 'p' || k === 's')) e.preventDefault();
    else if (e.metaKey && e.shiftKey) tutup();   // alat potong layar (Win/Cmd+Shift+S)
  }
  document.addEventListener('keydown', papan, true);
  document.addEventListener('keyup', papan, true);

  ['copy', 'cut', 'contextmenu', 'dragstart'].forEach(function(n){
    document.addEventListener(n, function(e){ if (aktif) e.preventDefault(); }, true);
  });
  periksa();
})();
