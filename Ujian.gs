/** Ujian.gs — Pengerjaan soal murid, penilaian, riwayat, hasil & reset oleh admin (Tahap 5)
 *  Alur: mulaiSesi -> (simpanJawaban berulang) -> selesaiSesi / waktu habis -> hasilSesi.
 *  Jawaban tersimpan sebagai teks: PG 'B' · MCMA 'A,C' · KATEGORI JSON {"1":"S","2":"A,B"}.
 *  Kunci jawaban TIDAK PERNAH dikirim ke murid selama sesi berjalan.
 *  Catatan: pesan galat tidak boleh diawali kata "Sesi" (frontend menganggapnya login kedaluwarsa).
 */

const TOLERANSI_MS = 10000;   // kelonggaran jaringan saat menyimpan jawaban terakhir
const OFFSET_JAM = 7;         // Asia/Jakarta, tanpa DST

/* ---------- Pembantu waktu & acak ---------- */
function sekarangMs_() { return Date.now(); }
function epoch_(v) {
  if (v instanceof Date) return v.getTime();
  const m = String(v || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return NaN;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - OFFSET_JAM, +m[5], +(m[6] || 0));
}
function teksDetik_(ms) { return Utilities.formatDate(new Date(ms), APP.ZONA, 'yyyy-MM-dd HH:mm:ss'); }

// Pengacakan deterministik: urutan sama setiap kali sesi dibuka ulang.
function acakDengan_(arr, benih) {
  let h = 2166136261;
  for (let i = 0; i < benih.length; i++) h = Math.imul(h ^ benih.charCodeAt(i), 16777619) >>> 0;
  const rnd = function () {
    h = (h + 0x6D2B79F5) >>> 0;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const x = a[i]; a[i] = a[j]; a[j] = x;
  }
  return a;
}

/* ---------- Data soal ---------- */
function petaSoalLengkap_(ids) {
  const set = {}; ids.forEach(function (i) { set[String(i)] = true; });
  const soal = {};
  bacaSemua_('SOAL').forEach(function (r) {
    const id = String(r.id_soal);
    if (set[id]) soal[id] = { id: id, tipe: String(r.tipe), pertanyaan: String(r.pertanyaan), gambar: String(r.gambar_url || ''),
      kunci: kunciKeDaftar_(r.kunci), pembahasan: String(r.pembahasan || ''), opsi: [], pernyataan: [] };
  });
  bacaSemua_('OPSI').forEach(function (r) {
    const t = soal[String(r.id_soal)];
    if (t) t.opsi.push({ label: String(r.label), teks: String(r.teks), gambar: String(r.gambar_url || ''), benar: benar_(r.benar) });
  });
  bacaSemua_('PERNYATAAN').forEach(function (r) {
    const t = soal[String(r.id_soal)];
    if (t) t.pernyataan.push({ urutan: Number(r.urutan), teks: String(r.teks), kunci: String(r.kunci) });
  });
  Object.keys(soal).forEach(function (k) {
    soal[k].pernyataan.sort(function (a, b) { return a.urutan - b.urutan; });
    soal[k].opsi.sort(function (a, b) { return a.label < b.label ? -1 : 1; });
  });
  return soal;
}
function susunOpsi_(t, sesi, acak) {
  return acak && (t.tipe === 'PG' || t.tipe === 'MCMA') ? acakDengan_(t.opsi, String(sesi.id_sesi) + t.id) : t.opsi;
}
function normKunci_(k) {
  return unik_(String(k || '').toUpperCase().split(/[\s,;]+/).filter(String)).sort().join(',');
}

