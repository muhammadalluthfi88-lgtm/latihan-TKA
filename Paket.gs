/** Paket.gs — Paket soal: susun, rilis ke murid, daftar paket murid (Tahap 4)
 *  Status paket: 'draf' (belum terlihat murid) · 'aktif' (dirilis) · 'arsip' (disimpan, tidak tampil).
 *  Jenis paket : 'latihan' (belajar mandiri, jadwal opsional) · 'simulasi' (ujian terjadwal, jadwal wajib).
 */

const JENIS_PAKET = ['latihan', 'simulasi'];
const STATUS_PAKET = ['draf', 'aktif', 'arsip'];

/* ---------- Pembantu ---------- */
// 'yyyy-MM-ddTHH:mm' atau 'yyyy-MM-dd HH:mm[:ss]' -> 'yyyy-MM-dd HH:mm'; kosong -> ''; salah format -> null
function waktuMenit_(v) {
  const s = String(v || '').trim().replace('T', ' ');
  if (!s) return '';
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/);
  return m ? m[1] + '-' + m[2] + '-' + m[3] + ' ' + m[4] + ':' + m[5] : null;
}
// Nilai sel -> teks waktu (Sheets kadang mengubah teks tanggal menjadi Date)
function teksWaktu_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, APP.ZONA, 'yyyy-MM-dd HH:mm');
  return waktuMenit_(v) || '';
}
function sekarangMenit_() { return Utilities.formatDate(new Date(), APP.ZONA, 'yyyy-MM-dd HH:mm'); }
function benar_(v) { return String(v).toUpperCase() === 'TRUE'; }

function fasePaket_(p, sekarang) {
  const m = teksWaktu_(p.tanggal_mulai), s = teksWaktu_(p.tanggal_selesai);
  if (m && sekarang < m) return 'belum';
  if (s && sekarang > s) return 'tutup';
  return 'buka';
}
function idSoalPaket_(idPaket) {
  return bacaSemua_('PAKET_SOAL')
    .filter(function (r) { return String(r.id_paket) === String(idPaket); })
    .sort(function (a, b) { return Number(a.urutan) - Number(b.urutan); })
    .map(function (r) { return String(r.id_soal); });
}
function sesiPaket_(idPaket) {
  return bacaSemua_('SESI').filter(function (r) { return String(r.id_paket) === String(idPaket) && String(r.status) !== 'batal'; });
}
function samaDaftar_(a, b) {
  if (a.length !== b.length) return false;
  const x = a.slice().sort(), y = b.slice().sort();
  return x.every(function (v, i) { return v === y[i]; });
}

/* Periksa isian formulir; kembalikan nilai yang sudah dirapikan. */
function bacaPaketInput_(d) {
  const nama = String(d.nama || '').trim();
  if (!nama) throw new Error('Nama paket wajib diisi.');
  if (nama.length > 100) throw new Error('Nama paket maksimal 100 karakter.');
  const jenis = String(d.jenis || '').toLowerCase();
  if (JENIS_PAKET.indexOf(jenis) < 0) throw new Error('Jenis paket harus latihan atau simulasi.');
  let idMapel = '';
  if (String(d.mapel || '').trim()) {
    idMapel = petaMapel_()[String(d.mapel).trim().toLowerCase()];
    if (!idMapel) throw new Error('Mata pelajaran tidak dikenal.');
  }
  const durasi = Math.floor(Number(d.durasi));
  if (!(durasi >= 1 && durasi <= 300)) throw new Error('Durasi harus antara 1 dan 300 menit.');
  const batas = (d.batas === '' || d.batas == null) ? 0 : Math.floor(Number(d.batas));
  if (isNaN(batas) || batas < 0 || batas > 99) throw new Error('Batas percobaan 0 sampai 99 (0 = tanpa batas).');
  const mulai = waktuMenit_(d.mulai), selesai = waktuMenit_(d.selesai);
  if (mulai === null || selesai === null) throw new Error('Format tanggal/jam tidak valid.');
  if (mulai && selesai && selesai <= mulai) throw new Error('Waktu selesai harus setelah waktu mulai.');
  const ids = unik_((d.soalIds || []).map(String));
  if (ids.length > 200) throw new Error('Maksimal 200 soal per paket.');
  return {
    nama: nama, jenis: jenis, idMapel: idMapel, deskripsi: String(d.deskripsi || '').trim().slice(0, 500),
    durasi: durasi, batas: batas, mulai: mulai, selesai: selesai, ids: ids,
    ulang: d.ulang === false || String(d.ulang).toUpperCase() === 'FALSE' ? 'FALSE' : 'TRUE',
    acakSoal: d.acakSoal === true || String(d.acakSoal).toUpperCase() === 'TRUE' ? 'TRUE' : 'FALSE',
    acakOpsi: d.acakOpsi === true || String(d.acakOpsi).toUpperCase() === 'TRUE' ? 'TRUE' : 'FALSE'
  };
}

