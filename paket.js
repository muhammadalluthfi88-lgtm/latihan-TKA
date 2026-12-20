/* Paket Soal (Tahap 4) — memakai api(), esc(), $(), TIPE, tutupModal() dari index.html & soal.js */
var PK = { paket: [], soal: [], mapel: [], siap: false, pilih: {}, preview: null, previewIndex: 0 };
var LABEL_STATUS = { draf: 'Draf', aktif: 'Aktif', arsip: 'Arsip' };
var LABEL_FASE = { belum: 'Belum dibuka', buka: 'Dibuka', tutup: 'Berakhir' };
var CB = 'width:auto;margin:0 10px 0 0;flex:none;';

function jadwalTeks(mulai, selesai){
  if (!mulai && !selesai) return 'Tanpa batas waktu';
  return (mulai ? 'Mulai ' + esc(mulai) : '') + (mulai && selesai ? ' · ' : '') + (selesai ? 'Selesai ' + esc(selesai) : '');
}

/* ---------- Guru: daftar paket ---------- */
function muatPaket(){
  if (!PK.siap) {
    $('gPaket').innerHTML = '<div style="margin-top:12px"><button class="go" style="margin-bottom:10px" onclick="formPaket()">+ Buat paket baru</button>'
      + '<select id="pFilter" onchange="gambarPaket()"><option value="">Semua status</option><option value="draf">Draf</option><option value="aktif">Aktif</option><option value="arsip">Arsip</option></select>'
      + '<p class="sub" id="jmlPaket"></p><div id="daftarPaket"></div></div>';
    PK.siap = true;
  }
  tarikPaket();
}
async function tarikPaket(){
  var r = await api('daftarPaket'); if (!r.ok) return;
  PK.paket = r.paket; gambarPaket();
}
function gambarPaket(){
  var f = $('pFilter').value;
  var d = PK.paket.filter(function(p){ return !f || p.status === f; });
  $('jmlPaket').textContent = d.length + ' paket';
  $('daftarPaket').innerHTML = d.map(function(p){
    var id = esc(p.id), tb = '';
    if (p.status === 'draf') tb = '<button onclick="ubahStatusPaket(\'' + id + '\',\'aktif\')" style="background:#1e40af;color:#fff;border-color:#1e40af">Aktifkan untuk murid</button><button onclick="ubahStatusPaket(\'' + id + '\',\'arsip\')">Arsipkan</button>';
    else if (p.status === 'aktif') tb = '<button onclick="ubahStatusPaket(\'' + id + '\',\'draf\')">Nonaktifkan</button>';
    else tb = '<button onclick="ubahStatusPaket(\'' + id + '\',\'draf\')">Jadikan draf</button>';
    var edit = p.status === 'arsip' ? '' : '<button onclick="formPaket(\'' + id + '\')">Edit paket</button>';
    var preview = '<button onclick="previewPaket(\'' + id + '\')">Preview soal</button>'; 
    var fase = p.status === 'aktif' ? '<span class="badge b-' + (p.fase === 'buka' ? 'aktif' : 'draf') + '">' + esc(LABEL_FASE[p.fase]) + '</span>' : '';
    return '<div class="row"><div class="n">' + esc(p.nama) + '<span class="badge b-' + esc(p.status) + '">' + esc(LABEL_STATUS[p.status] || p.status) + '</span>' + fase + '</div>'
      + '<div class="m">' + (p.jenis === 'simulasi' ? 'Simulasi' : 'Latihan') + ' · ' + esc(p.mapel) + ' · ' + p.jumlahSoal + ' soal · ' + p.durasi + ' menit'
      + (p.dikerjakan ? ' · dikerjakan ' + p.dikerjakan + 'x' : '') + '<br>' + jadwalTeks(p.mulai, p.selesai) + '</div>'
      + preview + edit + tb + '</div>';
  }).join('') || '<p class="sub">Belum ada paket. Tekan "Buat paket baru".</p>';
}
async function ubahStatusPaket(id, status){
  var tanya = { aktif: 'Aktifkan paket ini? Paket lain yang sedang aktif otomatis dinonaktifkan. Setelah login, semua murid langsung mengerjakan paket ini.', draf: 'Paket tidak akan terlihat oleh murid lagi. Lanjutkan?', arsip: 'Arsipkan paket ini?' };
  if (!confirm(tanya[status])) return;
  var r = await api('rilisPaket', { id: id, status: status });
  if (!r.ok) return alert(r.pesan);
  tarikPaket();
}

