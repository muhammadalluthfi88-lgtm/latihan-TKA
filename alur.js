/* Alur peserta ala TKA: login → identitas → token → ujian → hasil (bisa mengulang).
   Murid tidak memilih paket: yang dikerjakan adalah paket yang diaktifkan guru. Dimuat setelah ujian.js (menimpa beberapa fungsinya). */
var ALUR = { user: null, data: null, id: null };   // id = { nama, lahir } yang diketik peserta

function tombolKeluar(){ return '<button class="tkaBtnK" onclick="keluar()">Keluar</button>'; }
function headerTka(kanan, sub){
  return '<div class="tkaHead"><div class="tkaLogo"><span class="tkaBadge">TKA</span><div><b>Tes Kemampuan Akademik</b><small>' + esc(sub || 'Latihan · UPT SD Negeri 164 Gresik') + '</small></div></div><div class="tkaKanan">' + (kanan || '') + '</div></div>';
}
function halAlur(isi, kanan, lebar){
  $('vAlur').innerHTML = headerTka(kanan) + '<div class="tkaBody' + (lebar ? ' lebar' : '') + '">' + isi + '</div>';
  lihat('vAlur'); window.scrollTo(0, 0);
}
function bersihOverlay(){ ['ovKeluar', 'ovKumpul'].forEach(function(i){ var e = $(i); if (e) e.remove(); }); }

/* ---------- Titik masuk setelah login ---------- */
async function alurMurid(user){
  if (user) { if (!ALUR.user || ALUR.user.username !== user.username) ALUR.id = null; ALUR.user = user; }
  window.onbeforeunload = null; bersihOverlay();
  halAlur('<div class="tkaKartu"><p class="sub" style="text-align:center;margin:0">Memuat data tes...</p></div>', tombolKeluar());
  var r;
  try { r = await api('paketAktif'); }
  catch (e) { return halAlur('<div class="tkaKartu tengah"><h2>Gagal terhubung</h2><p class="sub">Periksa koneksi internet lalu coba lagi.</p><button class="go" onclick="alurMurid()">Coba lagi</button></div>', tombolKeluar()); }
  if (!r.ok) return halAlur('<div class="tkaKartu tengah"><h2>Terjadi kendala</h2><p class="sub">' + esc(r.pesan) + '</p><button class="go" onclick="alurMurid()">Coba lagi</button></div>', tombolKeluar());
  ALUR.data = r;
  if (!r.ada) return halAlur('<div class="tkaKartu tengah"><h2>Belum ada tes yang diaktifkan</h2><p class="sub">Tunggu arahan guru, lalu muat ulang halaman ini.</p><button class="go" onclick="alurMurid()">Muat ulang</button></div>', tombolKeluar());
  if (r.berjalan) return lanjutSesi(r.berjalan);       // masih ada pengerjaan yang belum dikumpulkan
  if (r.terakhir) return halHasilRingkas();
  halIdentitas();
}

