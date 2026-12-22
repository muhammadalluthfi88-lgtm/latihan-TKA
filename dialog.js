/* Dialog admin: kerangka umum, alur impor soal, dan bagikan paket ke WhatsApp.
   Memakai api(), esc(), $() dari index.html serta BS, PK, TIPE dari soal.js / paket.js. */
var DLG = { kunci: false, asal: null };

/* ---------- Kerangka dialog ---------- */
function bukaDialog(judul, isi, tombol, kunci){
  var d = $('dlg');
  if (!d) {
    DLG.asal = document.activeElement;
    d = document.createElement('div'); d.id = 'dlg';
    d.onclick = function(e){ if (e.target === d && !d.querySelector('input')) tutupDialog(); };
    document.body.appendChild(d);
    $('vGuru').inert = true;
  }
  DLG.kunci = !!kunci;
  d.innerHTML = '<div class="dlgBox" role="dialog" aria-modal="true" aria-labelledby="dlgJudul" tabindex="-1">'
    + '<div class="dlgHead"><h2 id="dlgJudul">' + esc(judul) + '</h2>' + (kunci ? '' : '<button type="button" onclick="tutupDialog()" aria-label="Tutup">✕</button>') + '</div>'
    + '<div class="dlgBody">' + isi + '</div>' + (tombol ? '<div class="dlgFoot">' + tombol + '</div>' : '') + '</div>';
  d.querySelector('.dlgBox').focus();
}
function tutupDialog(){
  if (DLG.kunci) return;
  var d = $('dlg'); if (d) d.remove();
  $('vGuru').inert = false;
  if (DLG.asal && DLG.asal.isConnected) DLG.asal.focus();
}
document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && $('dlg')) tutupDialog(); });
function tbl(teks, aksi, kelas, id){ return '<button type="button" class="dlgBtn ' + (kelas || '') + '"' + (id ? ' id="' + id + '"' : '') + ' onclick="' + aksi + '">' + teks + '</button>'; }
function pesanDialog(t){ var e = $('dlgPesan'); if (e) { e.textContent = t || ''; if (t) e.scrollIntoView({ block: 'nearest' }); } }

