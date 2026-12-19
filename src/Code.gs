/** Code.gs — API JSON (dipanggil dari GitHub Pages lewat fetch POST) */

// Daftar aksi yang boleh dipanggil dari browser. Tahap berikutnya menambah di sini.
const ROUTE = {
  login:   function (d, token) { return apiLogin(d.username, d.password, d.peran); },
  cekSesi: function (d, token) { return apiCekSesi(token); },
  logout:  function (d, token) { return apiLogout(token); }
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