/* ---------- 1. Data peserta: ketik ulang nama (diperiksa) + tanggal lahir (3 dropdown) ---------- */
function normNama(s){ return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
var BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
function opsiTanggal(sel){
  var h = '<option value="">Tanggal</option>'; for (var i = 1; i <= 31; i++) h += '<option value="' + i + '"' + (Number(sel) === i ? ' selected' : '') + '>' + i + '</option>';
  return h;
}
function opsiBulan(sel){
  var h = '<option value="">Bulan</option>'; BULAN.forEach(function(b, i){ h += '<option value="' + (i + 1) + '"' + (Number(sel) === i + 1 ? ' selected' : '') + '>' + b + '</option>'; });
  return h;
}
function opsiTahun(sel){
  var y = new Date().getFullYear(), h = '<option value="">Tahun</option>';
  for (var i = y - 5; i >= y - 20; i--) h += '<option value="' + i + '"' + (Number(sel) === i ? ' selected' : '') + '>' + i + '</option>';
  return h;
}
function halIdentitas(){
  var i = ALUR.id || {}, m = String(i.lahir || '').match(/^(\d{4})-(\d{2})-(\d{2})$/) || [];
  var nama = (ALUR.user && ALUR.user.nama) || '';
  halAlur('<div class="tkaKartu"><h2>Data Peserta</h2><p class="sub">Lengkapi data berikut sebelum memulai tes.</p>'
    + '<label class="tkaLbl">Nama Lengkap</label><div class="tkaNamaBox">' + esc(nama) + '</div>'
    + '<label class="tkaLbl" for="aNama">Ketik ulang nama lengkap sesuai tulisan di atas</label><input id="aNama" placeholder="Ketik nama lengkap" autocomplete="off" autocapitalize="words" value="' + esc(i.ketik || '') + '">'
    + '<label class="tkaLbl">Tanggal Lahir</label><div class="tkaLahir"><select id="aTgl">' + opsiTanggal(m[3]) + '</select><select id="aBln">' + opsiBulan(m[2]) + '</select><select id="aThn">' + opsiTahun(m[1]) + '</select></div>'
    + '<div id="aPesan" class="err" style="min-height:20px;font-size:14px"></div>'
    + '<button class="go" onclick="lanjutIdentitas()">Lanjut ›</button></div>', tombolKeluar());
  $('aNama').addEventListener('keydown', function(e){ if (e.key === 'Enter') lanjutIdentitas(); });
}
function lanjutIdentitas(){
  var nama = (ALUR.user && ALUR.user.nama) || '', ketik = $('aNama').value;
  var tg = $('aTgl').value, bl = $('aBln').value, th = $('aThn').value;
  if (!ketik.trim()) { $('aPesan').textContent = 'Ketik ulang nama lengkap kamu.'; return; }
  if (nama && normNama(ketik) !== normNama(nama)) { $('aPesan').textContent = 'Nama yang diketik belum sesuai dengan nama di atas.'; return; }
  if (!tg || !bl || !th) { $('aPesan').textContent = 'Lengkapi tanggal, bulan, dan tahun lahir.'; return; }
  var z = function(n){ return ('0' + n).slice(-2); };
  ALUR.id = { nama: nama || ketik.trim(), ketik: ketik.trim(), lahir: th + '-' + z(bl) + '-' + z(tg) };
  halToken();
}

/* ---------- 2. Token (ditampilkan di halaman, peserta mengetik ulang) ---------- */
function tglIndo(s){
  var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return s || '-';
  return Number(m[3]) + ' ' + BULAN[Number(m[2]) - 1] + ' ' + m[1];
}
function halToken(pesan){
  var d = ALUR.data, p = d.paket, brs = function(a, b){ return '<tr><td>' + a + '</td><td>' + b + '</td></tr>'; };
  halAlur('<div class="tkaKartu"><h2>Konfirmasi Tes</h2>'
    + '<table class="tkaInfo">' + brs('Nama Peserta', esc(ALUR.id.nama)) + brs('Tanggal Lahir', esc(tglIndo(ALUR.id.lahir))) + brs('Tes', esc(p.nama))
    + brs('Mata Pelajaran', esc(p.mapel)) + brs('Jumlah Soal', p.jumlahSoal + ' soal') + brs('Waktu', p.durasi + ' menit') + '</table>'
    + '<div class="tkaTokenBox"><small>TOKEN TES</small><b>' + esc(d.token) + '</b></div>'
    + '<label class="tkaLbl" for="aToken">Masukkan token</label><input id="aToken" class="tkaTokenIn" maxlength="10" autocomplete="off" autocapitalize="characters" placeholder="Ketik token di atas">'
    + '<div id="aPesan" class="err" style="min-height:20px;font-size:14px">' + esc(pesan || '') + '</div>'
    + '<button class="go" id="aMulai" onclick="cekToken()">Mulai Tes ›</button>'
    + '<button class="tkaLink" onclick="halIdentitas()">‹ Ubah data peserta</button></div>', tombolKeluar());
  $('aToken').addEventListener('keydown', function(e){ if (e.key === 'Enter') cekToken(); });
}
async function cekToken(){
  var v = $('aToken').value.trim().toUpperCase();
  if (!v) { $('aPesan').textContent = 'Token belum diisi.'; return; }
  if (v !== String(ALUR.data.token).toUpperCase()) { $('aPesan').textContent = 'Token salah. Periksa lagi lalu ketik ulang.'; return; }
  $('aMulai').disabled = true;
  try {
    var r = await api('mulaiSesi', { idPaket: ALUR.data.paket.id });
    if (!r.ok) { $('aPesan').textContent = r.pesan; $('aMulai').disabled = false; return; }
    bukaUjian(r);
  } catch (e) { $('aPesan').textContent = 'Gagal terhubung. Coba lagi.'; $('aMulai').disabled = false; }
}

/* ---------- Mengulang ---------- */
async function alurUlang(){
  var r = await api('paketAktif'); if (!r.ok) return alert(r.pesan);
  ALUR.data = r;
  if (!r.ada) return alurMurid();
  if (r.berjalan) return lanjutSesi(r.berjalan);
  if (!r.bisaMulai) return alert(r.alasan);
  ALUR.id ? halToken() : halIdentitas();
}

/* ---------- Hasil ---------- */
var TOMBOL_BAGI = '<button class="go putih" onclick="bagikanHasil()">Bagikan Hasil</button>';
// Teks disusun dari angka ringkasan saja (bukan dari isi halaman), jadi soal dan pembahasan tidak ikut terbagikan.
function siapkanBagi(paket, h){
  ALUR.bagi = ['*Hasil Tes Kemampuan Akademik*', 'Nama: ' + ((ALUR.user && ALUR.user.nama) || '-'), 'Tes: ' + paket,
    'Percobaan ke-' + h.percobaanKe, 'Nilai: ' + h.nilai, 'Benar ' + h.benar + ' · Salah ' + h.salah + ' · Kosong ' + h.kosong].join('\n');
}
async function bagikanHasil(){
  var teks = ALUR.bagi; if (!teks) return;
  if (navigator.share) {
    try { return await navigator.share({ text: teks }); }
    catch (e) { if (e && e.name === 'AbortError') return; }   // dibatalkan pengguna
  }
  window.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank', 'noopener');
}
function warnaNilai(n){ return n >= 75 ? '#15803d' : (n >= 50 ? '#b45309' : '#b91c1c'); }
function kotakStat(a, b){ return '<div class="stat"><b>' + a + '</b><span>' + b + '</span></div>'; }
function htmlRingkas(r){
  if (!r) return '';
  return '<div class="ringkasBox"><b>Ringkasan Nilai</b><span class="sub" style="margin:0"> · ' + r.jumlah + ' kali mengerjakan</span>'
    + '<div class="stats" style="grid-template-columns:repeat(3,1fr);margin-top:8px">' + kotakStat(r.tertinggi, 'Tertinggi') + kotakStat(r.terendah, 'Terendah') + kotakStat(r.rata, 'Rata-rata') + '</div></div>';
}
function halHasilRingkas(){
  var d = ALUR.data, t = d.terakhir;
  siapkanBagi(d.paket.nama, t);
  halAlur('<div class="tkaKartu tengah"><h2>Hasil Tes</h2><p class="sub" style="margin-bottom:2px"><b>' + esc(d.paket.nama) + '</b></p><p class="sub">Pengerjaan terakhir · percobaan ke-' + t.percobaanKe + '</p>'
    + '<div class="nilaiBesar" style="color:' + warnaNilai(t.nilai) + '">' + esc(t.nilai) + '</div><p class="sub">Nilai</p>'
    + '<div class="stats" style="grid-template-columns:repeat(3,1fr);margin-bottom:14px">' + kotakStat(t.benar, 'Benar') + kotakStat(t.salah, 'Salah') + kotakStat(t.kosong, 'Kosong') + '</div>'
    + '<div id="tertahan"></div>' + htmlRingkas(d.ringkas)
    + (d.bisaMulai ? '<button class="go" onclick="alurUlang()">Kerjakan Ulang</button>' : '<p class="sub" style="color:#b45309">' + esc(d.alasan) + '</p>')
    + '<button class="go putih" onclick="lihatHasil(\'' + esc(t.idSesi) + '\')">Lihat Pembahasan</button>' + TOMBOL_BAGI + '</div>', tombolKeluar());
  periksaCadangan(t.idSesi);
}
/* Aplikasi sempat ditutup sebelum jawaban terkirim: tanyakan ke server apa saja yang belum masuk. */
async function periksaCadangan(idSesi){
  var c = muatJson('tka_cad_' + idSesi), daftar = Object.keys(c).map(function(id){ return { id: id, j: c[id] }; });
  if (!daftar.length) return;
  try {
    var r = await api('selesaiSesi', { idSesi: idSesi, jawaban: daftar }, true, 30000);
    if (!r.ok) return;
    var n = catatTertahan(idSesi, r.tidakMasuk), e = $('tertahan'); if (e) e.innerHTML = htmlTertahan(n);
  } catch (e) {}
}
function tampilHasil(h){
  if (UJ.timer) clearInterval(UJ.timer);
  clearTimeout(UJ.tunda); window.onbeforeunload = null; UJ.s = null; bersihOverlay();
  siapkanBagi(h.nama, h);
  halAlur('<div class="tkaKartu tengah"><h2>' + esc(h.nama) + '</h2><p class="sub">Percobaan ke-' + h.percobaanKe + ' · waktu ' + mmss(h.durasi) + '</p>'
    + '<div class="nilaiBesar" style="color:' + warnaNilai(h.nilai) + '">' + esc(h.nilai) + '</div><p class="sub">Nilai</p>'
    + '<div class="stats" style="grid-template-columns:repeat(3,1fr);margin-bottom:14px">' + kotakStat(h.benar, 'Benar') + kotakStat(h.salah, 'Salah') + kotakStat(h.kosong, 'Kosong') + '</div>'
    + htmlTertahan(h.tidakMasuk) + '<div id="ringkasNilai"></div>'
    + (h.reviewDitunda ? '<p class="sub">Pembahasan dibuka setelah jadwal ditutup.</p>' : '')
    + '<button class="go" onclick="alurUlang()">Kerjakan Ulang</button>' + TOMBOL_BAGI
    + '<button class="go putih" onclick="alurMurid()">Selesai</button></div>'
    + (h.review ? '<h2 style="margin-top:20px">Pembahasan</h2>' + htmlReview(h.review) : ''), tombolKeluar(), true);
  api('paketAktif').then(function(r){
    if (r && r.ok && r.ada) { ALUR.data = r; var e = $('ringkasNilai'); if (e) e.innerHTML = htmlRingkas(r.ringkas); }
  }).catch(function(){});
}
function keluarUjian(){
  if (UJ.timer) clearInterval(UJ.timer);
  clearTimeout(UJ.tunda); window.onbeforeunload = null; UJ.s = null;
  alurMurid();
}
(function(){
  var asli = window.keluar;
  window.keluar = async function(){ ALUR.id = null; ALUR.data = null; bersihOverlay(); await asli(); };
})();

/* ---------- Layar ujian ala TKA ---------- */
function muatJson(k){ try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
function bukaUjian(p){
  UJ = { s: p, i: 0, jwb: {}, kotor: {}, akhir: Date.now() + p.sisaDetik * 1000, timer: null, tunda: null, kirim: false, selesai: false, ragu: muatJson('tka_ragu_' + p.idSesi), fz: 0 };
  try { UJ.fz = Number(localStorage.getItem('tka_fz')) || 0; } catch (e) {}
  Object.keys(p.jawaban || {}).forEach(function(k){ UJ.jwb[k] = p.jawaban[k]; });
  var c = muatJson('tka_cad_' + p.idSesi);   // cadangan lokal: jawaban yang belum sempat terkirim
  Object.keys(c).forEach(function(id){
    if ((c[id] || '') !== (UJ.jwb[id] || '')) { if (c[id]) UJ.jwb[id] = c[id]; else delete UJ.jwb[id]; UJ.kotor[id] = true; }
  });
  var nama = (ALUR.id && ALUR.id.nama) || (ALUR.user && ALUR.user.nama) || '';
  $('vUjian').innerHTML = headerTka('<div class="tkaPeserta"><small>Peserta</small><b>' + esc(nama) + '</b></div><div class="tkaTimer"><small>Sisa Waktu</small><b id="uTimer" class="timer"></b></div><button class="tkaBtnDaftar" onclick="bukaDaftar()">☰ Daftar Soal</button>', p.nama)
    + '<div class="tkaUjian"><div class="tkaKiri">'
    + '<div class="tkaBarSoal"><div><b id="uNo"></b> <span id="uInfo" class="sub" style="margin:0"></span></div><div class="tkaFz"><button onclick="ubahFz(-1)">A−</button><button onclick="ubahFz(1)">A+</button></div></div>'
    + '<div id="uSoal" class="card tkaSoal"></div>'
    + '<div class="nav tkaNav"><button id="uPrev" onclick="pindah(-1)">‹ Sebelumnya</button>'
    + '<label class="raguLbl"><input type="checkbox" id="uRagu" onchange="toggleRagu()"> Ragu-ragu</label>'
    + '<button id="uNext">Berikutnya ›</button></div>'
    + '<div style="text-align:center"><span id="uSimpan" class="sub" style="margin:0"></span></div></div>'
    + '</div>'
    + '<div id="uDaftar" class="drDaftar" onclick="if(event.target===this)tutupDaftar()"><div class="drPanel"><div class="drHead"><b>Daftar Soal</b><button onclick="tutupDaftar()">✕</button></div>'
    + '<div id="uGrid" class="drList"></div>'
    + '<div class="legenda"><span><i class="lg jawab"></i>Dijawab</span><span><i class="lg ragu"></i>Ragu-ragu</span><span><i class="lg"></i>Belum</span></div>'
    + '</div></div>';
  lihat('vUjian'); window.scrollTo(0, 0);
  tampilSoal(); detak(); UJ.timer = setInterval(detak, 1000);
  window.onbeforeunload = function(){ return 'Pengerjaan sedang berjalan.'; };
  if (Object.keys(UJ.kotor).length) jadwalSimpan();
}
function jumlahRagu(){ return UJ.s.soal.filter(function(s){ return UJ.ragu[s.id]; }).length; }
function tampilSoal(){
  var s = UJ.s.soal[UJ.i], n = UJ.s.soal.length, akhir = UJ.i === n - 1;
  $('uNo').textContent = 'Soal ' + (UJ.i + 1);
  $('uInfo').textContent = 'dari ' + n + ' · ' + jumlahTerjawab() + ' terjawab';
  $('uSoal').style.fontSize = (16 + UJ.fz * 2) + 'px';
  $('uSoal').innerHTML = lencanaJenis(s) + '<p style="white-space:pre-wrap;margin-top:0">' + esc(s.pertanyaan) + '</p>' + gbr(s.gambar)
    + (s.tipe === 'KATEGORI' ? htmlKategori(s) : htmlOpsi(s));
  $('uPrev').disabled = UJ.i === 0;
  var nx = $('uNext'); nx.textContent = akhir ? 'Selesai' : 'Berikutnya ›'; nx.className = akhir ? 'btnSelesai' : ''; nx.onclick = function(){ akhir ? akhiriUjian() : pindah(1); };
  $('uRagu').checked = !!UJ.ragu[s.id];
  $('uGrid').innerHTML = UJ.s.soal.map(function(x, k){
    var cls = (UJ.ragu[x.id] ? 'ragu ' : (UJ.jwb[x.id] ? 'jawab ' : '')) + (k === UJ.i ? 'skrg' : '');
    return '<button class="dRow ' + cls + '" onclick="keDaftar(' + k + ')"><b>' + (k + 1) + '</b><span>' + (esc(ringkasJawab(x)) || '–') + '</span>' + (UJ.ragu[x.id] ? '<em>ragu</em>' : '') + '</button>';
  }).join('');
}
function ringkasJawab(s){
  var j = UJ.jwb[s.id]; if (!j) return '';
  if (s.tipe === 'KATEGORI') return Object.keys(parseMap(j)).length + '/' + s.pernyataan.length;
  var pil = String(j).split(',');
  return s.opsi.map(function(o, k){ return pil.indexOf(o.label) >= 0 ? String.fromCharCode(65 + k) : ''; }).filter(String).join(', ');
}
function bukaDaftar(){ $('uDaftar').classList.add('on'); }
function tutupDaftar(){ var d = $('uDaftar'); if (d) d.classList.remove('on'); }
function keDaftar(k){ tutupDaftar(); ke(k); }
function toggleRagu(){
  var s = UJ.s.soal[UJ.i];
  if ($('uRagu').checked) UJ.ragu[s.id] = 1; else delete UJ.ragu[s.id];
  try { localStorage.setItem('tka_ragu_' + UJ.s.idSesi, JSON.stringify(UJ.ragu)); } catch (e) {}
  tampilSoal();
}
function ubahFz(d){
  UJ.fz = Math.max(-1, Math.min(3, UJ.fz + d));
  try { localStorage.setItem('tka_fz', UJ.fz); } catch (e) {}
  tampilSoal();
}
function akhiriUjian(){
  var kosong = UJ.s.soal.length - jumlahTerjawab(), ragu = jumlahRagu();
  bersihOverlay();
  var d = document.createElement('div'); d.id = 'ovKumpul'; d.className = 'ovTka';
  d.innerHTML = '<div class="bxTka"><h2>Konfirmasi Selesai Tes</h2>'
    + '<div class="stats" style="grid-template-columns:repeat(3,1fr);margin:12px 0">' + kotakStat(jumlahTerjawab(), 'Terjawab') + kotakStat(kosong, 'Belum dijawab') + kotakStat(ragu, 'Ragu-ragu') + '</div>'
    + ((kosong || ragu) ? '<p style="color:#b45309;font-size:14px;margin:0 0 12px">Masih ada soal yang belum dijawab atau ditandai ragu-ragu.</p>' : '')
    + '<label class="cekYakin"><input type="checkbox" id="kCek"><span>Saya yakin telah menyelesaikan tes ini dan jawaban tidak dapat diubah lagi.</span></label>'
    + '<div class="aksiKonfirm"><button class="btnMerah" id="kTidak">Kembali</button><button class="btnHijau" id="kYa" disabled>Selesai Tes</button></div></div>';
  document.body.appendChild(d);
  $('kCek').onchange = function(){ $('kYa').disabled = !this.checked; };
  $('kTidak').onclick = function(){ d.remove(); };
  $('kYa').onclick = function(){ if (!$('kCek').checked) return; d.remove(); kumpulkan(false); };
}