/* ---------- Impor: periksa file ---------- */
function pilihFileImpor(){ tutupDialog(); $('fileImpor').click(); }
function dialogGagalImpor(isi){
  BS.impor = null;
  bukaDialog('File belum bisa diimpor', isi, tbl('Pilih file lain', 'pilihFileImpor()', 'utama') + tbl('Tutup', 'tutupDialog()'));
}
function dialogPengaturanImpor(r){
  var kotakJml = function(n, t){ return '<div class="stat"><b>' + Number(n) + '</b><span>' + t + '</span></div>'; };
  var contoh = r.pratinjau.map(function(t){
    return '<li><b>' + esc(t.kode) + '</b> (' + esc(TIPE[t.tipe] || t.tipe) + ') ' + esc(t.pertanyaan.slice(0, 120))
      + (t.opsi.length ? '<br><small>' + t.opsi.map(function(o){ return (o.benar ? '✓ ' : '') + esc(o.label) + '. ' + esc(o.teks.slice(0, 30)); }).join(' &nbsp; ') + '</small>' : '')
      + (t.pernyataan.length ? '<br><small>' + t.pernyataan.length + ' pernyataan</small>' : '') + '</li>';
  }).join('');
  var saklar = function(id, judul, ket){ return '<label class="dlgCek"><input type="checkbox" id="' + id + '"><span><b>' + judul + '</b><small>' + ket + '</small></span></label>'; };
  var isi = '<p class="sub">File lolos pemeriksaan. Soal belum disimpan.</p>'
    + '<div class="stats tiga">' + kotakJml(r.jumlah.PG, 'Pilihan Ganda') + kotakJml(r.jumlah.MCMA, 'PG Kompleks') + kotakJml(r.jumlah.KATEGORI, 'Kategori') + '</div>'
    + '<details class="dlgContoh"><summary>Lihat contoh soal</summary><ul>' + contoh + '</ul></details>'
    + '<label class="dlgCek"><input type="checkbox" id="iBuat" checked onchange="ubahModeImpor()"><span><b>Buat paket soal dari file ini</b><small>Jika tidak dicentang, soal hanya masuk ke Bank Soal.</small></span></label>'
    + '<div id="iForm">'
    + '<label class="dlgLbl" for="iNama">Nama paket</label><input id="iNama" maxlength="100" value="' + esc(BS.namaFile) + '">'
    + '<div class="dlgDua"><div><label class="dlgLbl" for="iJenis">Jenis</label><select id="iJenis" onchange="ubahModeImpor()"><option value="latihan">Latihan</option><option value="simulasi">Simulasi</option></select></div>'
    + '<div><label class="dlgLbl" for="iDurasi">Durasi (menit)</label><input id="iDurasi" type="number" min="1" max="300" value="60"></div></div>'
    + '<div class="dlgDua"><div><label class="dlgLbl" for="iMulai">Dibuka mulai</label><input id="iMulai" type="datetime-local"></div>'
    + '<div><label class="dlgLbl" for="iSelesai">Ditutup pada</label><input id="iSelesai" type="datetime-local"></div></div>'
    + '<p class="sub" id="iKetJadwal"></p>'
    + saklar('iAcakSoal', 'Acak urutan soal', 'Urutan soal tiap murid berbeda.')
    + saklar('iAcakOpsi', 'Acak urutan jawaban', 'Urutan pilihan jawaban tiap murid berbeda.')
    + '</div><div id="dlgPesan" class="err" role="alert"></div>';
  bukaDialog('Periksa dan atur', isi, tbl('', 'konfirmasiImpor()', 'utama', 'iKirim') + tbl('Batal', 'tutupDialog()'));
  ubahModeImpor();
}
function ubahModeImpor(){
  var buat = $('iBuat').checked, sim = $('iJenis').value === 'simulasi';
  $('iForm').className = buat ? '' : 'hide';
  $('iKirim').textContent = buat ? 'Impor dan buat paket' : 'Impor ke Bank Soal';
  $('iKetJadwal').textContent = sim ? 'Simulasi wajib punya waktu mulai dan selesai.' : 'Jadwal boleh dikosongkan agar paket bisa dikerjakan kapan saja.';
}