/* ---------- Guru: formulir paket ---------- */
async function formPaket(id){
  var a = await Promise.all([api('daftarSoal'), id ? api('detailPaket', { id: id }) : Promise.resolve(null)]);
  if (!a[0].ok) return alert(a[0].pesan);
  if (a[1] && !a[1].ok) return alert(a[1].pesan);
  PK.soal = a[0].soal; PK.mapel = a[0].mapel; PK.pilih = {};
  var p = a[1] ? a[1].paket : { nama: '', jenis: 'latihan', mapel: '', deskripsi: '', durasi: 60, mulai: '', selesai: '', acakSoal: false, acakOpsi: false, batas: 0, ulang: true };
  var kunci = a[1] ? a[1].terkunci : false, dis = kunci ? ' disabled' : '';
  if (a[1]) a[1].soalIds.forEach(function(s){ PK.pilih[s] = true; });
  var dt = function(v){ return esc(String(v || '').replace(' ', 'T')); };
  var opt = function(v, t, s){ return '<option value="' + v + '"' + (s ? ' selected' : '') + '>' + t + '</option>'; };
  var lbl = function(t){ return '<label style="display:block;font-size:13px;color:#475569;margin:2px 0 4px">' + t + '</label>'; };

  var h = '<div class="card" style="max-width:640px;margin:0 auto"><h1>' + (id ? 'Edit paket' : 'Paket baru') + '</h1>'
    + (kunci ? '<p class="sub" style="color:#b45309">Paket ini sudah dikerjakan murid. Soal, durasi, jenis, mapel, dan pengacakan dikunci.</p>' : '')
    + lbl('Nama paket') + '<input id="pNama" maxlength="100" placeholder="Contoh: Latihan Matematika 1" value="' + esc(p.nama) + '">'
    + lbl('Jenis') + '<select id="pJenis"' + dis + '>' + opt('latihan', 'Latihan (belajar mandiri)', p.jenis === 'latihan') + opt('simulasi', 'Simulasi (ujian terjadwal)', p.jenis === 'simulasi') + '</select>'
    + lbl('Mata pelajaran') + '<select id="pMapel" onchange="gambarPilihSoal()"' + dis + '>' + opt('', 'Campuran', !p.mapel)
      + PK.mapel.map(function(m){ return opt(esc(m), esc(m), m === p.mapel); }).join('') + '</select>'
    + lbl('Deskripsi (opsional)') + '<input id="pDesk" maxlength="500" value="' + esc(p.deskripsi) + '">'
    + lbl('Durasi (menit)') + '<input id="pDurasi" type="number" min="1" max="300" value="' + esc(p.durasi) + '"' + dis + '>'
    + lbl('Dibuka mulai (wajib untuk simulasi)') + '<input id="pMulai" type="datetime-local" value="' + dt(p.mulai) + '">'
    + lbl('Ditutup pada (wajib untuk simulasi)') + '<input id="pSelesai" type="datetime-local" value="' + dt(p.selesai) + '">'
    + lbl('Batas percobaan per murid (0 = tanpa batas)') + '<input id="pBatas" type="number" min="0" max="99" value="' + esc(p.batas) + '">'
    + lbl('Boleh mengulang?') + '<select id="pUlang">' + opt('TRUE', 'Boleh mengulang', p.ulang) + opt('FALSE', 'Hanya sekali', !p.ulang) + '</select>'
    + lbl('Acak urutan soal') + '<select id="pAcakSoal"' + dis + '>' + opt('FALSE', 'Tidak', !p.acakSoal) + opt('TRUE', 'Ya', p.acakSoal) + '</select>'
    + lbl('Acak urutan opsi jawaban') + '<select id="pAcakOpsi"' + dis + '>' + opt('FALSE', 'Tidak', !p.acakOpsi) + opt('TRUE', 'Ya', p.acakOpsi) + '</select>'
    + '<h2>Pilih soal <span id="jmlPilih" class="sub"></span></h2>'
    + '<input id="pCari" placeholder="Cari soal atau materi..." oninput="gambarPilihSoal()">'
    + '<div id="pSoal" style="max-height:320px;overflow:auto;margin-bottom:10px"></div>'
    + '<button class="go" onclick="simpanPaket(\'' + esc(id || '') + '\')">Simpan paket</button>'
    + '<p class="sub" style="margin:8px 0">Paket disimpan sebagai draf. Murid baru bisa melihatnya setelah Anda menekan "Aktifkan untuk murid".</p>'
    + '<button class="go" style="background:#fff;color:#1e40af;border:1px solid #c7d2fe" onclick="tutupModal()">Tutup</button>'
    + (id && !kunci ? '<button class="go" style="background:#fff;color:#b91c1c;border:1px solid #fecaca;margin-top:8px" onclick="hapusPaket(\'' + esc(id) + '\')">Hapus paket</button>' : '')
    + '</div>';
  tutupModal();
  var m = document.createElement('div'); m.id = 'modal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.55);overflow:auto;padding:12px;z-index:10';
  m.innerHTML = h; document.body.appendChild(m);
  PK.kunci = kunci; gambarPilihSoal();
}
function gambarPilihSoal(){
  var mp = $('pMapel').value, q = $('pCari').value.trim().toLowerCase();
  var d = PK.soal.filter(function(s){
    if (PK.pilih[s.id]) return true;                       // yang sudah dipilih selalu tampil
    if (s.status !== 'aktif') return false;
    if (mp && s.mapel !== mp) return false;
    return !q || (s.pertanyaan + ' ' + s.materi).toLowerCase().indexOf(q) >= 0;
  });
  $('pSoal').innerHTML = d.map(function(s){
    var salah = (mp && s.mapel !== mp) || s.status !== 'aktif';
    return '<label class="row" style="display:flex;align-items:flex-start;cursor:pointer;margin-bottom:6px">'
      + '<input type="checkbox" style="' + CB + 'margin-top:4px" ' + (PK.pilih[s.id] ? 'checked ' : '') + (PK.kunci ? 'disabled ' : '') + 'onchange="pilihSoal(\'' + esc(s.id) + '\',this.checked)">'
      + '<span><b style="font-size:12px;color:#64748b">' + esc(TIPE[s.tipe] || s.tipe) + ' · ' + esc(s.mapel) + (s.materi ? ' · ' + esc(s.materi) : '') + '</b>'
      + (salah ? ' <span class="badge b-nonaktif">' + (s.status !== 'aktif' ? 'nonaktif' : 'beda mapel') + '</span>' : '')
      + '<br>' + esc(s.pertanyaan) + '</span></label>';
  }).join('') || '<p class="sub">Tidak ada soal aktif yang cocok.</p>';
  hitungPilih();
}
function pilihSoal(id, on){ if (on) PK.pilih[id] = true; else delete PK.pilih[id]; hitungPilih(); }
function hitungPilih(){ $('jmlPilih').textContent = '(' + Object.keys(PK.pilih).length + ' dipilih)'; }

