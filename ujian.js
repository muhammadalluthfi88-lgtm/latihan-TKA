/* Pengerjaan soal oleh murid (Tahap 5) — memakai api(), esc(), $(), lihat(), gbr(), tutupModal() dari file lain */
var UJ = { s: null };

function bukaModalHtml(h){
  tutupModal();
  var m = document.createElement('div'); m.id = 'modal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.55);overflow:auto;padding:12px;z-index:10';
  m.innerHTML = h; document.body.appendChild(m);
}
function pad2(n){ return n < 10 ? '0' + n : '' + n; }
function mmss(d){
  d = Math.max(0, Math.round(d)); var j = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60), s = d % 60;
  return j ? j + ':' + pad2(m) + ':' + pad2(s) : m + ':' + pad2(s);
}
function parseMap(t){ try { var m = JSON.parse(t); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } }
function toast(t){
  var e = $('toast'); if (!e) { e = document.createElement('div'); e.id = 'toast'; document.body.appendChild(e); }
  e.textContent = t; e.className = 'on'; clearTimeout(e._t); e._t = setTimeout(function(){ e.className = ''; }, 4500);
}

/* ---------- Mulai & lanjut ---------- */
async function mulaiPaket(id){
  var r = await api('mulaiSesi', { idPaket: id }); if (!r.ok) return alert(r.pesan);
  tutupModal(); bukaUjian(r);
}
async function lanjutSesi(id){
  var r = await api('ambilSesi', { idSesi: id }); if (!r.ok) return alert(r.pesan);
  if (r.selesai) tampilHasil(r.hasil); else bukaUjian(r);
}
function bukaUjian(p){
  UJ = { s: p, i: 0, jwb: {}, kotor: {}, akhir: Date.now() + p.sisaDetik * 1000, timer: null, tunda: null, kirim: false, selesai: false };
  Object.keys(p.jawaban || {}).forEach(function(k){ UJ.jwb[k] = p.jawaban[k]; });
  try {   // cadangan lokal: jawaban yang belum sempat terkirim saat halaman ditutup/koneksi putus
    var c = JSON.parse(localStorage.getItem('tka_cad_' + p.idSesi) || '{}');
    Object.keys(c).forEach(function(id){
      if ((c[id] || '') !== (UJ.jwb[id] || '')) { if (c[id]) UJ.jwb[id] = c[id]; else delete UJ.jwb[id]; UJ.kotor[id] = true; }
    });
  } catch (e) {}
  $('vUjian').innerHTML = '<div class="top"><div><h1>' + esc(p.nama) + '</h1><p class="sub" id="uInfo" style="margin:0"></p></div><div id="uTimer" class="timer"></div></div>'
    + '<div id="uSoal" class="card"></div>'
    + '<div class="nav"><button id="uPrev" onclick="pindah(-1)">‹ Sebelumnya</button><span id="uSimpan" class="sub" style="margin:0"></span><button id="uNext" onclick="pindah(1)">Berikutnya ›</button></div>'
    + '<div id="uGrid" class="grid"></div>'
    + '<button class="go" style="margin-top:14px" onclick="akhiriUjian()">Selesai &amp; kumpulkan</button>';
  lihat('vUjian'); window.scrollTo(0, 0);
  tampilSoal(); detak(); UJ.timer = setInterval(detak, 1000);
  window.onbeforeunload = function(){ return 'Pengerjaan sedang berjalan.'; };
  if (Object.keys(UJ.kotor).length) jadwalSimpan();
}

