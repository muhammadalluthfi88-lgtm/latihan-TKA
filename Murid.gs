/** Murid.gs — impor murid lewat spreadsheet + API dashboard (Tahap 2) */

/* ---------- Impor lewat spreadsheet ---------- */
function siapkanImporMurid() {
  const ss = getSS_();
  const sh = ss.getSheetByName('IMPOR_MURID') || ss.insertSheet('IMPOR_MURID');
  sh.getRange(1, 1, 1, 5).setValues([['nama', 'kelas', 'username (boleh kosong)', 'password (boleh kosong)', 'status']]).setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.getRange(2, 1, sh.getMaxRows() - 1, 5).setNumberFormat('@');
  ss.toast('Isi nama dan kelas mulai baris 2, lalu jalankan prosesImporMurid.');
}

function prosesImporMurid() {
  const sh = getSS_().getSheetByName('IMPOR_MURID');
  if (!sh || sh.getLastRow() < 2) throw new Error('Isi data di sheet IMPOR_MURID dulu.');
  const data = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues();
  const dipakai = {};
  bacaSemua_('MURID').forEach(function (m) { dipakai[String(m.username).toLowerCase()] = true; });
  let ok = 0;

  const hasil = data.map(function (r) {
    const nama = String(r[0]).trim();
    if (!nama || String(r[4]).indexOf('OK') === 0) return r;
    let kelas = String(r[1]).replace(/\s/g, '').toUpperCase();
    if (/^6[AB]$/.test(kelas)) kelas = '6-' + kelas.charAt(1);
    let user = String(r[2]).trim().toLowerCase();
    let pw = String(r[3]).trim();
    const gagal = function (p) { return [r[0], r[1], r[2], r[3], 'GAGAL: ' + p]; };

    if (kelas !== '6-A' && kelas !== '6-B') return gagal('kelas harus 6-A atau 6-B');
    if (!user) user = usernameDari_(nama, dipakai);
    if (dipakai[user]) return gagal('username sudah dipakai');
    if (!pw) pw = passwordMurid_(6);
    if (pw.length < 6) return gagal('password minimal 6 karakter');

    buatAkun_('MURID', { id_murid: idBaru_('MRD'), nama: nama, kelas: kelas, username: user }, pw);
    dipakai[user] = true; ok++;
    return [nama, kelas, user, pw, 'OK'];
  });

  sh.getRange(2, 1, hasil.length, 5).setValues(hasil);
  getSS_().toast(ok + ' murid berhasil dibuat. Cek kolom status.');
}

function bersihkanImporMurid() {
  const sh = getSS_().getSheetByName('IMPOR_MURID');
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 4, sh.getLastRow() - 1, 1).clearContent();
}

function usernameDari_(nama, dipakai) {
  const dasar = nama.toLowerCase().split(/\s+/)[0].replace(/[^a-z0-9]/g, '') || 'murid';
  let u = dasar, n = 1;
  while (dipakai[u]) { n++; u = dasar + n; }
  return u;
}
function passwordMurid_(n) {   // n angka + '*'
  let s = '';
  for (let i = 0; i < n; i++) s += Math.floor(Math.random() * 10);
  return s + '*';
}

/* ---------- API dashboard guru ---------- */
function apiRingkasanGuru(token) {
  wajibPeran_(token, 'admin');
  const murid = bacaSemua_('MURID'), paket = bacaSemua_('PAKET');
  const p = cari_('PENGATURAN', 'kunci', 'kelas_tersedia');
  const daftarKelas = (p ? String(p.nilai) : '6-A,6-B').split(',').map(function (k) { return k.trim(); }).filter(String);
  const perKelas = {};
  daftarKelas.forEach(function (k) { perKelas[k] = 0; });
  murid.forEach(function (m) { const k = String(m.kelas); perKelas[k] = (perKelas[k] || 0) + 1; });
  return {
    ok: true, jumlahKelas: daftarKelas.length, kelas: daftarKelas, perKelas: perKelas,
    totalMurid: murid.length, totalPaket: paket.length,
    simulasiAktif: paket.filter(function (x) { return String(x.jenis) === 'simulasi' && String(x.status) === 'aktif'; }).length
  };
}
function apiDaftarMurid(token) {
  wajibPeran_(token, 'admin');
  const daftar = bacaSemua_('MURID').map(function (m) {
    return { id: m.id_murid, nama: m.nama, kelas: m.kelas, username: m.username, status: m.status, loginTerakhir: m.login_terakhir };
  });
  daftar.sort(function (a, b) { return String(a.kelas).localeCompare(String(b.kelas)) || String(a.nama).localeCompare(String(b.nama)); });
  return { ok: true, murid: daftar };
}
function apiUbahStatusMurid(token, id, status) {
  wajibPeran_(token, 'admin');
  if (status !== 'aktif' && status !== 'nonaktif') throw new Error('Status tidak valid.');
  const m = cari_('MURID', 'id_murid', id);
  if (!m) throw new Error('Murid tidak ditemukan.');
  ubah_('MURID', m._baris, { status: status });
  return { ok: true };
}
function apiResetPasswordMurid(token, id) {
  wajibPeran_(token, 'admin');
  const m = cari_('MURID', 'id_murid', id);
  if (!m) throw new Error('Murid tidak ditemukan.');
  const pw = passwordMurid_(6), salt = buatSalt_();
  ubah_('MURID', m._baris, { salt: salt, password_hash: hashPassword_(pw, salt) });
  catatPasswordKartu_(m.username, pw);   // jaga kartu login tetap cocok dengan password terbaru
  return { ok: true, username: m.username, password: pw };
}

