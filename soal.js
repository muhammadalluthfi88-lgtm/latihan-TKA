/* Bank Soal (Tahap 3) — memakai api(), esc(), $() dari index.html */
var BS = { soal: [], siap: false, impor: null, namaFile: '' };
var TIPE = { PG: 'Pilihan Ganda', MCMA: 'PG Kompleks', KATEGORI: 'Kategori' };

function tabGuru(t){
  ['murid', 'soal', 'paket', 'hasil', 'laporan'].forEach(function(x){
    var k = x.charAt(0).toUpperCase() + x.slice(1);
    $('g' + k).className = t === x ? '' : 'hide'; $('gt' + k).className = t === x ? 'on' : '';
  });
  if (t === 'soal') muatSoal();
  if (t === 'paket') muatPaket();
  if (t === 'hasil') muatHasil();
  if (t === 'laporan') muatLaporan();
}
function gbr(u){ return u && /^https:/.test(u) ? '<img src="' + esc(u) + '" style="max-width:100%;border-radius:8px;margin:6px 0" loading="lazy">' : ''; }
function kotak(h, c){ return '<div class="row" style="border-left:4px solid ' + (c === 'err' ? '#b91c1c' : '#15803d') + '">' + h + '</div>'; }

function muatSoal(){
  if (!BS.siap) {
    $('gSoal').innerHTML = '<div style="margin-top:12px"><div class="menu" style="margin-bottom:10px">'
      + '<button style="padding:14px" onclick="unduhTemplate()">Unduh template Excel</button>'
      + '<button style="padding:14px" onclick="$(\'fileImpor\').click()">Impor Excel</button></div>'
      + '<input type="file" id="fileImpor" accept=".xlsx,.xls" class="hide" onchange="bacaExcel(this)">'
      + '<div id="hasilImpor"></div>'
      + '<select id="fMapel" onchange="gambarSoal()"></select>'
      + '<select id="fTipe" onchange="gambarSoal()"><option value="">Semua tipe</option><option value="PG">Pilihan Ganda</option><option value="MCMA">PG Kompleks</option><option value="KATEGORI">Kategori</option></select>'
      + '<select id="fStatus" onchange="gambarSoal()"><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option><option value="">Semua status</option></select>'
      + '<p class="sub" id="jmlSoal"></p><div id="daftarSoal"></div></div>';
    BS.siap = true;
  }
  tarikSoal();
}
async function tarikSoal(){
  var r = await api('daftarSoal'); if (!r.ok) return;
  BS.soal = r.soal;
  var v = $('fMapel').value;
  $('fMapel').innerHTML = '<option value="">Semua mata pelajaran</option>' + r.mapel.map(function(m){ return '<option>' + esc(m) + '</option>'; }).join('');
  $('fMapel').value = v; gambarSoal();
}
function gambarSoal(){
  var m = $('fMapel').value, t = $('fTipe').value, s = $('fStatus').value;
  var d = BS.soal.filter(function(x){ return (!m || x.mapel === m) && (!t || x.tipe === t) && (!s || x.status === s); });
  $('jmlSoal').textContent = d.length + ' soal';
  $('daftarSoal').innerHTML = d.map(function(x){
    return '<div class="row" onclick="bukaDetail(\'' + esc(x.id) + '\')" style="cursor:pointer"><div class="n">' + esc(TIPE[x.tipe] || x.tipe)
      + '<span class="badge b-' + esc(x.status) + '">' + esc(x.status) + '</span></div><div class="m">' + esc(x.mapel) + (x.materi ? ' · ' + esc(x.materi) : '')
      + '</div><div>' + esc(x.pertanyaan) + '</div></div>';
  }).join('') || '<p class="sub">Belum ada soal. Unduh template, isi, lalu impor.</p>';
}

