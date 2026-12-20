/* Wajib menggunakan aplikasi PWA yang terpasang. Browser biasa tidak diberi akses. */
(function(){
  'use strict';
  var deferredPrompt = null;
  var sudahTerpasang = function(){
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator.standalone === true
      || (document.referrer || '').indexOf('android-app://') === 0;
  };

  // Jika dibuka dari ikon aplikasi (standalone), tidak perlu menampilkan gerbang.
  if (sudahTerpasang()) {
    window.__TKA_PWA_ALLOWED__ = true;
    return;
  }
  window.__TKA_PWA_ALLOWED__ = false;

  function platform(){
    var ua = navigator.userAgent || '';
    if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/android/i.test(ua)) return 'android';
    return 'desktop';
  }
  function panduan(){
    var p = platform();
    if (p === 'ios') return '<ol><li>Buka halaman ini menggunakan <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b>.</li><li>Pilih <b>Tambah ke Layar Utama</b>, lalu ketuk <b>Tambah</b>.</li><li>Tutup Safari, kemudian buka aplikasi TKA dari ikon di layar utama.</li></ol>';
    if (p === 'android') return '<ol><li>Pastikan halaman ini dibuka melalui <b>Google Chrome</b>.</li><li>Ketuk menu <b>⋮</b> di pojok kanan atas.</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li><li>Ketuk <b>Instal</b>, lalu tutup Chrome.</li><li>Buka TKA melalui ikon aplikasi yang sudah terpasang.</li></ol>';
    return '<ol><li>Buka alamat aplikasi melalui browser yang mendukung instalasi PWA (misalnya Chrome atau Edge).</li><li>Pilih menu browser <b>Instal aplikasi</b>.</li><li>Setelah terpasang, tutup browser dan buka TKA dari ikon aplikasi.</li></ol>';
  }
  function tampil(){
    if (!document.body || document.getElementById('ovPwa')) return;
    var overlay = document.createElement('div');
    overlay.id = 'ovPwa';
    overlay.className = 'ovTka';
    overlay.style.cssText = 'z-index:2147483647;position:fixed;inset:0;overflow:auto;';
    overlay.innerHTML = '<div class="bxTka" style="text-align:left;max-height:90vh;overflow:auto">'
      + '<div style="text-align:center"><span class="tkaBadge" style="font-size:20px;padding:8px 14px">TKA</span></div>'
      + '<h2 style="text-align:center;margin:12px 0 8px">Wajib Instal Aplikasi</h2>'
      + '<p class="sub" style="text-align:center">Aplikasi TKA hanya dapat digunakan melalui aplikasi yang sudah terpasang. Akses melalui browser tidak diizinkan.</p>'
      + '<div style="font-size:14px;line-height:1.65;color:#334155;margin:14px 0">' + panduan() + '</div>'
      + '<button class="go" id="pwaInstall" type="button" style="display:block;cursor:pointer">Instal Aplikasi Sekarang</button>'
      + '<p id="pwaStatus" style="font-size:13px;line-height:1.5;color:#475569;text-align:center;margin:12px 0 0">Setelah instalasi, tutup browser lalu buka aplikasi TKA dari ikon di layar utama.</p>'
      + '</div>';
    document.body.appendChild(overlay);
    var btn = document.getElementById('pwaInstall');
    var status = document.getElementById('pwaStatus');
    // Tombol selalu aktif. Prompt otomatis dipakai bila Chrome menyediakannya;
    // jika tidak, tombol menampilkan langkah instalasi manual.
    btn.disabled = false;
    btn.onclick = async function(){
      if (!deferredPrompt) {
        status.textContent = platform() === 'android'
          ? 'Chrome belum menampilkan dialog instalasi otomatis. Ketuk menu ⋮ di kanan atas, pilih "Instal aplikasi" atau "Tambahkan ke layar utama", lalu konfirmasi Instal.'
          : platform() === 'ios'
            ? 'Di iPhone/iPad, ketuk Bagikan di Safari, pilih Tambah ke Layar Utama, lalu ketuk Tambah.'
            : 'Prompt otomatis belum tersedia. Buka menu browser (⋮ atau ⋯), pilih "Instal aplikasi" atau "Install this site as an app", lalu konfirmasi.';
        return;
      }
      var promptEvent = deferredPrompt;
      deferredPrompt = null;
      btn.disabled = true;
      try {
        await promptEvent.prompt();
        var choice = await promptEvent.userChoice;
        if (choice && choice.outcome === 'accepted') {
          status.textContent = 'Permintaan instalasi diterima. Tunggu sampai selesai, tutup browser, lalu buka aplikasi dari ikon TKA.';
          btn.style.display = 'none';
        } else {
          status.textContent = 'Instalasi belum dilakukan. Ketuk menu browser ⋮ lalu pilih Instal aplikasi atau Tambahkan ke layar utama.';
          btn.disabled = false;
          btn.textContent = 'Cara Instal Aplikasi';
        }
      } catch (e) {
        status.textContent = 'Dialog instalasi tidak dapat dibuka. Gunakan menu browser ⋮ lalu pilih Instal aplikasi atau Tambahkan ke layar utama.';
        btn.disabled = false;
        btn.textContent = 'Cara Instal Aplikasi';
      }
    };
    if (!deferredPrompt) {
      status.textContent = 'Jika tombol tidak membuka dialog otomatis, gunakan menu Chrome ⋮ lalu pilih Instal aplikasi atau Tambahkan ke layar utama.';
    }
  }

  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault();
    deferredPrompt = e;
    if (document.getElementById('ovPwa')) {
      var b = document.getElementById('pwaInstall');
      if (b) { b.style.display = 'block'; b.disabled = false; b.textContent = 'Instal Aplikasi Sekarang'; }
      var st = document.getElementById('pwaStatus');
      if (st) st.textContent = 'Chrome siap menampilkan dialog instalasi. Ketuk tombol Instal Aplikasi Sekarang.';
    } else tampil();
  });
  window.addEventListener('appinstalled', function(){
    var status = document.getElementById('pwaStatus');
    if (status) status.textContent = 'Aplikasi berhasil diinstal. Tutup browser ini dan buka TKA dari ikon aplikasi. Halaman browser ini tetap tidak dapat digunakan.';
    var b = document.getElementById('pwaInstall');
    if (b) b.style.display = 'none';
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tampil, {once:true});
  else tampil();
})();
