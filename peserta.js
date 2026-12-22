/* Impor peserta dari Excel (tab Murid). Memakai api(), esc(), $() dan bukaDialog() dari dialog.js. */
var PS = { baris: [] };

function dialogImporMurid(){
  bukaDialog('Impor peserta', '<p>Isi template dengan nama dan kelas. Username dan password boleh dikosongkan, nanti dibuat otomatis.</p>'
    + '<input type="file" id="fileMurid" accept=".xlsx,.xls" class="hide" onchange="bacaExcelMurid(this)"><div id="dlgPesan" class="err" role="alert"></div>',
    tbl('Pilih file Excel', '$(\'fileMurid\').click()', 'utama') + tbl('Unduh template', 'templateMurid()'));
}
async function templateMurid(){
  try { await muatXLSX(); } catch (e) { return pesanDialog(e.message); }
  var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet([['nama', 'kelas', 'username', 'password']]);
  ws['!cols'] = [{ wch: 34 }, { wch: 8 }, { wch: 16 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, ws, 'PESERTA');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Petunjuk'], ['Isi sheet PESERTA mulai baris 2.'], ['kelas: 6-A atau 6-B.'],
    ['username (boleh kosong): 3-30 huruf kecil atau angka.'], ['password (boleh kosong): minimal 6 karakter.']]), 'PETUNJUK');
  XLSX.writeFile(wb, 'template-peserta.xlsx');
}
function bacaExcelMurid(inp){
  var f = inp.files[0]; if (!f) return;
  var rd = new FileReader();
  rd.onload = async function(e){
    try {
      await muatXLSX();
      var wb = XLSX.read(e.target.result, { type: 'array' });
      var nm = wb.SheetNames.filter(function(x){ return x.trim().toUpperCase() === 'PESERTA'; })[0] || wb.SheetNames[0];
      var baris = rapikan(XLSX.utils.sheet_to_json(wb.Sheets[nm], { defval: '', blankrows: true, raw: false }));
      if (!baris.length || !('nama' in baris[0]) || !('kelas' in baris[0])) return pesanDialog('Kolom "nama" dan "kelas" tidak ditemukan, atau file masih kosong. Gunakan template.');
      if (baris.length > 500) return pesanDialog('Maksimal 500 peserta per file.');
      PS.baris = baris.map(function(b){ return { baris: b._baris, nama: b.nama, kelas: b.kelas, username: b.username || '', password: b.password || '' }; });
      periksaMurid();
    } catch (err) { pesanDialog('File tidak bisa dibaca.'); }
  };
  rd.readAsArrayBuffer(f); inp.value = '';
}
function periksaMurid(){
  var n = PS.baris.length;
  bukaDialog('Periksa data peserta', '<p><b>' + n + ' peserta</b> ditemukan di file. Belum disimpan.</p>'
    + '<div class="psTabel"><table class="lpTab"><thead><tr><th>Nama</th><th>Kelas</th><th>Username</th></tr></thead><tbody>'
    + PS.baris.map(function(b){ return '<tr><td>' + esc(b.nama) + '</td><td>' + esc(b.kelas) + '</td><td>' + esc(b.username || 'otomatis') + '</td></tr>'; }).join('')
    + '</tbody></table></div>',
    tbl('Impor ' + n + ' peserta', 'kirimImporMurid()', 'utama') + tbl('Pilih file lain', 'dialogImporMurid()'));
}
/* Dikirim bertahap agar server tidak kehabisan waktu. */
async function kirimImporMurid(){
  var semua = [], galat = '', n = PS.baris.length, UKURAN = 25;
  bukaDialog('Mengimpor peserta', '<p class="tengah" id="psProg" role="status"></p><p class="sub tengah">Jangan tutup aplikasi.</p>', '', true);
  for (var i = 0; i < n; i += UKURAN) {
    $('psProg').textContent = i + ' dari ' + n + ' diproses...';
    try {
      var r = await api('imporMurid', { murid: PS.baris.slice(i, i + UKURAN) });
      if (!r.ok) { galat = r.pesan; break; }
      semua = semua.concat(r.hasil);
    } catch (e) { galat = 'Koneksi terputus. Impor ulang file yang sama; peserta yang sudah masuk akan dilewati.'; break; }
  }
  DLG.kunci = false;
  muatUlangMurid();
  selesaiImporMurid(semua, galat, n);
}
function selesaiImporMurid(hasil, galat, total){
  var pilih = function(s){ return hasil.filter(function(x){ return x.status === s; }); };
  var baru = pilih('baru').length, lewati = pilih('lewati').length, gagal = pilih('gagal');
  var kotakJml = function(a, b){ return '<div class="stat"><b>' + a + '</b><span>' + b + '</span></div>'; };
  var isi = (galat ? '<p class="dlgAwas">' + esc(galat) + ' (' + hasil.length + ' dari ' + total + ' diproses)</p>' : '')
    + '<div class="stats tiga">' + kotakJml(baru, 'Akun baru') + kotakJml(lewati, 'Sudah ada') + kotakJml(gagal.length, 'Gagal') + '</div>'
    + (gagal.length ? '<p>Perbaiki baris berikut di Excel, lalu impor lagi.</p><ul class="dlgGalat">' + gagal.map(function(x){ return '<li><b>Baris ' + esc(x.baris) + '</b> ' + esc(x.nama) + ': ' + esc(x.pesan) + '</li>'; }).join('') + '</ul>' : '');
  bukaDialog(galat ? 'Impor belum selesai' : 'Impor selesai', isi,
    (baru || lewati ? tbl('Cetak kartu login', 'tutupDialog();bukaCetakKartu()', 'utama') : '') + (galat ? tbl('Coba lagi', 'kirimImporMurid()') : '') + tbl('Selesai', 'tutupDialog()'));
}
async function muatUlangMurid(){
  try {
    var a = await Promise.all([api('ringkasanGuru'), api('daftarMurid')]);
    if (!a[0].ok || !a[1].ok) return;
    $('sKelas').textContent = a[0].jumlahKelas; $('sMurid').textContent = a[0].totalMurid;
    var v = $('fKelas').value;
    $('fKelas').innerHTML = '<option value="">Semua kelas</option>' + a[0].kelas.map(function(k){ return '<option value="' + esc(k) + '">Kelas ' + esc(k) + ' (' + (a[0].perKelas[k] || 0) + ' murid)</option>'; }).join('');
    $('fKelas').value = v; semuaMurid = a[1].murid; gambarMurid();
  } catch (e) {}
}