/* ---------- Impor: simpan dan selesai ---------- */
async function konfirmasiImpor(){
  if (!BS.impor || DLG.kunci) return;
  var meta = null;
  if ($('iBuat').checked) {
    meta = { nama: $('iNama').value.trim(), jenis: $('iJenis').value, durasi: $('iDurasi').value, mulai: $('iMulai').value, selesai: $('iSelesai').value,
      batas: 0, ulang: true, acakSoal: $('iAcakSoal').checked, acakOpsi: $('iAcakOpsi').checked };
    if (!meta.nama) return pesanDialog('Isi nama paket.');
    if (!(Number(meta.durasi) >= 1 && Number(meta.durasi) <= 300)) return pesanDialog('Durasi harus 1 sampai 300 menit.');
    if (meta.jenis === 'simulasi' && (!meta.mulai || !meta.selesai)) return pesanDialog('Simulasi wajib punya waktu mulai dan selesai.');
    if (meta.mulai && meta.selesai && meta.selesai <= meta.mulai) return pesanDialog('Waktu ditutup harus setelah waktu mulai.');
  }
  pesanDialog('');
  var semua = Array.from($('dlg').querySelectorAll('button,input,select'));
  var kunci = function(on){ DLG.kunci = on; semua.forEach(function(e){ e.disabled = on; }); };
  var label = $('iKirim').textContent;
  kunci(true); $('iKirim').textContent = 'Mengimpor...';
  var r;
  try { r = await api('imporSoal', { payload: BS.impor, paket: meta }); }
  catch (e) {
    kunci(false); $('iKirim').textContent = label;
    return pesanDialog('Koneksi terputus. Cek Bank Soal dulu sebelum mengimpor lagi agar soal tidak ganda.');
  }
  if (!r.ok) { kunci(false); if ($('iKirim')) $('iKirim').textContent = label; return pesanDialog(r.pesan); }
  DLG.kunci = false; BS.impor = null;
  tarikSoal(); if (PK.siap) tarikPaket();
  dialogSelesaiImpor(r, meta);
}
function dialogSelesaiImpor(r, meta){
  var centang = '<div class="dlgOk" aria-hidden="true">✓</div><p class="dlgBesar">' + Number(r.jumlah) + ' soal berhasil diimpor</p>';
  if (!r.idPaket) return bukaDialog('Impor selesai', centang + '<p class="sub tengah">Soal tersimpan di Bank Soal.</p>',
    tbl('Lihat Bank Soal', 'tutupDialog()', 'utama') + tbl('Impor file lain', 'pilihFileImpor()'));
  var brs = function(a, b){ return '<tr><td>' + a + '</td><td>' + b + '</td></tr>'; };
  var isi = centang + '<p class="sub tengah">Paket disimpan sebagai draf. Murid belum bisa melihatnya.</p>'
    + '<table class="tkaInfo">' + brs('Paket', esc(r.namaPaket)) + brs('Jenis', meta.jenis === 'simulasi' ? 'Simulasi' : 'Latihan') + brs('Durasi', Number(meta.durasi) + ' menit')
    + brs('Jadwal', jadwalTeks(meta.mulai.replace('T', ' '), meta.selesai.replace('T', ' ')))
    + brs('Acak soal', meta.acakSoal ? 'Ya' : 'Tidak') + brs('Acak jawaban', meta.acakOpsi ? 'Ya' : 'Tidak') + '</table>';
  var id = esc(r.idPaket);
  bukaDialog('Impor selesai', isi,
    tbl('Aktifkan untuk murid', 'tanyaAktifkan(\'' + id + '\')', 'utama')
    + '<div class="dlgDua">' + tbl('Preview soal', 'bukaPaketImpor(\'' + id + '\',\'preview\')') + tbl('Ubah pengaturan', 'bukaPaketImpor(\'' + id + '\',\'ubah\')') + '</div>'
    + tbl('Nanti saja', 'tutupDialog()', 'polos'));
}
function bukaPaketImpor(id, aksi){
  tutupDialog(); tabGuru('paket');
  aksi === 'preview' ? previewPaket(id) : formPaket(id);
}
function tanyaAktifkan(id){
  bukaDialog('Aktifkan paket ini?', '<p>Semua murid akan langsung mengerjakan paket ini setelah login. Paket lain yang sedang aktif otomatis dinonaktifkan.</p><div id="dlgPesan" class="err" role="alert"></div>',
    tbl('Ya, aktifkan', 'aktifkanDariDialog(\'' + esc(id) + '\')', 'utama', 'iAktif') + tbl('Batal', 'tutupDialog()'));
}
async function aktifkanDariDialog(id){
  var b = $('iAktif'); b.disabled = true; b.textContent = 'Mengaktifkan...';
  var r;
  try { r = await api('rilisPaket', { id: id, status: 'aktif' }); }
  catch (e) { r = { ok: false, pesan: 'Koneksi terputus. Coba lagi.' }; }
  if (!r.ok) { if ($('iAktif')) { b.disabled = false; b.textContent = 'Ya, aktifkan'; pesanDialog(r.pesan); } return; }
  if (PK.siap) tarikPaket();
  if (!$('dlg')) return;
  bukaDialog('Paket sudah aktif', '<div class="dlgOk" aria-hidden="true">✓</div><p class="dlgBesar">Murid sudah bisa mengerjakan</p><p class="sub tengah">Kirim informasi dan link aplikasi ke grup WhatsApp.</p>',
    tbl('Bagikan ke WhatsApp', 'bagikanWA(\'' + esc(id) + '\')', 'wa') + tbl('Selesai', 'tutupDialog()'));
}