/* ---------- Tampilan soal ---------- */
function jumlahTerjawab(){ return UJ.s.soal.filter(function(s){ return UJ.jwb[s.id]; }).length; }
function tampilSoal(){
  var s = UJ.s.soal[UJ.i], n = UJ.s.soal.length;
  $('uInfo').textContent = 'Soal ' + (UJ.i + 1) + ' dari ' + n + ' · ' + jumlahTerjawab() + ' terjawab';
  $('uSoal').innerHTML = lencanaJenis(s) + '<p style="white-space:pre-wrap;margin-top:0"><b>' + (UJ.i + 1) + '.</b> ' + esc(s.pertanyaan) + '</p>' + gbr(s.gambar)
    + (s.tipe === 'KATEGORI' ? htmlKategori(s) : htmlOpsi(s));
  $('uPrev').disabled = UJ.i === 0; $('uNext').disabled = UJ.i === n - 1;
  $('uGrid').innerHTML = UJ.s.soal.map(function(x, k){
    return '<button class="' + (UJ.jwb[x.id] ? 'jawab ' : '') + (k === UJ.i ? 'skrg' : '') + '" onclick="ke(' + k + ')">' + (k + 1) + '</button>';
  }).join('');
}
function ind(tipe, on){ return '<span class="ind ' + (tipe === 'MCMA' || tipe === 'KMP' ? 'kotak' : 'bulat') + (on ? ' on' : '') + '"></span>'; }
function lencanaJenis(s){
  if (s.tipe === 'PG') return '<span class="jenis pg">Pilihan Ganda · pilih 1 jawaban</span>';
  if (s.tipe === 'MCMA') return '<span class="jenis mc">Pilihan Ganda Kompleks · pilih lebih dari 1 jawaban</span>';
  return '<span class="jenis kt">Kategori · tentukan jawaban tiap pernyataan</span>';
}
function htmlOpsi(s){
  var pilih = (UJ.jwb[s.id] || '').split(',').filter(String), mc = s.tipe === 'MCMA';
  return s.opsi.map(function(o, k){
    var on = pilih.indexOf(o.label) >= 0;
    return '<div class="opt' + (on ? ' on' : '') + (mc ? ' kmpl' : '') + '" onclick="pilihOpsi(\'' + esc(s.id) + '\',\'' + esc(o.label) + '\')">'
      + ind(s.tipe, on) + '<span class="hl">' + String.fromCharCode(65 + k) + '.</span><span>' + esc(o.teks) + gbr(o.gambar) + '</span></div>';
  }).join('');
}
function daftarKat(s){ return s.kategori || [{ label: 'B', teks: 'Benar' }, { label: 'S', teks: 'Salah' }]; }
// Tabel: baris = pernyataan, kolom = kategori. Setiap pernyataan hanya bisa memilih satu kategori (tombol bulat).
function htmlKategori(s){
  var map = parseMap(UJ.jwb[s.id]), kat = daftarKat(s), tp = 'BS';
  return '<div class="tabelkat"><table class="tkat"><thead><tr><th>Pernyataan</th>' + kat.map(function(k){ return '<th>' + esc(k.teks) + '</th>'; }).join('') + '</tr></thead><tbody>'
    + s.pernyataan.map(function(p){
      var cur = String(map[p.urutan] || '').split(',');
      return '<tr><td style="white-space:pre-wrap">' + esc(p.urutan) + '. ' + esc(p.teks) + '</td>'
        + kat.map(function(k){
          return '<td class="c" onclick="pilihKat(\'' + esc(s.id) + '\',' + Number(p.urutan) + ',\'' + esc(k.label) + '\')">' + ind(tp, cur.indexOf(k.label) >= 0) + '</td>';
        }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>';
}
function soalById(id){ return UJ.s.soal.filter(function(s){ return s.id === id; })[0]; }
function pilihOpsi(id, label){
  var s = soalById(id), cur = (UJ.jwb[id] || '').split(',').filter(String), v;
  if (s.tipe === 'PG') v = cur[0] === label ? '' : label;
  else { var i = cur.indexOf(label); if (i >= 0) cur.splice(i, 1); else cur.push(label); v = cur.sort().join(','); }
  setJawaban(id, v);
}
function pilihKat(id, urutan, label){
  var s = soalById(id), map = parseMap(UJ.jwb[id]), cur = String(map[urutan] || '').split(',').filter(String);
  cur = cur[0] === label ? [] : [label]; // satu pernyataan = satu kategori
  if (cur.length) map[urutan] = cur.sort().join(','); else delete map[urutan];
  setJawaban(id, Object.keys(map).length ? JSON.stringify(map) : '');
}
function setJawaban(id, v){
  if (UJ.selesai) return;
  if (v) UJ.jwb[id] = v; else delete UJ.jwb[id];
  UJ.kotor[id] = true;
  try { localStorage.setItem('tka_cad_' + UJ.s.idSesi, JSON.stringify(UJ.jwb)); } catch (e) {}
  tampilSoal(); jadwalSimpan();
}
function pindah(d){ ke(UJ.i + d); }
function ke(i){
  if (i < 0 || i >= UJ.s.soal.length) return;
  UJ.i = i; tampilSoal(); window.scrollTo(0, 0); kirimJawaban();
}

/* ---------- Simpan otomatis (diam-diam, tanpa animasi loading) ---------- */
function setStatus(t){ var e = $('uSimpan'); if (e) e.textContent = t; }
function jadwalSimpan(){ setStatus('Menyimpan...'); clearTimeout(UJ.tunda); UJ.tunda = setTimeout(kirimJawaban, 700); }
async function kirimJawaban(){
  clearTimeout(UJ.tunda);
  var sesi = UJ.s;
  if (!sesi || UJ.kirim || UJ.selesai) return;
  var ids = Object.keys(UJ.kotor); if (!ids.length) { cekTertahan(); return setStatus('Tersimpan ✓'); }
  UJ.kirim = true;
  var kirim = ids.map(function(id){ return { id: id, j: UJ.jwb[id] || '' }; }), r = null;
  try { r = await api('simpanJawaban', { idSesi: sesi.idSesi, jawaban: kirim }, true, 15000); } catch (e) {}
  if (UJ.s !== sesi) return;               // sudah keluar atau pindah pengerjaan
  UJ.kirim = false;
  if (r && !r.ok && harusKeluar(r)) { alert(r.pesan); return keluarUjian(); }
  if (r && r.ditutup) {                     // ditutup server: jawaban JANGAN dianggap tersimpan
    if (!UJ.selesai) waktuHabis(); return;
  }
  if (!r || !r.ok) {
    UJ.galat = true; setStatus('Gagal menyimpan, mencoba lagi...'); cekTertahan();
    UJ.tunda = setTimeout(kirimJawaban, 3000); return;
  }
  UJ.galat = false;
  kirim.forEach(function(x){ if ((UJ.jwb[x.id] || '') === x.j) delete UJ.kotor[x.id]; });
  UJ.sejak = Object.keys(UJ.kotor).length ? Date.now() : 0;
  cekTertahan();
  if (UJ.sejak) jadwalSimpan(); else setStatus('Tersimpan ✓');
}
// Hanya reset guru atau login kedaluwarsa yang mengeluarkan murid; gangguan server dicoba lagi.
function harusKeluar(r){ return /^Sesi|direset/.test(r.pesan || ''); }
/* Peringatan besar bila jawaban tertahan di perangkat. */
function cekTertahan(){
  var e = $('uBelum'), n = UJ.s ? Object.keys(UJ.kotor).length : 0;
  if (n && !UJ.sejak) UJ.sejak = Date.now();
  if (!n) { UJ.sejak = 0; UJ.galat = false; }
  if (!n || !(UJ.galat || Date.now() - UJ.sejak > 15000)) { if (e) e.remove(); return; }
  if (!e) {
    e = document.createElement('div'); e.id = 'uBelum'; e.setAttribute('role', 'alert');
    e.innerHTML = '<b></b>Jangan tutup aplikasi. Periksa jaringan internet dan pastikan sambungan internet lancar.<button type="button" onclick="kirimJawaban()">Kirim ulang sekarang</button>';
    $('vUjian').appendChild(e);
  }
  e.querySelector('b').textContent = n + ' jawaban belum terkirim';
}
window.addEventListener('online', function(){ kirimJawaban(); });

/* ---------- Timer ---------- */
function detak(){
  if (!UJ.s || UJ.selesai) return;
  var sisa = Math.round((UJ.akhir - Date.now()) / 1000), t = $('uTimer');
  if (t) { t.textContent = mmss(sisa); t.className = 'timer' + (sisa <= 300 ? ' warn' : ''); }
  cekTertahan();
  if (sisa <= 0) waktuHabis();
}
function waktuHabis(){
  if (UJ.selesai) return;
  $('uSoal').innerHTML = '<p style="text-align:center"><b>Waktu habis.</b><br>Jawaban sedang dikumpulkan. Jangan tutup halaman ini.</p>';
  kumpulkan(true);
}
function akhiriUjian(){
  var kosong = UJ.s.soal.length - jumlahTerjawab();
  if (!confirm((kosong ? kosong + ' soal belum dijawab. ' : 'Semua soal sudah dijawab. ') + 'Kumpulkan sekarang? Jawaban tidak bisa diubah lagi.')) return;
  kumpulkan(false);
}
async function kumpulkan(otomatis){
  UJ.selesai = true; clearInterval(UJ.timer); clearTimeout(UJ.tunda);
  var sesi = UJ.s;
  while (sesi && UJ.s === sesi) {
    var r = null;
    var daftar = Object.keys(UJ.kotor).map(function(id){ return { id: id, j: UJ.jwb[id] || '' }; });
    try { r = await api('selesaiSesi', { idSesi: sesi.idSesi, jawaban: daftar }, false, 30000); } catch (e) {}
    if (r && r.ok) { r.tidakMasuk = catatTertahan(sesi.idSesi, r.tidakMasuk); return tampilHasil(r); }
    if (r && harusKeluar(r)) { alert(r.pesan); return keluarUjian(); }
    if (!otomatis) { UJ.selesai = false; UJ.timer = setInterval(detak, 1000); return alert('Gagal mengumpulkan. Periksa koneksi lalu coba lagi.'); }
    UJ.galat = true; cekTertahan();
    await new Promise(function(ok){ setTimeout(ok, 3000); });   // waktu habis: terus coba sampai terkirim
  }
}
/* Cadangan di perangkat hanya dihapus bila server memastikan semua jawaban diterima. */
function catatTertahan(idSesi, tidakMasuk){
  var n = (tidakMasuk || []).length;
  if (!n) { try { localStorage.removeItem('tka_cad_' + idSesi); } catch (e) {} }
  return n;
}
function htmlTertahan(n){
  return n ? '<div class="tkaTertahan" role="alert"><b>' + Number(n) + ' jawaban tidak masuk ke nilai</b> karena terlambat terkirim. Jawaban masih tersimpan di perangkat ini. Jangan hapus data aplikasi. Pastikan sambungan internet lancar sebelum mengerjakan lagi.</div>' : '';
}
function keluarUjian(){
  if (UJ.timer) clearInterval(UJ.timer);
  clearTimeout(UJ.tunda); window.onbeforeunload = null; UJ.s = null;
  lihat('vMurid'); segarkanMurid(); cekSesiBerjalan();
}
async function segarkanMurid(){
  var r = await api('ringkasanMurid', {}, true); if (!r.ok) return;
  $('mTot').textContent = r.totalPercobaan; $('mRata').textContent = r.rataRata; $('mMax').textContent = r.tertinggi; $('mLast').textContent = r.terakhir;
}

// Peringatan besar di tengah layar (ikon alert merah di atas teks).
function peringatanKeluar(){
  if (document.getElementById('ovKeluar')) return;
  if (!document.getElementById('cssKeluar')) {
    var st = document.createElement('style'); st.id = 'cssKeluar';
    st.textContent = '#ovKeluar{position:fixed;inset:0;z-index:99999;background:rgba(127,29,29,.55);display:flex;align-items:center;justify-content:center;padding:20px}'
      + '#ovKeluar .bx{background:#fff;border:4px solid #dc2626;border-radius:22px;max-width:380px;width:100%;padding:26px 22px 22px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.45);animation:kgoyang .5s}'
      + '#ovKeluar svg{width:110px;height:110px;display:block;margin:0 auto 12px}'
      + '#ovKeluar h2{margin:0 0 8px;color:#b91c1c;font-size:24px;letter-spacing:.5px}'
      + '#ovKeluar p{margin:0 0 20px;color:#7f1d1d;font-size:17px;line-height:1.5}'
      + '#ovKeluar button{background:#dc2626;color:#fff;border:0;border-radius:14px;padding:14px 20px;font-size:17px;font-weight:700;width:100%;cursor:pointer}'
      + '@keyframes kgoyang{0%,100%{transform:translateX(0)}20%{transform:translateX(-10px)}40%{transform:translateX(10px)}60%{transform:translateX(-6px)}80%{transform:translateX(6px)}}';
    document.head.appendChild(st);
  }
  var d = document.createElement('div'); d.id = 'ovKeluar';
  d.innerHTML = '<div class="bx" role="alertdialog" aria-modal="true">'
    + '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8 L94 88 H6 Z" fill="#dc2626" stroke="#991b1b" stroke-width="4" stroke-linejoin="round"/>'
    + '<rect x="45" y="34" width="10" height="30" rx="5" fill="#fff"/><circle cx="50" cy="75" r="6" fill="#fff"/></svg>'
    + '<h2>PERINGATAN!</h2>'
    + '<p>Kamu sempat meninggalkan halaman ujian.<br>Tetap di halaman ini ya.</p>'
    + '<button type="button">Mengerti, lanjut mengerjakan</button></div>';
  d.querySelector('button').onclick = function(){ d.remove(); };
  document.body.appendChild(d);
}
// Peringatan saat murid berpindah aplikasi/tab di tengah ujian + sinkron waktu dengan server.
document.addEventListener('visibilitychange', async function(){
  if (!UJ.s || UJ.selesai || document.hidden) return;
  peringatanKeluar();
  try { if (UJ.s.getar && navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
  try {
    var r = await api('ambilSesi', { idSesi: UJ.s.idSesi }, true);
    if (!UJ.s) return;
    if (r.selesai) { if (Object.keys(UJ.kotor).length) kumpulkan(true); else { UJ.selesai = true; clearInterval(UJ.timer); tampilHasil(r.hasil); } }
    else if (r.ok) UJ.akhir = Date.now() + r.sisaDetik * 1000;
    else { alert(r.pesan); keluarUjian(); }
  } catch (e) {}
});

/* ---------- Hasil & pembahasan ---------- */
function namaKat(label, s){
  var kat = s.kategori || [{ label: 'B', teks: 'Benar' }, { label: 'S', teks: 'Salah' }];
  return String(label || '').split(',').filter(String).map(function(l){
    var k = kat.filter(function(x){ return x.label === l; })[0]; return k ? k.teks : l;
  }).join(' + ') || '(kosong)';
}
function htmlReview(r){
  return r.map(function(s, n){
    var tanda = s.kosong ? '<span class="badge b-draf">Kosong</span>' : (s.skor === 1 ? '<span class="badge b-aktif">Benar</span>' : '<span class="badge b-nonaktif">' + (s.skor > 0 ? 'Sebagian' : 'Salah') + '</span>');
    var isi;
    if (s.tipe === 'KATEGORI') {
      var ans = parseMap(s.jawaban), kat = s.kategori || [{ label: 'B', teks: 'Benar' }, { label: 'S', teks: 'Salah' }], tp = 'BS';
      isi = '<div class="tabelkat"><table class="tkat"><thead><tr><th>Pernyataan</th>' + kat.map(function(k){ return '<th>' + esc(k.teks) + '</th>'; }).join('') + '</tr></thead><tbody>'
        + s.pernyataan.map(function(p){
          var cur = String(ans[p.urutan] || '').split(','), key = p.kunci.split(',');
          return '<tr><td style="white-space:pre-wrap">' + esc(p.urutan) + '. ' + esc(p.teks) + '</td>' + kat.map(function(k){
            var pil = cur.indexOf(k.label) >= 0, kk = key.indexOf(k.label) >= 0;
            return '<td class="c ' + (kk ? 'bn' : (pil ? 'sl' : '')) + '">' + ind(tp, pil) + (kk ? '<small>✓ kunci</small>' : '') + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>';
    } else {
      var pilih = String(s.jawaban || '').split(','), mc = s.tipe === 'MCMA';
      isi = s.opsi.map(function(o, k){
        var on = pilih.indexOf(o.label) >= 0, cls = o.benar ? ' bn' : (on ? ' sl' : '');
        return '<div class="opt' + cls + '" style="cursor:default">' + ind(s.tipe, on) + '<span class="hl">' + String.fromCharCode(65 + k) + '.</span><span>' + esc(o.teks) + gbr(o.gambar)
          + (on ? ' <small>(jawabanmu)</small>' : '') + (o.benar ? ' <small>✓ kunci</small>' : '') + '</span></div>';
      }).join('');
    }
    return '<div class="card" style="margin-top:12px">' + lencanaJenis(s) + '<p style="white-space:pre-wrap;margin-top:0"><b>' + (n + 1) + '.</b> ' + esc(s.pertanyaan) + ' ' + tanda + '</p>' + gbr(s.gambar) + isi
      + (s.pembahasan ? '<div class="m" style="margin-top:8px;background:#f8fafc;padding:10px;border-radius:10px;white-space:pre-wrap"><b>Pembahasan:</b> ' + esc(s.pembahasan) + '</div>' : '') + '</div>';
  }).join('');
}
function tampilHasil(h){
  if (UJ.timer) clearInterval(UJ.timer);
  clearTimeout(UJ.tunda); window.onbeforeunload = null; UJ.s = null;
  var warna = h.nilai >= 75 ? '#15803d' : (h.nilai >= 50 ? '#b45309' : '#b91c1c');
  var st = function(a, b){ return '<div class="stat"><b>' + a + '</b><span>' + b + '</span></div>'; };
  $('vUjian').innerHTML = '<div class="card" style="text-align:center"><h1>' + esc(h.nama) + '</h1><p class="sub">Percobaan ke-' + h.percobaanKe + ' · waktu ' + mmss(h.durasi) + '</p>'
    + '<div style="font-size:56px;font-weight:700;color:' + warna + ';line-height:1.1">' + esc(h.nilai) + '</div><p class="sub">Nilai</p>'
    + '<div class="stats" style="grid-template-columns:repeat(3,1fr)">' + st(h.benar, 'Benar') + st(h.salah, 'Salah') + st(h.kosong, 'Kosong') + '</div>'
    + (h.reviewDitunda ? '<p class="sub" style="margin-top:14px">Pembahasan simulasi dibuka setelah jadwal ditutup. Lihat lagi nanti lewat menu Riwayat.</p>' : '')
    + '<button class="go" style="margin-top:14px" onclick="keluarUjian()">Kembali ke beranda</button></div>'
    + (h.review ? '<h2>Pembahasan</h2>' + htmlReview(h.review) + '<button class="go" style="margin:14px 0" onclick="keluarUjian()">Kembali ke beranda</button>' : '');
  lihat('vUjian'); window.scrollTo(0, 0);
}

/* ---------- Riwayat & banner "lanjutkan" ---------- */
async function bukaRiwayat(){
  var r = await api('riwayatMurid'); if (!r.ok) return alert(r.pesan);
  bukaModalHtml('<div class="card" style="max-width:640px;margin:0 auto"><h1>Riwayat</h1><p class="sub">Hasil pengerjaan kamu. Ketuk untuk melihat detail.</p>'
    + (r.riwayat.map(function(x){
      return '<div class="row" style="cursor:pointer" onclick="lihatHasil(\'' + esc(x.idSesi) + '\')"><div class="n">' + esc(x.paket) + '<span class="badge b-aktif">Nilai ' + esc(x.nilai) + '</span></div>'
        + '<div class="m" style="margin:2px 0 0">' + (x.jenis === 'simulasi' ? 'Simulasi' : 'Latihan') + ' · percobaan ke-' + x.percobaanKe + ' · ' + esc(x.waktu.slice(0, 16)) + '<br>Benar ' + x.benar + ' · Salah ' + x.salah + ' · Kosong ' + x.kosong + '</div></div>';
    }).join('') || '<p class="sub">Belum ada pengerjaan yang selesai.</p>')
    + '<button class="go" style="background:#fff;color:#1e40af;border:1px solid #c7d2fe;margin-top:8px" onclick="tutupModal()">Tutup</button></div>');
}
async function lihatHasil(id){
  var r = await api('hasilSesi', { idSesi: id }); if (!r.ok) return alert(r.pesan);
  tutupModal(); tampilHasil(r);
}
async function cekSesiBerjalan(){
  var b = $('mBanner'); if (!b) return;
  var r; try { r = await api('sesiBerjalan', {}, true); } catch (e) { return; }
  if (!r.ok || !r.berjalan.length) { b.innerHTML = ''; b.className = 'hide'; return; }
  var x = r.berjalan[0]; b.className = '';
  b.innerHTML = '<div class="row" style="border-left:4px solid #b45309"><div class="n">Pengerjaan sedang berjalan</div><div class="m">' + esc(x.paket) + ' · sisa waktu ' + mmss(x.sisaDetik)
    + '</div><button onclick="lanjutSesi(\'' + esc(x.idSesi) + '\')" style="background:#1e40af;color:#fff;border-color:#1e40af">Lanjutkan</button></div>';
}