/* ---------- Template & impor Excel ---------- */
function unduhTemplate(){
  var wb = XLSX.utils.book_new();
  var add = function(n, rows){ XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), n); };
  add('SOAL', [['kode','mapel','materi','tipe','pertanyaan','gambar_url','kunci','pembahasan'],
    ['PG1','Matematika','Bilangan','PG','Hasil dari 6 x 7 adalah ...','','B','6 x 7 = 42'],
    ['MC1','Matematika','Bilangan','MCMA','Pilih semua bilangan genap.','','A,C','2 dan 4 adalah bilangan genap.'],
    ['KT1','Bahasa Indonesia','Informasi Teks','KATEGORI','Tentukan benar atau salah setiap pernyataan.','','','Lihat teks bacaan.'],
    ['KT2','Bahasa Indonesia','Fakta dan Opini','KATEGORI','Tentukan kategori setiap kalimat.','','','Fakta bisa dibuktikan, opini adalah pendapat.']]);
  add('OPSI', [['kode_soal','label','teks','gambar_url'],
    ['PG1','A','36',''],['PG1','B','42',''],['PG1','C','48',''],['PG1','D','54',''],
    ['MC1','A','2',''],['MC1','B','3',''],['MC1','C','4',''],['MC1','D','5',''],
    ['KT2','A','Fakta',''],['KT2','B','Opini','']]);
  add('PERNYATAAN', [['kode_soal','urutan','teks','kunci'],['KT1',1,'Pernyataan pertama','Benar'],['KT1',2,'Pernyataan kedua','Salah'],
    ['KT2',1,'Jakarta adalah ibu kota Indonesia.','Fakta'],
    ['KT2',2,'Menurut saya Jakarta kota paling indah.','Opini'],
    ['KT2',3,'Hujan deras menyebabkan banjir, dan itu sangat menyedihkan.','Fakta, Opini']]);
  add('PETUNJUK', [['Petunjuk pengisian'],
    ['1. Hapus baris contoh (PG1, MC1, KT1) sebelum mengisi soal sendiri.'],
    ['2. kode: bebas tapi unik, menghubungkan sheet SOAL dengan OPSI dan PERNYATAAN.'],
    ['3. mapel: Bahasa Indonesia atau Matematika. tipe: PG, MCMA, atau KATEGORI.'],
    ['4. kunci PG: satu huruf (B). kunci MCMA: huruf dipisah koma (A,C). KATEGORI: kosongkan, kunci ada di sheet PERNYATAAN.'],
    ['4a. KATEGORI Benar/Salah: tidak perlu isi sheet OPSI; kunci pernyataan cukup Benar atau Salah.'],
    ['4b. KATEGORI bebas (mis. Fakta/Opini): isi kategorinya di sheet OPSI (label A, B, ... dan teks), minimal 2. Kunci pernyataan = nama atau huruf kategori. Hanya satu kategori per pernyataan (murid memilih satu).'],
    ['5. Gambar: unggah ke Google Drive, atur "Siapa saja yang memiliki link", tempel link-nya di kolom gambar_url.'],
    ['6. Maksimal 200 soal per impor.']]);
  XLSX.writeFile(wb, 'template-bank-soal.xlsx');
}
function rapikan(rows){
  return rows.map(function(r, i){
    var o = { _baris: i + 2 }, ada = false;
    Object.keys(r).forEach(function(k){
      var key = String(k).trim().toLowerCase().replace(/\s*\(.*\)\s*$/, ''), v = String(r[k]).trim();
      if (v) ada = true; o[key] = v;
    });
    return ada ? o : null;
  }).filter(Boolean);
}
function bacaExcel(inp){
  var f = inp.files[0]; if (!f) return;
  BS.namaFile = f.name.replace(/\.[^.]+$/, '').slice(0, 100);
  var rd = new FileReader();
  rd.onload = async function(e){
    var out = $('hasilImpor');
    try {
      var wb = XLSX.read(e.target.result, { type: 'array' });
      var ambil = function(n){
        var nm = wb.SheetNames.filter(function(x){ return x.trim().toUpperCase() === n; })[0];
        return nm ? rapikan(XLSX.utils.sheet_to_json(wb.Sheets[nm], { defval: '', blankrows: true })) : null;
      };
      var p = { soal: ambil('SOAL'), opsi: ambil('OPSI') || [], pernyataan: ambil('PERNYATAAN') || [] };
      if (!p.soal) return out.innerHTML = kotak('Sheet bernama SOAL tidak ditemukan di file ini.', 'err');
      out.innerHTML = '<p class="sub">Memeriksa file...</p>';
      var r = await api('validasiImpor', { payload: p });
      if (!r.ok) return out.innerHTML = kotak(esc(r.pesan), 'err');
      if (!r.valid) {
        BS.impor = null;
        return out.innerHTML = kotak('<b>Ditemukan ' + r.galat.length + ' kesalahan.</b> Perbaiki di Excel lalu impor lagi:<br>'
          + r.galat.map(function(g){ return '• ' + esc(g.sheet) + ' baris ' + esc(g.baris) + ': ' + esc(g.pesan); }).join('<br>'), 'err');
      }
      BS.impor = p;
      out.innerHTML = kotak('<b>File valid.</b> PG: ' + r.jumlah.PG + ' · PG Kompleks: ' + r.jumlah.MCMA + ' · Kategori: ' + r.jumlah.KATEGORI
        + '<div style="margin:8px 0;font-size:13px;color:#475569"><b>Pratinjau:</b><br>' + r.pratinjau.map(function(t){
          return esc(t.kode) + ' (' + esc(t.tipe) + '): ' + esc(t.pertanyaan.slice(0, 80))
            + (t.opsi.length ? '<br>&nbsp;&nbsp;' + t.opsi.map(function(o){ return (o.benar ? '✓ ' : '') + esc(o.label) + '. ' + esc(o.teks.slice(0, 30)); }).join(' | ') : '')
            + (t.pernyataan.length ? '<br>&nbsp;&nbsp;' + t.pernyataan.length + ' pernyataan' : '');
        }).join('<br>') + '</div>'
        + '<div style="margin:10px 0"><label style="font-size:13px;color:#475569">Buat paket soal otomatis dari file ini?</label>'
        + '<select id="iBuat" onchange="$(\'iForm\').className = this.value === \'1\' ? \'\' : \'hide\'"><option value="1">Ya, buat paket (draf)</option><option value="0">Tidak, hanya simpan ke Bank Soal</option></select>'
        + '<div id="iForm"><input id="iNama" maxlength="100" placeholder="Nama paket" value="' + esc(BS.namaFile) + '">'
        + '<select id="iJenis"><option value="latihan">Latihan (belajar mandiri)</option><option value="simulasi">Simulasi (ujian terjadwal)</option></select>'
        + '<input id="iDurasi" type="number" min="1" max="300" placeholder="Durasi (menit)" value="60">'
        + '<p class="sub" style="margin:0">Acak soal, jadwal, dan batas percobaan bisa diatur lewat tab Paket &gt; Edit.</p></div></div>'
        + '<button class="go" onclick="konfirmasiImpor(this)">Impor sekarang</button>', 'ok');
    } catch (err) { out.innerHTML = kotak('File tidak bisa dibaca atau server tidak terjangkau.', 'err'); }
  };
  rd.readAsArrayBuffer(f); inp.value = '';
}
async function konfirmasiImpor(btn){
  if (!BS.impor) return; btn.disabled = true; btn.textContent = 'Mengimpor...';
  var buat = $('iBuat') && $('iBuat').value === '1';
  var meta = buat ? { nama: $('iNama').value, jenis: $('iJenis').value, durasi: $('iDurasi').value, batas: 0, ulang: true, acakSoal: false, acakOpsi: false } : null;
  var r = await api('imporSoal', { payload: BS.impor, paket: meta });
  if (!r.ok) { btn.disabled = false; btn.textContent = 'Impor sekarang'; $('hasilImpor').insertAdjacentHTML('afterbegin', kotak(esc(r.pesan), 'err')); return; }
  $('hasilImpor').innerHTML = kotak('<b>' + r.jumlah + ' soal</b> berhasil masuk ke Bank Soal.'
    + (r.idPaket ? '<br>Paket <b>' + esc(r.namaPaket) + '</b> otomatis dibuat sebagai draf. Atur jadwal bila perlu, lalu rilis ke murid.'
      + '<br><button class="go" style="margin-top:8px" onclick="tabGuru(\'paket\')">Buka tab Paket</button>' : ''), 'ok');
  BS.impor = null; tarikSoal(); if (PK.siap) tarikPaket();
}