/* Semua soal harus ada, dan bila mapel dipilih harus sesuai. Kembalikan peta id->soal. */
function cekSoalPaket_(ids, idMapel) {
  const semua = {};
  bacaSemua_('SOAL').forEach(function (s) { semua[String(s.id_soal)] = s; });
  ids.forEach(function (id) {
    const s = semua[id];
    if (!s) throw new Error('Ada soal yang tidak ditemukan di Bank Soal. Muat ulang daftar soal.');
    if (idMapel && String(s.id_mapel) !== String(idMapel)) throw new Error('Semua soal harus sesuai mata pelajaran paket.');
  });
  return semua;
}

/* Syarat sebelum paket boleh dilihat murid. */
function masalahRilis_(p, semuaSoal) {
  const m = [];
  if (!p.ids.length) m.push('Paket belum punya soal.');
  const nonaktif = p.ids.filter(function (id) { return String(semuaSoal[id].status) !== 'aktif'; }).length;
  if (nonaktif) m.push(nonaktif + ' soal berstatus nonaktif. Aktifkan atau keluarkan dari paket.');
  if (p.jenis === 'simulasi') {
    if (!p.mulai || !p.selesai) m.push('Simulasi wajib punya waktu mulai dan selesai.');
  }
  if (p.selesai && p.selesai < sekarangMenit_()) m.push('Waktu selesai sudah lewat. Ubah jadwalnya.');
  return m;
}

/* Dipakai impor Excel: periksa isian paket SEBELUM soal ditulis, supaya tidak ada impor setengah jalan.
   Mapel paket otomatis: satu mapel bila semua soal sama, selain itu Campuran. */
function siapkanPaketImpor_(meta, daftarIdMapel, jumlahSoal) {
  const p = bacaPaketInput_(Object.assign({}, meta, { mapel: '', soalIds: [] }));
  const mp = unik_(daftarIdMapel);
  p.idMapel = mp.length === 1 ? mp[0] : '';
  if (jumlahSoal > 200) throw new Error('Maksimal 200 soal per paket.');
  return p;
}
function buatPaketDraf_(p, idSoal) {
  const id = idBaru_('PKT');
  tambahBanyak_('PAKET', [{
    id_paket: id, nama_paket: p.nama, id_mapel: p.idMapel, jenis: p.jenis, deskripsi: p.deskripsi, jumlah_soal: idSoal.length,
    durasi_menit: p.durasi, tanggal_mulai: p.mulai, tanggal_selesai: p.selesai, acak_soal: p.acakSoal, acak_opsi: p.acakOpsi,
    batas_percobaan: p.batas, izin_mengulang: p.ulang, status: 'draf', dibuat_pada: waktuSekarang_()
  }]);
  tambahBanyak_('PAKET_SOAL', idSoal.map(function (sid, i) { return { id_paket: id, id_soal: sid, urutan: i + 1 }; }));
  return id;
}

/* ---------- API guru ---------- */
function apiDaftarPaket(token) {
  wajibPeran_(token, 'admin');
  const mapel = {}, jumlah = {}, dikerjakan = {};
  bacaSemua_('MAPEL').forEach(function (m) { mapel[m.id_mapel] = m.nama_mapel; });
  bacaSemua_('PAKET_SOAL').forEach(function (r) { jumlah[r.id_paket] = (jumlah[r.id_paket] || 0) + 1; });
  bacaSemua_('SESI').forEach(function (r) { if (String(r.status) !== 'batal') dikerjakan[r.id_paket] = (dikerjakan[r.id_paket] || 0) + 1; });
  const sekarang = sekarangMenit_();
  const paket = bacaSemua_('PAKET').map(function (p) {
    return {
      id: p.id_paket, nama: p.nama_paket, mapel: mapel[p.id_mapel] || 'Campuran', jenis: p.jenis, status: p.status,
      jumlahSoal: jumlah[p.id_paket] || 0, durasi: Number(p.durasi_menit),
      mulai: teksWaktu_(p.tanggal_mulai), selesai: teksWaktu_(p.tanggal_selesai),
      fase: fasePaket_(p, sekarang), dikerjakan: dikerjakan[p.id_paket] || 0
    };
  });
  paket.reverse(); // terbaru di atas
  return { ok: true, paket: paket };
}

