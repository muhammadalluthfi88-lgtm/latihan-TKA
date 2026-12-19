/* Cek pemasangan PWA saat aplikasi dibuka; jika belum terpasang, arahkan untuk memasang. */
(function(){
  var tunda = null;
  function terpasang(){
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true
      || document.referrer.indexOf('android-app://') === 0;
  }
  function simpan(k, v){ try { localStorage.setItem(k, v); } catch (e) {} }
  function baca(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }
  function sesi(k, v){ try { v === undefined ? null : sessionStorage.setItem(k, v); return sessionStorage.getItem(k); } catch (e) { return null; } }

  if (terpasang()) { simpan('tka_terpasang', '1'); return; }          // sudah dibuka sebagai aplikasi
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); tunda = e; if (sesi('tka_pwa_tutup') || baca('tka_terpasang') === '1') return; tutup(); tampil(); });
  window.addEventListener('appinstalled', function(){ simpan('tka_terpasang', '1'); tutup(); alert('Aplikasi berhasil dipasang. Buka dari layar utama.'); });

  function platform(){
    var u = navigator.userAgent || '';
    if (/iphone|ipad|ipod/i.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/android/i.test(u)) return 'android';
    return 'desktop';
  }
  function tutup(){ var e = document.getElementById('ovPwa'); if (e) e.remove(); }
  function panduan(){
    var p = platform();
    if (p === 'ios') return '<ol><li>Buka halaman ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambah ke Layar Utama</b>, lalu ketuk <b>Tambah</b>.</li></ol>';
    if (p === 'android') return '<ol><li>Ketuk menu <b>⋮</b> di pojok kanan atas Chrome.</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li><li>Ketuk <b>Instal</b>.</li></ol>';
    return '<ol><li>Klik ikon <b>Instal</b> di ujung kanan kolom alamat browser, atau menu <b>⋮</b> → <b>Instal aplikasi</b>.</li><li>Klik <b>Instal</b>.</li></ol>';
  }
  function tampil(){
    if (document.getElementById('ovPwa')) return;
    if (typeof UJ !== 'undefined' && UJ && UJ.s) return;               // jangan ganggu saat ujian berjalan
    var d = document.createElement('div'); d.id = 'ovPwa'; d.className = 'ovTka'; d.style.zIndex = 99997;
    d.innerHTML = '<div class="bxTka" style="text-align:left"><div style="text-align:center"><span class="tkaBadge" style="font-size:20px;padding:8px 14px">TKA</span></div>'
      + '<h2 style="text-align:center;margin:10px 0 6px">Pasang Aplikasi</h2>'
      + '<p class="sub" style="text-align:center">Aplikasi belum terpasang di perangkat ini. Pasang agar mudah dibuka dari layar utama dan tampil layar penuh seperti tes sebenarnya.</p>'
      + (tunda ? '' : '<div style="font-size:14px;line-height:1.6;color:#334155;margin-bottom:12px">' + panduan() + '</div>')
      + (tunda ? '<button class="go" id="pwaYa">Pasang Sekarang</button>' : '')
      + '<button class="go putih" id="pwaNanti">' + (tunda ? 'Nanti saja' : 'Mengerti') + '</button></div>';
    document.body.appendChild(d);
    var ya = document.getElementById('pwaYa');
    if (ya) ya.onclick = async function(){
      try { tunda.prompt(); var h = await tunda.userChoice; if (h && h.outcome === 'accepted') simpan('tka_terpasang', '1'); } catch (e) {}
      tunda = null; tutup();
    };
    document.getElementById('pwaNanti').onclick = function(){ sesi('tka_pwa_tutup', '1'); tutup(); };
  }
  // Tunggu sebentar: browser berbasis Chrome mengirim beforeinstallprompt setelah halaman dimuat.
  window.addEventListener('load', function(){
    setTimeout(function(){
      if (baca('tka_terpasang') === '1' || sesi('tka_pwa_tutup')) return;
      tampil();
    }, 1500);
  });
})();