/* ---------- Detail & edit ---------- */
function tutupModal(){ var m = $('modal'); if (m) m.remove(); }
async function bukaDetail(id){
  var d = await api('detailSoal', { id: id }); if (!d.ok) return alert(d.pesan);
  var s = d.soal, kunciAda = s.tipe !== 'KATEGORI', kat = s.tipe === 'KATEGORI', katBebas = kat && d.opsi.length > 0;
  var namaKat = function(k){
    if (!katBebas) return k === 'B' ? 'Benar' : 'Salah';
    return String(k).split(',').map(function(l){ var o = d.opsi.filter(function(x){ return x.label === l; })[0]; return o ? o.teks : l; }).join(' + ');
  };
  var h = '<div class="card" style="max-width:640px;margin:0 auto"><h1>' + esc(TIPE[s.tipe]) + ' · ' + esc(s.mapel) + '</h1>'
    + gbr(s.gambar_url) + '<p style="white-space:pre-wrap">' + esc(s.pertanyaan) + '</p>'
    + (kat ? (katBebas ? '<p class="sub">Kategori: ' + d.opsi.map(function(o){ return esc(o.label) + '. ' + esc(o.teks); }).join(' | ') + '</p>' : '<p class="sub">Kategori: Benar | Salah</p>') : d.opsi.map(function(o){ return '<div class="row" style="' + (o.benar ? 'border:2px solid #16a34a' : '') + '">' + esc(o.label) + '. ' + esc(o.teks) + (o.benar ? ' ✓' : '') + gbr(o.gambar_url) + '</div>'; }).join(''))
    + d.pernyataan.map(function(p){ return '<div class="row">' + esc(p.urutan) + '. ' + esc(p.teks) + ' — <b>' + esc(namaKat(p.kunci)) + '</b></div>'; }).join('')
    + '<h2>Edit soal</h2>'
    + '<textarea id="eTanya" rows="4" style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:10px;font-size:15px;margin-bottom:10px">' + esc(s.pertanyaan) + '</textarea>'
    + '<input id="eMateri" placeholder="Materi" value="' + esc(s.materi) + '">'
    + '<input id="eGambar" placeholder="Link gambar (opsional)" value="' + esc(s.gambar_url) + '">'
    + '<textarea id="ePemb" rows="3" placeholder="Pembahasan" style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:10px;font-size:15px;margin-bottom:10px">' + esc(s.pembahasan) + '</textarea>'
    + (kunciAda ? '<input id="eKunci" placeholder="Kunci, contoh: B atau A,C" value="' + esc(s.kunci) + '">' : '')
    + '<select id="eStatus"><option value="aktif"' + (s.status === 'aktif' ? ' selected' : '') + '>Aktif</option><option value="nonaktif"' + (s.status === 'nonaktif' ? ' selected' : '') + '>Nonaktif</option></select>'
    + '<button class="go" onclick="simpanSoal(\'' + esc(s.id) + '\')">Simpan</button>'
    + '<div style="display:flex;gap:8px;margin-top:8px"><button class="go" style="background:#fff;color:#b91c1c;border:1px solid #fecaca" onclick="hapusSoal(\'' + esc(s.id) + '\')">Hapus</button>'
    + '<button class="go" style="background:#fff;color:#1e40af;border:1px solid #c7d2fe" onclick="tutupModal()">Tutup</button></div></div>';
  tutupModal();
  var m = document.createElement('div'); m.id = 'modal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.55);overflow:auto;padding:12px;z-index:10';
  m.innerHTML = h; document.body.appendChild(m);
}
async function simpanSoal(id){
  var r = await api('simpanSoal', { id: id, pertanyaan: $('eTanya').value, materi: $('eMateri').value, gambar_url: $('eGambar').value,
    pembahasan: $('ePemb').value, kunci: $('eKunci') ? $('eKunci').value : '', status: $('eStatus').value });
  if (!r.ok) return alert(r.pesan);
  tutupModal(); tarikSoal();
}
async function hapusSoal(id){
  if (!confirm('Hapus soal ini beserta opsinya? Tidak bisa dibatalkan.')) return;
  var r = await api('hapusSoal', { id: id });
  if (!r.ok) return alert(r.pesan);
  tutupModal(); tarikSoal();
}