/* ---------- API dashboard murid ---------- */
function apiRingkasanMurid(token) {
  const s = wajibPeran_(token, 'murid');
  const n = bacaSemua_('NILAI').filter(function (r) { return String(r.id_murid) === String(s.id); });
  const nilai = n.map(function (r) { return Number(r.nilai); }).filter(function (x) { return !isNaN(x); });
  const jumlah = nilai.length;
  return {
    ok: true, nama: s.nama, kelas: s.kelas, totalPercobaan: jumlah,
    rataRata: jumlah ? Math.round(nilai.reduce(function (a, b) { return a + b; }, 0) / jumlah) : 0,
    tertinggi: jumlah ? Math.max.apply(null, nilai) : 0,
    terakhir: jumlah ? nilai[jumlah - 1] : 0
  };
}


/* ---------- Kartu login peserta ----------
   Password murid hanya tersimpan sebagai hash. Teks aslinya hanya ada di kolom password sheet IMPOR_MURID
   (selama belum dibersihkan), jadi kartu dibuat dari sheet itu. */
function catatPasswordKartu_(username, pw) {
  try {
    const sh = getSS_().getSheetByName('IMPOR_MURID');
    if (!sh || sh.getLastRow() < 2) return;
    const data = sh.getRange(2, 3, sh.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < data.length; i++) {
      if (String(data[i][0]).trim().toLowerCase() === String(username).toLowerCase()) { sh.getRange(i + 2, 4).setValue(pw); return; }
    }
  } catch (e) { /* tidak mengganggu reset */ }
}
function pengaturanKartu_() {
  const ambil = function (k, d) { const r = cari_('PENGATURAN', 'kunci', k); return r && String(r.nilai).trim() ? String(r.nilai).trim() : d; };
  return { judul: ambil('kartu_judul', 'KARTU LOGIN'), subjudul: ambil('kartu_subjudul', 'LATIHAN TKA UPT SDN 164 GRESIK'), tahun: ambil('kartu_tahun', '2027') };
}
function apiDataKartu(token, d) {
  wajibPeran_(token, 'admin');
  d = d || {};
  const murid = {};
  bacaSemua_('MURID').forEach(function (m) { murid[String(m.username).toLowerCase()] = m; });
  const sh = getSS_().getSheetByName('IMPOR_MURID');
  const kartu = [], ada = {};
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(function (r) {
      const user = String(r[2]).trim(), pw = String(r[3]).trim(), m = murid[user.toLowerCase()];
      if (!user || !pw || !m || String(m.status) !== 'aktif') return;
      ada[user.toLowerCase()] = true;
      if (d.kelas && String(m.kelas) !== String(d.kelas)) return;
      kartu.push({ nama: m.nama, kelas: m.kelas, username: m.username, password: pw });
    });
  }
  const tanpa = [];
  Object.keys(murid).forEach(function (u) {
    const m = murid[u];
    if (String(m.status) !== 'aktif' || ada[u]) return;
    if (d.kelas && String(m.kelas) !== String(d.kelas)) return;
    tanpa.push(m.nama);
  });
  return { ok: true, kartu: kartu, tanpaPassword: tanpa, pengaturan: pengaturanKartu_() };
}