/* ---------- Jawaban ---------- */
function normalisasiJawaban_(t, mentah) {
  if (mentah == null || mentah === '') return '';
  if (t.tipe === 'PG' || t.tipe === 'MCMA') {
    const labels = t.opsi.map(function (o) { return o.label; });
    const pilih = unik_(String(mentah).toUpperCase().split(/[\s,;]+/).filter(String));
    if (pilih.some(function (x) { return labels.indexOf(x) < 0; })) throw new Error('Jawaban tidak valid.');
    if (t.tipe === 'PG' && pilih.length > 1) throw new Error('Soal pilihan ganda hanya boleh satu jawaban.');
    return pilih.sort().join(',');
  }
  let m = mentah;
  if (typeof m === 'string') { try { m = JSON.parse(m); } catch (e) { throw new Error('Jawaban tidak valid.'); } }
  const boleh = t.opsi.length ? t.opsi.map(function (o) { return o.label; }) : ['B', 'S'];
  const hasil = {};
  t.pernyataan.forEach(function (p) {
    const v = m[p.urutan];
    if (v == null) return;
    const arr = unik_((Array.isArray(v) ? v : String(v).split(/[\s,;]+/)).map(function (x) { return String(x).toUpperCase(); }).filter(String));
    if (!arr.length) return;
    if (arr.some(function (x) { return boleh.indexOf(x) < 0; })) throw new Error('Jawaban tidak valid.');
    if (!t.opsi.length && arr.length > 1) throw new Error('Pilih salah satu: Benar atau Salah.');
    hasil[p.urutan] = arr.sort().join(',');
  });
  return Object.keys(hasil).length ? JSON.stringify(hasil) : '';
}
// Peta id_soal -> nomor baris jawaban sesi ini. Hanya 2 kolom yang dibaca (bukan seluruh sheet).
function barisJawaban_(idSesi) {
  const sh = sheet_('JAWABAN'), last = sh.getLastRow(), peta = {};
  if (last < 2) return peta;
  const v = sh.getRange(2, 1, last - 1, 2).getValues(), id = String(idSesi);
  for (let i = 0; i < v.length; i++) if (String(v[i][0]) === id) peta[String(v[i][1])] = i + 2;
  return peta;
}
function jawabanSesi_(idSesi) {
  const baris = barisJawaban_(idSesi), ids = Object.keys(baris), hasil = {};
  if (!ids.length) return hasil;
  let min = 1e9, max = 0;
  ids.forEach(function (k) { if (baris[k] < min) min = baris[k]; if (baris[k] > max) max = baris[k]; });
  const v = sheet_('JAWABAN').getRange(min, 3, max - min + 1, 1).getValues();
  ids.forEach(function (k) { hasil[k] = { _baris: baris[k], jawaban: v[baris[k] - min][0] }; });
  return hasil;
}
// daftar: [{id, j}]. Validasi di luar kunci; kunci hanya dipegang saat menulis.
function simpanBatch_(sesi, daftar) {
  if (!daftar || !daftar.length) return;
  const ids = JSON.parse(sesi.urutan_soal), soal = petaSoalLengkap_(ids);
  const valid = daftar.map(function (x) {
    const id = String(x.id);
    if (ids.indexOf(id) < 0 || !soal[id]) throw new Error('Soal tidak termasuk dalam pengerjaan ini.');
    return { id: id, j: normalisasiJawaban_(soal[id], x.j) };
  });
  kunciSingkat_(function () {
    const baris = barisJawaban_(sesi.id_sesi), sekarang = waktuSekarang_(), sh = sheet_('JAWABAN'), baru = [];
    valid.forEach(function (x) {
      if (baris[x.id]) sh.getRange(baris[x.id], 3, 1, 2).setValues([[x.j, sekarang]]);
      else if (x.j !== '') baru.push({ id_sesi: sesi.id_sesi, id_soal: x.id, jawaban: x.j, diperbarui_pada: sekarang });
    });
    tambahBanyak_('JAWABAN', baru);
  });
}