async function simpanPaket(id){
  var ids = PK.soal.filter(function(s){ return PK.pilih[s.id]; }).map(function(s){ return s.id; });
  var r = await api('simpanPaket', { id: id, nama: $('pNama').value, jenis: $('pJenis').value, mapel: $('pMapel').value,
    deskripsi: $('pDesk').value, durasi: $('pDurasi').value, mulai: $('pMulai').value, selesai: $('pSelesai').value,
    batas: $('pBatas').value, ulang: $('pUlang').value === 'TRUE', acakSoal: $('pAcakSoal').value === 'TRUE',
    acakOpsi: $('pAcakOpsi').value === 'TRUE', soalIds: ids });
  if (!r.ok) return alert(r.pesan);
  tutupModal(); tarikPaket();
}
async function hapusPaket(id){
  if (!confirm('Hapus paket ini? Tidak bisa dibatalkan.')) return;
  var r = await api('hapusPaket', { id: id });
  if (!r.ok) return alert(r.pesan);
  tutupModal(); tarikPaket();
}

/* ---------- Murid: daftar paket yang dirilis ---------- */
async function bukaPaketMurid(jenis){
  var r = await api('paketMurid'); if (!r.ok) return alert(r.pesan);
  var d = r.paket.filter(function(p){ return p.jenis === jenis; });
  var judul = jenis === 'simulasi' ? 'Simulasi' : 'Latihan';
  var h = '<div class="card" style="max-width:640px;margin:0 auto"><h1>' + judul + '</h1>'
    + '<p class="sub">' + (jenis === 'simulasi' ? 'Ujian dengan jadwal dari guru.' : 'Belajar mandiri kapan saja selama paket dibuka.') + '</p>'
    + (d.map(function(p){
      var info = esc(p.mapel) + ' · ' + p.jumlahSoal + ' soal · ' + p.durasi + ' menit<br>' + jadwalTeks(p.mulai, p.selesai)
        + '<br>Percobaan: ' + p.percobaan + (p.batas ? ' dari ' + p.batas : '') + (p.nilaiTerakhir != null ? ' · nilai terakhir: ' + p.nilaiTerakhir : '');
      return '<div class="row"><div class="n">' + esc(p.nama) + '<span class="badge b-' + (p.bisaMulai ? 'aktif' : 'draf') + '">' + esc(LABEL_FASE[p.fase]) + '</span></div>'
        + (p.deskripsi ? '<div class="m">' + esc(p.deskripsi) + '</div>' : '') + '<div class="m">' + info + '</div>'
        + (p.bisaMulai ? '<button onclick="mulaiPaket(\'' + esc(p.id) + '\')" style="background:#1e40af;color:#fff;border-color:#1e40af">Mulai</button>'
                       : '<span style="font-size:13px;color:#b45309">' + esc(p.alasan) + '</span>') + '</div>';
    }).join('') || '<p class="sub">Belum ada paket ' + judul.toLowerCase() + ' yang dirilis guru.</p>')
    + '<button class="go" style="background:#fff;color:#1e40af;border:1px solid #c7d2fe;margin-top:8px" onclick="tutupModal()">Tutup</button></div>';
  tutupModal();
  var m = document.createElement('div'); m.id = 'modal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.55);overflow:auto;padding:12px;z-index:10';
  m.innerHTML = h; document.body.appendChild(m);
}


