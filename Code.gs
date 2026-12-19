/** Code.gs — API JSON (dipanggil dari GitHub Pages lewat fetch POST) */

// Daftar aksi yang boleh dipanggil dari browser. Tahap berikutnya menambah di sini.
const ROUTE = {
  login:   function (d, token) { return apiLogin(d.username, d.password, d.peran); },
  cekSesi: function (d, token) { return apiCekSesi(token); },
  logout:  function (d, token) { return apiLogout(token); },
  // Dashboard guru
  ringkasanGuru: function (d, token) { return apiRingkasanGuru(token); },
  daftarMurid:   function (d, token) { return apiDaftarMurid(token); },
  ubahStatus:    function (d, token) { return apiUbahStatusMurid(token, d.id, d.status); },
  resetPassword: function (d, token) { return apiResetPasswordMurid(token, d.id); },
  // Dashboard murid
  ringkasanMurid: function (d, token) { return apiRingkasanMurid(token); },
  // Bank Soal
  daftarSoal:    function (d, token) { return apiDaftarSoal(token); },
  detailSoal:    function (d, token) { return apiDetailSoal(token, d.id); },
  simpanSoal:    function (d, token) { return apiSimpanSoal(token, d); },
  hapusSoal:     function (d, token) { return apiHapusSoal(token, d.id); },
  validasiImpor: function (d, token) { return apiValidasiImpor(token, d.payload); },
  imporSoal:     function (d, token) { return apiImporSoal(token, d.payload, d.paket); },
  // Paket soal (guru)
  daftarPaket:   function (d, token) { return apiDaftarPaket(token); },
  detailPaket:   function (d, token) { return apiDetailPaket(token, d.id); },
  simpanPaket:   function (d, token) { return apiSimpanPaket(token, d); },
  rilisPaket:    function (d, token) { return apiRilisPaket(token, d.id, d.status); },
  hapusPaket:    function (d, token) { return apiHapusPaket(token, d.id); },
  // Paket soal (murid)
  paketMurid:    function (d, token) { return apiPaketMurid(token); },
  paketAktif:    function (d, token) { return apiPaketAktif(token); },
  laporan:       function (d, token) { return apiLaporan(token, d); },
  dataKartu:     function (d, token) { return apiDataKartu(token, d); },
  // Pengerjaan soal (murid)
  mulaiSesi:     function (d, token) { return apiMulaiSesi(token, d.idPaket); },
  ambilSesi:     function (d, token) { return apiAmbilSesi(token, d.idSesi); },
  simpanJawaban: function (d, token) { return apiSimpanJawaban(token, d.idSesi, d.jawaban); },
  selesaiSesi:   function (d, token) { return apiSelesaiSesi(token, d.idSesi, d.jawaban); },
  hasilSesi:     function (d, token) { return apiHasilSesi(token, d.idSesi); },
  riwayatMurid:  function (d, token) { return apiRiwayatMurid(token); },
  sesiBerjalan:  function (d, token) { return apiSesiBerjalan(token); },
  // Hasil pekerjaan (guru)
  daftarHasil:   function (d, token) { return apiDaftarHasil(token, d); },
  resetSesi:     function (d, token) { return apiResetSesi(token, d.idSesi); }
};

function doGet() {
  return json_({ ok: true, aplikasi: APP.NAMA, sekolah: APP.SEKOLAH, pesan: 'API aktif.' });
}

function doPost(e) {
  let hasil;
  try {
    const req = JSON.parse(e.postData.contents);
    const fn = ROUTE[req.aksi];
    hasil = fn ? proses_(function () { return fn(req.data || {}, req.token); })
               : { ok: false, pesan: 'Aksi tidak dikenal.' };
  } catch (err) {
    hasil = { ok: false, pesan: 'Permintaan tidak valid.' };
  }
  return json_(hasil);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