function apiDetailPaket(token, id) {
  wajibPeran_(token, 'admin');
  const p = cari_('PAKET', 'id_paket', id);
  if (!p) throw new Error('Paket tidak ditemukan.');
  const m = cari_('MAPEL', 'id_mapel', p.id_mapel);
  return {
    ok: true,
    paket: {
      id: p.id_paket, nama: p.nama_paket, jenis: p.jenis, mapel: m ? m.nama_mapel : '', deskripsi: p.deskripsi,
      durasi: Number(p.durasi_menit), mulai: teksWaktu_(p.tanggal_mulai), selesai: teksWaktu_(p.tanggal_selesai),
      acakSoal: benar_(p.acak_soal), acakOpsi: benar_(p.acak_opsi), batas: Number(p.batas_percobaan) || 0,
      ulang: benar_(p.izin_mengulang), status: p.status
    },
    soalIds: idSoalPaket_(p.id_paket),
    terkunci: sesiPaket_(p.id_paket).length > 0
  };
}

function apiSimpanPaket(token, d) {
  wajibPeran_(token, 'admin');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const p = bacaPaketInput_(d);
    const semuaSoal = cekSoalPaket_(p.ids, p.idMapel);
    const lama = d.id ? cari_('PAKET', 'id_paket', d.id) : null;
    if (d.id && !lama) throw new Error('Paket tidak ditemukan.');
    if (lama && String(lama.status) === 'arsip') throw new Error('Paket yang diarsipkan tidak bisa diedit. Jadikan draf dulu.');

    // Paket yang sedang dirilis tidak boleh diubah menjadi tidak layak.
    if (lama && String(lama.status) === 'aktif') {
      const m = masalahRilis_(p, semuaSoal);
      if (m.length) throw new Error('Paket sedang dirilis, perubahan ditolak:\n• ' + m.join('\n• '));
    }
    // Paket yang sudah dikerjakan: soal & aturan nilai dikunci agar nilai lama tetap adil.
    if (lama && sesiPaket_(lama.id_paket).length) {
      const sama = samaDaftar_(p.ids, idSoalPaket_(lama.id_paket)) && p.durasi === Number(lama.durasi_menit)
        && String(p.idMapel) === String(lama.id_mapel) && p.jenis === String(lama.jenis)
        && p.acakSoal === (benar_(lama.acak_soal) ? 'TRUE' : 'FALSE') && p.acakOpsi === (benar_(lama.acak_opsi) ? 'TRUE' : 'FALSE');
      if (!sama) throw new Error('Paket ini sudah dikerjakan murid. Soal, durasi, jenis, mapel, dan pengacakan dikunci. Buat paket baru bila perlu.');
    }

    const baris = {
      nama_paket: p.nama, id_mapel: p.idMapel, jenis: p.jenis, deskripsi: p.deskripsi, jumlah_soal: p.ids.length,
      durasi_menit: p.durasi, tanggal_mulai: p.mulai, tanggal_selesai: p.selesai, acak_soal: p.acakSoal, acak_opsi: p.acakOpsi,
      batas_percobaan: p.batas, izin_mengulang: p.ulang
    };
    let id;
    if (lama) {
      id = lama.id_paket;
      ubah_('PAKET', lama._baris, baris);
      hapusBaris_('PAKET_SOAL', bacaSemua_('PAKET_SOAL').filter(function (r) { return String(r.id_paket) === String(id); }).map(function (r) { return r._baris; }));
    } else {
      id = idBaru_('PKT');
      baris.id_paket = id; baris.status = 'draf'; baris.dibuat_pada = waktuSekarang_();
      tambahBanyak_('PAKET', [baris]);
    }
    tambahBanyak_('PAKET_SOAL', p.ids.map(function (sid, i) { return { id_paket: id, id_soal: sid, urutan: i + 1 }; }));
    return { ok: true, id: id };
  } finally { lock.releaseLock(); }
}