/* ---------- Preview paket untuk admin: memakai susunan visual ujian murid ---------- */
async function previewPaket(id, index){
  var d = await api('detailPaket', { id: id });
  if (!d.ok) return alert(d.pesan);
  var ids = d.soalIds || [];
  if (!ids.length) return alert('Paket ini belum memiliki soal.');
  // Ambil detail lengkap tiap soal sesuai urutan paket.
  var hasil = await Promise.all(ids.map(function(sid){ return api('detailSoal', { id: sid }); }));
  var gagal = hasil.filter(function(x){ return !x.ok; })[0];
  if (gagal) return alert(gagal.pesan || 'Ada soal yang gagal dimuat.');
  PK.preview = { id: id, paket: d.paket, soal: hasil.map(function(x){
    var s = x.soal;
    return { id: s.id, tipe: s.tipe, pertanyaan: s.pertanyaan, gambar: s.gambar_url,
      opsi: (x.opsi || []).map(function(o){ return { label:o.label, teks:o.teks, gambar:o.gambar_url }; }),
      kategori: s.tipe === 'KATEGORI' ? ((x.opsi || []).length ? x.opsi.map(function(o){ return {label:o.label, teks:o.teks}; }) : [{label:'B',teks:'Benar'},{label:'S',teks:'Salah'}]) : [],
      pernyataan: (x.pernyataan || []).map(function(p){ return {urutan:p.urutan, teks:p.teks}; }) };
  }) };
  PK.previewIndex = Math.max(0, Math.min(Number(index) || 0, PK.preview.soal.length - 1));
  gambarPreviewPaket();
}
function gambarPreviewPaket(){
  if (!PK.preview) return;
  var p = PK.preview, i = PK.previewIndex, s = p.soal[i], n = p.soal.length;
  var isi = '<div class="top"><div><h1>' + esc(p.paket.nama) + '</h1><p class="sub" style="margin:0">Preview admin · ' + esc(p.paket.mapel || 'Campuran') + '</p></div><span class="badge b-draf">Preview</span></div>'
    + '<div class="card" id="pPreviewSoal">' + lencanaJenis(s) + '<p style="white-space:pre-wrap;margin-top:0"><b>' + (i+1) + '.</b> ' + esc(s.pertanyaan) + '</p>' + gbr(s.gambar)
    + (s.tipe === 'KATEGORI' ? previewKategori(s) : previewOpsi(s))
    + '<button class="go" style="margin-top:12px" onclick="editSoalDariPreview(\'' + esc(s.id) + '\',' + i + ')">Edit soal ini</button></div>'
    + '<div class="nav"><button ' + (i===0?'disabled':'') + ' onclick="geserPreview(-1)">‹ Sebelumnya</button><span class="sub" style="margin:0">Soal ' + (i+1) + ' dari ' + n + '</span><button ' + (i===n-1?'disabled':'') + ' onclick="geserPreview(1)">Berikutnya ›</button></div>'
    + '<div class="grid">' + p.soal.map(function(x,k){ return '<button class="' + (k===i?'skrg':'') + '" onclick="pilihPreview(' + k + ')">' + (k+1) + '</button>'; }).join('') + '</div>'
    + '<button class="go" style="background:#fff;color:#1e40af;border:1px solid #c7d2fe;margin-top:12px" onclick="tutupModal()">Tutup preview</button>';
  bukaModalHtml(isi);
}
function previewOpsi(s){
  return s.opsi.map(function(o,k){ return '<div class="opt" style="cursor:default">' + ind(s.tipe,false) + '<span class="hl">' + esc(o.label) + '.</span><span>' + esc(o.teks) + gbr(o.gambar) + '</span></div>'; }).join('');
}
function previewKategori(s){
  var kat = s.kategori || [{label:'B',teks:'Benar'},{label:'S',teks:'Salah'}];
  return '<div class="tabelkat"><table class="tkat"><thead><tr><th>Pernyataan</th>' + kat.map(function(k){return '<th>'+esc(k.teks)+'</th>';}).join('') + '</tr></thead><tbody>'
    + s.pernyataan.map(function(x){return '<tr><td style="white-space:pre-wrap">'+esc(x.urutan)+'. '+esc(x.teks)+'</td>'+kat.map(function(){return '<td class="c">'+ind('BS',false)+'</td>';}).join('')+'</tr>';}).join('')
    + '</tbody></table></div>';
}
function geserPreview(d){ pilihPreview(PK.previewIndex+d); }
function pilihPreview(i){ if (!PK.preview || i<0 || i>=PK.preview.soal.length) return; PK.previewIndex=i; gambarPreviewPaket(); }
function editSoalDariPreview(id, index){
  PK.previewIndex = index;
  bukaDetail(id, function(){ previewPaket(PK.preview.id, PK.previewIndex); });
}