/* ---------- Penilaian ---------- */
function skorSoal_(t, j, parsial) {
  if (!j) return { skor: 0, kosong: true };
  if (t.tipe === 'PG') return { skor: j === t.kunci[0] ? 1 : 0, kosong: false };
  if (t.tipe === 'MCMA') {
    const sel = j.split(','), kunci = t.kunci;
    const tepat = sel.filter(function (x) { return kunci.indexOf(x) >= 0; }).length, salah = sel.length - tepat;
    if (salah === 0 && tepat === kunci.length) return { skor: 1, kosong: false };
    return { skor: parsial ? Math.max(0, (tepat - salah) / kunci.length) : 0, kosong: false };
  }
  let ans = {};
  try { ans = JSON.parse(j); } catch (e) {}
  const semua = t.pernyataan.length > 0 && t.pernyataan.every(function (p) { return ans[p.urutan] === normKunci_(p.kunci); });
  return { skor: semua ? 1 : 0, kosong: false };
}
function hitungNilai_(sesi) {
  const ids = JSON.parse(sesi.urutan_soal);
  const soal = petaSoalLengkap_(ids), jwb = jawabanSesi_(sesi.id_sesi);
  const p = cari_('PENGATURAN', 'kunci', 'skor_parsial_mcma');
  const parsial = p ? benar_(p.nilai) : false;
  let benar = 0, salah = 0, kosong = 0, total = 0;
  const detail = {};
  ids.forEach(function (id) {
    const t = soal[id];
    const r = t ? skorSoal_(t, jwb[id] ? String(jwb[id].jawaban) : '', parsial) : { skor: 0, kosong: true };
    detail[id] = { skor: r.skor, kosong: r.kosong, jawaban: jwb[id] ? String(jwb[id].jawaban) : '' };
    total += r.skor;
    if (r.kosong) kosong++; else if (r.skor === 1) benar++; else salah++;
  });
  return { benar: benar, salah: salah, kosong: kosong, nilai: ids.length ? Math.round(total / ids.length * 1000) / 10 : 0, detail: detail };
}

// Aman dipanggil berulang: hanya sesi 'berjalan' yang diproses. Nilai dihitung di luar kunci;
// kunci hanya untuk memastikan sesi belum ditutup proses lain lalu menulis NILAI + status.
function selesaikan_(sesi) {
  if (String(sesi.status) !== 'berjalan') return;
  const h = hitungNilai_(sesi);
  const mulai = epoch_(sesi.waktu_mulai), akhir = Math.min(sekarangMs_(), epoch_(sesi.waktu_batas));
  const kolStatus = SKEMA.SESI.indexOf('status') + 1;
  kunciSingkat_(function () {
    if (String(sheet_('SESI').getRange(sesi._baris, kolStatus).getValue()) === 'berjalan') {
      tambahBanyak_('NILAI', [{ id_sesi: sesi.id_sesi, id_murid: sesi.id_murid, id_paket: sesi.id_paket, benar: h.benar, salah: h.salah,
        kosong: h.kosong, nilai: h.nilai, durasi_detik: Math.max(0, Math.round((akhir - mulai) / 1000)), dinilai_pada: waktuSekarang_() }]);
      ubah_('SESI', sesi._baris, { status: 'selesai', waktu_selesai: teksDetik_(akhir) });
    }
  });
  sesi.status = 'selesai';
}
// Menutup sesi yang waktunya habis; hasilkan jumlah yang diproses.
function selesaikanKadaluarsa_(filter, maks) {
  const sekarang = sekarangMs_(), daftar = bacaSemua_('SESI').filter(function (s) {
    return String(s.status) === 'berjalan' && sekarang > epoch_(s.waktu_batas) && (!filter || filter(s));
  }).slice(0, maks);
  daftar.forEach(selesaikan_);
  return daftar.length;
}
// Sapuan global (admin) paling sering sekali per 20 detik.
function sapuKadaluarsa_(maks) {
  try { const c = CacheService.getScriptCache(); if (c.get('sapu')) return; c.put('sapu', '1', 20); } catch (e) {}
  selesaikanKadaluarsa_(null, maks || 30);
}
function milikMurid_(s) { return function (x) { return String(x.id_murid) === String(s.id); }; }

/* ---------- Muatan untuk murid ---------- */
function sisaDetik_(sesi) { return Math.max(0, Math.floor((epoch_(sesi.waktu_batas) - sekarangMs_()) / 1000)); }

function payloadSesi_(sesi, paket) {
  const ids = JSON.parse(sesi.urutan_soal), soal = petaSoalLengkap_(ids), acak = benar_(paket.acak_opsi);
  const jwb = jawabanSesi_(sesi.id_sesi), jawaban = {};
  Object.keys(jwb).forEach(function (k) { jawaban[k] = String(jwb[k].jawaban); });
  const g = cari_('PENGATURAN', 'kunci', 'peringatan_getar');
  return {
    ok: true, idSesi: sesi.id_sesi, nama: paket.nama_paket, jenis: paket.jenis, durasiMenit: Number(paket.durasi_menit),
    sisaDetik: sisaDetik_(sesi), getar: g ? benar_(g.nilai) : true, jawaban: jawaban,
    soal: ids.filter(function (id) { return soal[id]; }).map(function (id) {   // tanpa kunci & pembahasan
      const t = soal[id];
      return {
        id: t.id, tipe: t.tipe, pertanyaan: t.pertanyaan, gambar: t.gambar,
        opsi: t.tipe === 'KATEGORI' ? [] : susunOpsi_(t, sesi, acak).map(function (o) { return { label: o.label, teks: o.teks, gambar: o.gambar }; }),
        kategori: t.tipe === 'KATEGORI' && t.opsi.length ? t.opsi.map(function (o) { return { label: o.label, teks: o.teks }; }) : null,
        pernyataan: t.pernyataan.map(function (p) { return { urutan: p.urutan, teks: p.teks }; })
      };
    })
  };
}