/* Ubah status: aktif = rilis ke murid, draf = tarik kembali, arsip = simpan tanpa tampil. */
function apiRilisPaket(token, id, status) {
  wajibPeran_(token, 'admin');
  if (STATUS_PAKET.indexOf(status) < 0) throw new Error('Status tidak valid.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const row = cari_('PAKET', 'id_paket', id);
    if (!row) throw new Error('Paket tidak ditemukan.');
    if (status === 'aktif') {
      const ids = idSoalPaket_(id);
      const semuaSoal = cekSoalPaket_(ids, row.id_mapel);
      const p = {
        ids: ids, jenis: String(row.jenis),
        mulai: teksWaktu_(row.tanggal_mulai), selesai: teksWaktu_(row.tanggal_selesai)
      };
      const m = masalahRilis_(p, semuaSoal);
      if (m.length) throw new Error('Paket belum bisa dirilis:\n• ' + m.join('\n• '));
    }
    let tokenBaru = '';
    if (status === 'aktif') {
      // Hanya satu paket yang aktif: paket aktif lain otomatis ditarik ke draf, token ujian dibuat baru.
      bacaSemua_('PAKET').forEach(function (x) {
        if (String(x.status) === 'aktif' && String(x.id_paket) !== String(id)) ubah_('PAKET', x._baris, { status: 'draf' });
      });
      tokenBaru = buatTokenUjian_();
      setPengaturan_('token_ujian', tokenBaru, 'Token ujian yang tampil di halaman peserta');
    }
    ubah_('PAKET', row._baris, { status: status });
    return { ok: true, status: status, token: tokenBaru };
  } finally { lock.releaseLock(); }
}