/* ---------- Bagikan paket aktif ke WhatsApp ---------- */
function linkAplikasi(){ return location.origin + location.pathname.replace(/index\.html$/, ''); }
function waktuIndo(s){
  var d = new Date(String(s).slice(0, 10) + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' pukul ' + String(s).slice(11, 16).replace(':', '.') + ' WIB';
}
function teksBagikan(p){
  return ['*LATIHAN TKA SD KELAS 6*', 'UPT SD Negeri 164 Gresik', '',
    'Halo anak-anak dan Bapak/Ibu wali murid. Paket soal berikut sudah bisa dikerjakan:', '',
    '*' + p.nama + '*',
    '• Jenis: ' + (p.jenis === 'simulasi' ? 'Simulasi' : 'Latihan'),
    '• Mata pelajaran: ' + p.mapel,
    '• Jumlah soal: ' + p.jumlahSoal,
    '• Waktu pengerjaan: ' + p.durasi + ' menit',
    p.mulai ? '• Dibuka: ' + waktuIndo(p.mulai) : null,
    p.selesai ? '• Ditutup: ' + waktuIndo(p.selesai) : null,
    '', '*Link aplikasi:*', linkAplikasi(), '',
    '*Cara mengerjakan:*',
    '1. Buka link di Google Chrome (iPhone: Safari).',
    '2. Pasang aplikasinya lewat "Instal aplikasi" atau "Tambahkan ke layar utama", lalu buka dari ikon TKA. (Cukup sekali.)',
    '3. Pilih "Murid", lalu masuk dengan username dan password di Kartu Login Peserta.',
    '4. Ketik ulang nama lengkap dan pilih tanggal lahir.',
    '5. Ketik token yang tampil di layar, lalu tekan "Mulai Tes".',
    '6. Setelah selesai, tekan "Selesai", centang pernyataan, lalu tekan "Selesai Tes".',
    '', 'Selamat mengerjakan!'
  ].filter(function(x){ return x !== null; }).join('\n');
}
async function bagikanWA(id){
  var r;
  try { r = await api('daftarPaket'); } catch (e) { return alert('Koneksi terputus. Coba lagi.'); }
  if (!r.ok) return alert(r.pesan);
  var p = r.paket.filter(function(x){ return x.id === id; })[0];
  if (!p || p.status !== 'aktif') { tutupDialog(); if (PK.siap) tarikPaket(); return alert('Paket ini sudah tidak aktif.'); }
  var catatan = p.fase === 'tutup' ? '<p class="dlgAwas">Jadwal paket ini sudah berakhir. Ubah jadwalnya sebelum membagikan.</p>' : '';
  bukaDialog('Bagikan ke WhatsApp', catatan + '<label class="dlgLbl" for="waTeks">Pesan (boleh diubah sebelum dikirim)</label><textarea id="waTeks" rows="14">' + esc(teksBagikan(p)) + '</textarea><div id="waStatus" class="ok" role="status"></div>',
    '<a class="dlgBtn wa" id="waKirim" target="_blank" rel="noopener">Kirim lewat WhatsApp</a>' + tbl('Salin pesan', 'salinPesan()') );
  var t = $('waTeks'), a = $('waKirim');
  var segar = function(){ a.href = 'https://wa.me/?text=' + encodeURIComponent(t.value); };
  t.oninput = segar; segar();
}
async function salinPesan(){
  var t = $('waTeks'), ok = true;
  try { await navigator.clipboard.writeText(t.value); }
  catch (e) { t.select(); ok = document.execCommand('copy'); }
  $('waStatus').textContent = ok ? 'Pesan disalin.' : 'Tekan lama pada teks, lalu pilih Salin.';
}