function reviewSesi_(sesi, paket) {
  const ids = JSON.parse(sesi.urutan_soal), soal = petaSoalLengkap_(ids), h = hitungNilai_(sesi), acak = benar_(paket.acak_opsi);
  return ids.filter(function (id) { return soal[id]; }).map(function (id) {
    const t = soal[id], d = h.detail[id];
    return {
      id: id, tipe: t.tipe, pertanyaan: t.pertanyaan, gambar: t.gambar, pembahasan: t.pembahasan,
      opsi: t.tipe === 'KATEGORI' ? [] : susunOpsi_(t, sesi, acak),
      kategori: t.tipe === 'KATEGORI' && t.opsi.length ? t.opsi.map(function (o) { return { label: o.label, teks: o.teks }; }) : null,
      pernyataan: t.pernyataan.map(function (p) { return { urutan: p.urutan, teks: p.teks, kunci: normKunci_(p.kunci) }; }),
      jawaban: d.jawaban, skor: d.skor, kosong: d.kosong
    };
  });
}

function hasilPayload_(sesi, paket) {
  const n = cari_('NILAI', 'id_sesi', sesi.id_sesi);
  if (!n) throw new Error('Hasil belum tersedia.');
  const akhir = teksWaktu_(paket.tanggal_selesai);
  // Latihan: pembahasan langsung. Simulasi: pembahasan dibuka setelah jadwal ditutup.
  const boleh = String(paket.jenis) === 'latihan' || (akhir && sekarangMenit_() > akhir);
  return {
    ok: true, idSesi: sesi.id_sesi, nama: paket.nama_paket, jenis: paket.jenis, percobaanKe: Number(sesi.percobaan_ke),
    nilai: Number(n.nilai), benar: Number(n.benar), salah: Number(n.salah), kosong: Number(n.kosong), durasi: Number(n.durasi_detik),
    review: boleh ? reviewSesi_(sesi, paket) : null, reviewDitunda: !boleh
  };
}
function sesiMilik_(s, idSesi) {
  const r = cari_('SESI', 'id_sesi', idSesi);
  if (!r || String(r.id_murid) !== String(s.id)) throw new Error('Data pengerjaan tidak ditemukan.');
  return r;
}

/* ---------- API murid ---------- */
function apiMulaiSesi(token, idPaket) {
  const s = wajibPeran_(token, 'murid');
  const paket = cari_('PAKET', 'id_paket', idPaket);
  if (!paket || String(paket.status) !== 'aktif') throw new Error('Paket tidak tersedia.');
  selesaikanKadaluarsa_(milikMurid_(s), 20);
  const punya = function () {
    return bacaSemua_('SESI').filter(function (x) {
      return String(x.id_murid) === String(s.id) && String(x.id_paket) === String(idPaket) && String(x.status) !== 'batal';
    });
  };
  const jalan0 = punya().filter(function (x) { return String(x.status) === 'berjalan'; })[0];
  if (jalan0) return payloadSesi_(jalan0, paket);            // lanjutkan, bukan percobaan baru

  const fase = fasePaket_(paket, sekarangMenit_());
  if (fase === 'belum') throw new Error('Paket ini belum dibuka.');
  if (fase === 'tutup') throw new Error('Waktu pengerjaan paket ini sudah berakhir.');
  const ids = idSoalPaket_(idPaket);
  if (!ids.length) throw new Error('Paket belum punya soal.');

  let sesi = null;
  kunciSingkat_(function () {   // bagian kritis singkat: cegah sesi ganda saat tombol ditekan dua kali
    segar_('SESI');
    const milik = punya(), jalan = milik.filter(function (x) { return String(x.status) === 'berjalan'; })[0];
    if (jalan) { sesi = jalan; return; }
    const id = idBaru_('SES'), sekarang = sekarangMs_();
    let akhir = sekarang + Number(paket.durasi_menit) * 60000;
    const tutup = epoch_(teksWaktu_(paket.tanggal_selesai));
    if (!isNaN(tutup)) akhir = Math.min(akhir, tutup + 59000);
    const urutan = benar_(paket.acak_soal) ? acakDengan_(ids, id) : ids;
    sesi = { id_sesi: id, id_murid: s.id, id_paket: idPaket, percobaan_ke: milik.length + 1,
      waktu_mulai: teksDetik_(sekarang), waktu_batas: teksDetik_(akhir), waktu_selesai: '', status: 'berjalan', urutan_soal: JSON.stringify(urutan) };
    tambahBanyak_('SESI', [sesi]);
  });
  return payloadSesi_(sesi, paket);
}