function apiHapusPaket(token, id) {
  wajibPeran_(token, 'admin');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const row = cari_('PAKET', 'id_paket', id);
    if (!row) throw new Error('Paket tidak ditemukan.');
    if (sesiPaket_(id).length) throw new Error('Paket sudah dikerjakan murid. Arsipkan saja, jangan dihapus.');
    hapusBaris_('PAKET_SOAL', bacaSemua_('PAKET_SOAL').filter(function (r) { return String(r.id_paket) === String(id); }).map(function (r) { return r._baris; }));
    hapusBaris_('PAKET', [row._baris]);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- API murid ---------- */
// Hanya metadata paket yang dirilis. Kunci jawaban dan pembahasan tidak pernah dikirim di sini.
function apiPaketMurid(token) {
  const s = wajibPeran_(token, 'murid');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { selesaikanKadaluarsa_(function (x) { return String(x.id_murid) === String(s.id); }, 20); } finally { lock.releaseLock(); }
  const sekarang = sekarangMenit_();
  const mapel = {}, jumlah = {}, percobaan = {}, nilaiAkhir = {}, berjalan = {};
  bacaSemua_('MAPEL').forEach(function (m) { mapel[m.id_mapel] = m.nama_mapel; });
  bacaSemua_('PAKET_SOAL').forEach(function (r) { jumlah[r.id_paket] = (jumlah[r.id_paket] || 0) + 1; });
  bacaSemua_('SESI').forEach(function (r) {
    if (String(r.id_murid) !== String(s.id) || String(r.status) === 'batal') return;
    percobaan[r.id_paket] = (percobaan[r.id_paket] || 0) + 1;
    if (String(r.status) === 'berjalan') berjalan[r.id_paket] = r.id_sesi;
  });
  bacaSemua_('NILAI').forEach(function (r) {
    if (String(r.id_murid) !== String(s.id)) return;
    const k = nilaiAkhir[r.id_paket];
    if (!k || String(r.dinilai_pada) >= k.waktu) nilaiAkhir[r.id_paket] = { waktu: String(r.dinilai_pada), nilai: Number(r.nilai) };
  });

  const daftar = bacaSemua_('PAKET').filter(function (p) {
    return String(p.status) === 'aktif' && (jumlah[p.id_paket] || 0) > 0;
  }).map(function (p) {
    const fase = fasePaket_(p, sekarang), batas = Number(p.batas_percobaan) || 0, pakai = percobaan[p.id_paket] || 0;
    let alasan = '';
    if (fase === 'belum') alasan = 'Belum dibuka.';
    else if (fase === 'tutup') alasan = 'Waktu pengerjaan sudah berakhir.';
    else if (!benar_(p.izin_mengulang) && pakai >= 1) alasan = 'Paket ini hanya boleh dikerjakan sekali.';
    else if (batas > 0 && pakai >= batas) alasan = 'Batas percobaan sudah habis.';
    if (berjalan[p.id_paket]) alasan = '';   // pengerjaan yang sedang berjalan boleh dilanjutkan
    return {
      id: p.id_paket, nama: p.nama_paket, jenis: p.jenis, mapel: mapel[p.id_mapel] || 'Campuran', deskripsi: p.deskripsi,
      jumlahSoal: jumlah[p.id_paket], durasi: Number(p.durasi_menit),
      mulai: teksWaktu_(p.tanggal_mulai), selesai: teksWaktu_(p.tanggal_selesai),
      fase: fase, batas: batas, percobaan: pakai, bisaMulai: alasan === '', alasan: alasan, lanjut: !!berjalan[p.id_paket],
      nilaiTerakhir: nilaiAkhir[p.id_paket] ? nilaiAkhir[p.id_paket].nilai : null
    };
  });
  // Yang bisa dikerjakan di atas, lalu urut waktu mulai.
  daftar.sort(function (a, b) {
    return (b.bisaMulai - a.bisaMulai) || String(a.mulai || '9').localeCompare(String(b.mulai || '9')) || String(a.nama).localeCompare(String(b.nama));
  });
  return { ok: true, paket: daftar };
}


/* ---------- Token ujian & paket aktif (alur peserta seperti TKA) ---------- */
function buatTokenUjian_() {
  const h = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += h.charAt(Math.floor(Math.random() * h.length));
  return s;
}
function setPengaturan_(kunci, nilai, ket) {
  const r = cari_('PENGATURAN', 'kunci', kunci);
  if (r) ubah_('PENGATURAN', r._baris, { nilai: nilai });
  else tambah_('PENGATURAN', { kunci: kunci, nilai: nilai, keterangan: ket || '' });
}
function tokenUjian_() {
  const r = cari_('PENGATURAN', 'kunci', 'token_ujian');
  if (r && String(r.nilai).trim()) return String(r.nilai).trim().toUpperCase();
  const t = buatTokenUjian_();
  setPengaturan_('token_ujian', t, 'Token ujian yang tampil di halaman peserta');
  return t;
}

/* Paket yang sedang diaktifkan guru + keadaan murid ini (sedang mengerjakan / hasil terakhir / boleh mengulang). */
function apiPaketAktif(token) {
  const s = wajibPeran_(token, 'murid');
  return dalamLock_(function () {
    selesaikanKadaluarsa_(function (x) { return String(x.id_murid) === String(s.id); }, 20);
    const jumlah = {}, mapel = {};
    bacaSemua_('PAKET_SOAL').forEach(function (r) { jumlah[r.id_paket] = (jumlah[r.id_paket] || 0) + 1; });
    bacaSemua_('MAPEL').forEach(function (m) { mapel[m.id_mapel] = m.nama_mapel; });
    const aktif = bacaSemua_('PAKET').filter(function (p) { return String(p.status) === 'aktif' && (jumlah[p.id_paket] || 0) > 0; });
    if (!aktif.length) return { ok: true, ada: false };
    const p = aktif[aktif.length - 1];
    const milik = bacaSemua_('SESI').filter(function (x) {
      return String(x.id_murid) === String(s.id) && String(x.id_paket) === String(p.id_paket) && String(x.status) !== 'batal';
    });
    const jalan = milik.filter(function (x) { return String(x.status) === 'berjalan'; })[0];
    const nilai = {};
    bacaSemua_('NILAI').forEach(function (n) { nilai[n.id_sesi] = n; });
    const selesai = milik.filter(function (x) { return String(x.status) === 'selesai' && nilai[x.id_sesi]; })
      .sort(function (a, b) { return Number(b.percobaan_ke) - Number(a.percobaan_ke); });
    const akhir = selesai[0] ? { idSesi: selesai[0].id_sesi, percobaanKe: Number(selesai[0].percobaan_ke), nilai: Number(nilai[selesai[0].id_sesi].nilai),
      benar: Number(nilai[selesai[0].id_sesi].benar), salah: Number(nilai[selesai[0].id_sesi].salah), kosong: Number(nilai[selesai[0].id_sesi].kosong) } : null;
    let ringkas = null;
    if (selesai.length) {
      const v = selesai.map(function (x) { return Number(nilai[x.id_sesi].nilai); });
      const jml = v.reduce(function (a, b) { return a + b; }, 0);
      ringkas = { tertinggi: Math.max.apply(null, v), terendah: Math.min.apply(null, v), rata: Math.round(jml / v.length * 10) / 10, jumlah: v.length };
    }
    const fase = fasePaket_(p, sekarangMenit_()), batas = Number(p.batas_percobaan) || 0;
    let alasan = '';
    if (fase === 'belum') alasan = 'Tes ini belum dibuka.';
    else if (fase === 'tutup') alasan = 'Waktu pengerjaan tes ini sudah berakhir.';
    else if (batas > 0 && milik.length >= batas) alasan = 'Batas percobaan sudah habis.';
    return {
      ok: true, ada: true, token: tokenUjian_(),
      paket: { id: p.id_paket, nama: p.nama_paket, mapel: mapel[p.id_mapel] || 'Campuran', deskripsi: p.deskripsi, jumlahSoal: jumlah[p.id_paket], durasi: Number(p.durasi_menit) },
      berjalan: jalan ? jalan.id_sesi : '', terakhir: akhir, ringkas: ringkas, percobaan: milik.length,
      bisaMulai: alasan === '', alasan: alasan
    };
  });
}