function apiAmbilSesi(token, idSesi) {
  const s = wajibPeran_(token, 'murid');
  const sesi = sesiMilik_(s, idSesi), paket = cari_('PAKET', 'id_paket', sesi.id_paket);
  if (String(sesi.status) === 'berjalan' && sekarangMs_() > epoch_(sesi.waktu_batas)) selesaikan_(sesi);
  if (String(sesi.status) === 'batal') throw new Error('Pengerjaan ini sudah direset oleh guru.');
  if (String(sesi.status) === 'selesai') return { ok: true, selesai: true, hasil: hasilPayload_(sesi, paket) };
  return payloadSesi_(sesi, paket);
}

function apiSimpanJawaban(token, idSesi, daftar) {
  const s = wajibPeran_(token, 'murid');
  const sesi = sesiMilik_(s, idSesi);
  if (String(sesi.status) === 'batal') return { ok: false, pesan: 'Pengerjaan ini sudah direset oleh guru.', ditutup: true };
  if (String(sesi.status) !== 'berjalan') return { ok: true, ditutup: true };
  if (sekarangMs_() > epoch_(sesi.waktu_batas) + TOLERANSI_MS) { selesaikan_(sesi); return { ok: true, ditutup: true }; }
  simpanBatch_(sesi, daftar);
  return { ok: true, sisaDetik: sisaDetik_(sesi) };
}

function apiSelesaiSesi(token, idSesi, daftar) {
  const s = wajibPeran_(token, 'murid');
  const sesi = sesiMilik_(s, idSesi), paket = cari_('PAKET', 'id_paket', sesi.id_paket);
  if (String(sesi.status) === 'batal') throw new Error('Pengerjaan ini sudah direset oleh guru.');
  if (String(sesi.status) === 'berjalan') {
    if (daftar && daftar.length && sekarangMs_() <= epoch_(sesi.waktu_batas) + TOLERANSI_MS) simpanBatch_(sesi, daftar);
    selesaikan_(sesi);
  }
  return hasilPayload_(sesi, paket);
}

function apiHasilSesi(token, idSesi) {
  const s = wajibPeran_(token, 'murid');
  const sesi = sesiMilik_(s, idSesi);
  if (String(sesi.status) !== 'selesai') throw new Error('Pengerjaan ini belum selesai.');
  return hasilPayload_(sesi, cari_('PAKET', 'id_paket', sesi.id_paket));
}

function apiRiwayatMurid(token) {
  const s = wajibPeran_(token, 'murid');
  selesaikanKadaluarsa_(milikMurid_(s), 20);
  const paket = {}, nilai = {};
  bacaSemua_('PAKET').forEach(function (p) { paket[p.id_paket] = p; });
  bacaSemua_('NILAI').forEach(function (n) { nilai[n.id_sesi] = n; });
  const daftar = bacaSemua_('SESI').filter(function (x) { return String(x.id_murid) === String(s.id) && String(x.status) === 'selesai' && nilai[x.id_sesi]; })
    .map(function (x) {
      const p = paket[x.id_paket], n = nilai[x.id_sesi];
      return { idSesi: x.id_sesi, paket: p ? p.nama_paket : '(paket dihapus)', jenis: p ? p.jenis : '', percobaanKe: Number(x.percobaan_ke),
        nilai: Number(n.nilai), benar: Number(n.benar), salah: Number(n.salah), kosong: Number(n.kosong), waktu: String(x.waktu_mulai) };
    });
  daftar.sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
  return { ok: true, riwayat: daftar };
}

function apiSesiBerjalan(token) {
  const s = wajibPeran_(token, 'murid');
  selesaikanKadaluarsa_(milikMurid_(s), 20);
  const paket = {};
  bacaSemua_('PAKET').forEach(function (p) { paket[p.id_paket] = p; });
  return { ok: true, berjalan: bacaSemua_('SESI').filter(function (x) { return String(x.id_murid) === String(s.id) && String(x.status) === 'berjalan'; })
    .map(function (x) { return { idSesi: x.id_sesi, idPaket: x.id_paket, paket: paket[x.id_paket] ? paket[x.id_paket].nama_paket : '', sisaDetik: sisaDetik_(x) }; }) };
}

/* ---------- API guru: hasil pekerjaan & reset ---------- */
function apiDaftarHasil(token, d) {
  wajibPeran_(token, 'admin');
  d = d || {};
  sapuKadaluarsa_(30);   // tutup sesi yang waktunya habis
  const murid = {}, paket = {}, nilai = {};
  bacaSemua_('MURID').forEach(function (m) { murid[m.id_murid] = m; });
  bacaSemua_('PAKET').forEach(function (p) { paket[p.id_paket] = p; });
  bacaSemua_('NILAI').forEach(function (n) { nilai[n.id_sesi] = n; });
  let daftar = bacaSemua_('SESI').filter(function (x) { return String(x.status) !== 'batal'; }).map(function (x) {
    const m = murid[x.id_murid] || {}, p = paket[x.id_paket] || {}, n = nilai[x.id_sesi];
    return { idSesi: x.id_sesi, murid: m.nama || '(murid dihapus)', kelas: m.kelas || '', idPaket: x.id_paket, paket: p.nama_paket || '(paket dihapus)',
      jenis: p.jenis || '', percobaanKe: Number(x.percobaan_ke), status: String(x.status), mulai: String(x.waktu_mulai),
      nilai: n ? Number(n.nilai) : null, benar: n ? Number(n.benar) : null, salah: n ? Number(n.salah) : null, kosong: n ? Number(n.kosong) : null,
      durasi: n ? Number(n.durasi_detik) : null };
  });
  if (d.idPaket) daftar = daftar.filter(function (x) { return String(x.idPaket) === String(d.idPaket); });
  if (d.kelas) daftar = daftar.filter(function (x) { return x.kelas === d.kelas; });
  daftar.sort(function (a, b) { return String(b.mulai).localeCompare(String(a.mulai)); });
  const total = daftar.length;
  return { ok: true, hasil: daftar.slice(0, 500), total: total, terpotong: total > 500,
    paket: Object.keys(paket).map(function (k) { return { id: k, nama: paket[k].nama_paket }; }) };
}

/* Reset = pengerjaan dibatalkan: jawaban & nilai dihapus, percobaan tidak dihitung lagi, murid boleh mengerjakan ulang.
   Baris SESI dipertahankan dengan status 'batal' sebagai jejak. */
function apiResetSesi(token, idSesi) {
  wajibPeran_(token, 'admin');
  const sesi = cari_('SESI', 'id_sesi', idSesi);
  if (!sesi) throw new Error('Data pengerjaan tidak ditemukan.');
  if (String(sesi.status) === 'batal') throw new Error('Pengerjaan ini sudah direset.');
  ubah_('SESI', sesi._baris, { status: 'batal', waktu_selesai: waktuSekarang_() });   // tutup dulu agar murid tidak menyimpan lagi
  const barisJ = barisJawaban_(idSesi);
  hapusBaris_('JAWABAN', Object.keys(barisJ).map(function (k) { return barisJ[k]; }));
  segar_('NILAI');
  hapusBaris_('NILAI', bacaSemua_('NILAI').filter(function (r) { return String(r.id_sesi) === String(idSesi); }).map(function (r) { return r._baris; }));
  const m = cari_('MURID', 'id_murid', sesi.id_murid);
  return { ok: true, murid: m ? m.nama : '' };
}
