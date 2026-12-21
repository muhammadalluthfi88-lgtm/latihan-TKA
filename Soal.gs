/** Soal.gs — Bank Soal & impor Excel (Tahap 3) */

/* ---------- Pembantu ---------- */
function petaMapel_() {  // nama(lowercase) -> id
  const m = {};
  bacaSemua_('MAPEL').forEach(function (x) { m[String(x.nama_mapel).trim().toLowerCase()] = x.id_mapel; });
  return m;
}
function gambarAman_(url) {  // link Google Drive -> link tampilan langsung
  url = String(url || '').trim();
  if (!url) return '';
  if (/drive\.google\.com|docs\.google\.com/.test(url)) {
    const m = url.match(/\/d\/([\w-]+)/) || url.match(/[?&]id=([\w-]+)/);
    if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1000';
  }
  return url;
}
function kunciKeDaftar_(k) { return unik_(String(k || '').toUpperCase().split(/[\s,;]+/).filter(String)); }
function unik_(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
/* Tambah banyak baris sekaligus. Kunci hanya dipegang selama menulis (milidetik). */
function tambahBanyak_(nama, daftar) {
  if (!daftar.length) return;
  kunciSingkat_(function () {
    const sh = sheet_(nama), kol = SKEMA[nama];
    const awal = sh.getLastRow() + 1, akhir = awal + daftar.length - 1, maks = sh.getMaxRows();
    if (maks < akhir) {   // tambah blok besar sekaligus agar jarang menyisipkan baris
      sh.insertRowsAfter(maks, Math.max(akhir - maks, 200));
      sh.getRange(maks + 1, 1, sh.getMaxRows() - maks, kol.length).setNumberFormat('@');
    }
    sh.getRange(awal, 1, daftar.length, kol.length).setValues(daftar.map(function (o) {
      return kol.map(function (k) { return o[k] === undefined ? '' : o[k]; });
    }));
  });
  segar_(nama);
}
/* Hapus baris: baris berurutan dihapus dalam satu panggilan. */
function hapusBaris_(nama, daftarBaris) {
  if (!daftarBaris.length) return;
  kunciSingkat_(function () {
    const sh = sheet_(nama), a = daftarBaris.slice().sort(function (x, y) { return y - x; });
    let i = 0;
    while (i < a.length) {
      let j = i;
      while (j + 1 < a.length && a[j + 1] === a[j] - 1) j++;
      sh.deleteRows(a[j], j - i + 1);
      i = j + 1;
    }
  });
  segar_(nama);
}

/* Kunci pernyataan soal KATEGORI.
   - Tanpa baris di sheet OPSI: kategori bawaan Benar/Salah (satu kunci, disimpan 'B' / 'S').
   - Dengan baris di sheet OPSI: kategori bebas (mis. Fakta/Opini). Setiap pernyataan hanya boleh
     satu kunci (nama atau huruf kategori). Disimpan sebagai satu huruf, mis. 'A'. */
function kunciPernyataan_(t, mentah) {
  const v = String(mentah || '').trim();
  if (!v) return { err: 'kunci wajib diisi' };
  if (!t.opsi.length) {
    const x = v.toLowerCase();
    if (['benar', 'b', 'true', 'ya'].indexOf(x) >= 0) return { kunci: 'B' };
    if (['salah', 's', 'false', 'tidak'].indexOf(x) >= 0) return { kunci: 'S' };
    return { err: 'kunci harus Benar atau Salah (atau isi kategori di sheet OPSI untuk kategori lain)' };
  }
  const cari = function (s) {
    const k = s.trim().toLowerCase();
    const o = t.opsi.filter(function (o) { return o.label.toLowerCase() === k || o.teks.toLowerCase() === k; });
    return o.length ? o[0].label : '';
  };
  let hasil = [];
  const utuh = cari(v);
  if (utuh) hasil = [utuh];
  else {
    const bagian = v.split(/[,;|]/).filter(function (x) { return x.trim(); });
    for (let i = 0; i < bagian.length; i++) {
      const l = cari(bagian[i]);
      if (!l) return { err: 'kategori "' + bagian[i].trim() + '" tidak ada di sheet OPSI soal ' + t.kode + ' (pilihan: ' + t.opsi.map(function (o) { return o.teks || o.label; }).join(', ') + ')' };
      hasil.push(l);
    }
  }
  hasil = unik_(hasil);
  if (hasil.length > 1) return { err: 'kunci hanya boleh satu kategori per pernyataan (soal ' + t.kode + ')' };
  return { kunci: hasil[0] };
}

/* ---------- Validasi impor ---------- */
function validasiImpor_(p) {
  const galat = [], mapel = petaMapel_();
  const soal = p.soal || [], opsi = p.opsi || [], prn = p.pernyataan || [];
  const g = function (sheet, baris, pesan) { if (galat.length < 100) galat.push({ sheet: sheet, baris: baris, pesan: pesan }); };
  const cekGbr = function (u, sheet, b) {
    const x = gambarAman_(u);
    if (x && !/^https?:\/\//i.test(x)) g(sheet, b, 'gambar_url harus berupa link (http/https)');
    return x;
  };
  if (!soal.length) g('SOAL', '-', 'Tidak ada soal di sheet SOAL.');
  if (soal.length > 200) g('SOAL', '-', 'Maksimal 200 soal per impor.');

  const peta = {};
  soal.forEach(function (s) {
    const b = s._baris, kode = String(s.kode || '').trim();
    if (!kode) return g('SOAL', b, 'kode wajib diisi');
    if (peta[kode]) return g('SOAL', b, 'kode "' + kode + '" dobel');
    const tipe = String(s.tipe || '').trim().toUpperCase();
    const idm = mapel[String(s.mapel || '').trim().toLowerCase()];
    if (!idm) g('SOAL', b, 'mapel "' + (s.mapel || '') + '" tidak dikenal (Bahasa Indonesia / Matematika)');
    if (['PG', 'MCMA', 'KATEGORI'].indexOf(tipe) < 0) g('SOAL', b, 'tipe harus PG, MCMA, atau KATEGORI');
    if (!String(s.pertanyaan || '').trim()) g('SOAL', b, 'pertanyaan wajib diisi');
    peta[kode] = { kode: kode, baris: b, idm: idm, tipe: tipe, materi: String(s.materi || '').trim(),
      pertanyaan: String(s.pertanyaan || '').trim(), gambar: cekGbr(s.gambar_url, 'SOAL', b),
      kunci: kunciKeDaftar_(s.kunci), pembahasan: String(s.pembahasan || '').trim(), opsi: [], pernyataan: [] };
  });

  opsi.forEach(function (o) {
    const b = o._baris, t = peta[String(o.kode_soal || '').trim()];
    if (!t) return g('OPSI', b, 'kode_soal "' + (o.kode_soal || '') + '" tidak ada di sheet SOAL');
    const label = String(o.label || '').trim().toUpperCase();
    if (!/^[A-Z]$/.test(label)) return g('OPSI', b, 'label harus satu huruf (A, B, C, ...)');
    if (t.opsi.some(function (x) { return x.label === label; })) return g('OPSI', b, 'label ' + label + ' dobel pada soal ' + t.kode);
    const teks = String(o.teks || '').trim(), gbr = cekGbr(o.gambar_url, 'OPSI', b);
    if (!teks && !gbr) return g('OPSI', b, 'teks atau gambar opsi wajib diisi');
    t.opsi.push({ label: label, teks: teks, gambar: gbr });
  });

  prn.forEach(function (r) {
    const b = r._baris, t = peta[String(r.kode_soal || '').trim()];
    if (!t) return g('PERNYATAAN', b, 'kode_soal "' + (r.kode_soal || '') + '" tidak ada di sheet SOAL');
    if (!String(r.teks || '').trim()) return g('PERNYATAAN', b, 'teks pernyataan wajib diisi');
    if (t.tipe !== 'KATEGORI') return g('PERNYATAAN', b, 'sheet PERNYATAAN hanya untuk soal bertipe KATEGORI (soal ' + t.kode + ' bertipe ' + t.tipe + ')');
    const hk = kunciPernyataan_(t, r.kunci);
    if (hk.err) return g('PERNYATAAN', b, hk.err);
    t.pernyataan.push({ urutan: Number(r.urutan) || t.pernyataan.length + 1, teks: String(r.teks).trim(), kunci: hk.kunci });
  });

  Object.keys(peta).forEach(function (k) {
    const t = peta[k];
    if (t.tipe === 'PG' || t.tipe === 'MCMA') {
      if (t.opsi.length < 2) g('OPSI', '-', 'soal ' + k + ' perlu minimal 2 opsi');
      const labels = t.opsi.map(function (x) { return x.label; });
      t.kunci.forEach(function (x) { if (labels.indexOf(x) < 0) g('SOAL', t.baris, 'kunci ' + x + ' tidak ada di opsi soal ' + k); });
      if (t.tipe === 'PG' && t.kunci.length !== 1) g('SOAL', t.baris, 'soal PG harus punya tepat 1 kunci');
      if (t.tipe === 'MCMA' && t.kunci.length < 2) g('SOAL', t.baris, 'soal MCMA harus punya minimal 2 kunci');
    } else if (t.tipe === 'KATEGORI') {
      if (t.opsi.length === 1) g('OPSI', '-', 'soal KATEGORI ' + k + ' perlu minimal 2 kategori di sheet OPSI (atau kosongkan untuk Benar/Salah)');
      if (t.pernyataan.length < 1) g('PERNYATAAN', '-', 'soal ' + k + ' perlu minimal 1 pernyataan');
    }
  });
  return { galat: galat, peta: peta };
}

function apiValidasiImpor(token, p) {
  wajibPeran_(token, 'admin');
  const v = validasiImpor_(p || {});
  const jumlah = { PG: 0, MCMA: 0, KATEGORI: 0 };
  const daftar = Object.keys(v.peta).map(function (k) { return v.peta[k]; });
  daftar.forEach(function (t) { if (jumlah[t.tipe] !== undefined) jumlah[t.tipe]++; });
  const pratinjau = daftar.slice(0, 3).map(function (t) {
    return { kode: t.kode, tipe: t.tipe, pertanyaan: t.pertanyaan,
      opsi: t.opsi.map(function (o) { return { label: o.label, teks: o.teks, benar: t.kunci.indexOf(o.label) >= 0 }; }),
      pernyataan: t.pernyataan };
  });
  return { ok: true, valid: v.galat.length === 0, galat: v.galat, jumlah: jumlah, pratinjau: pratinjau };
}

function apiImporSoal(token, p, metaPaket) {
  wajibPeran_(token, 'admin');
  {
    const v = validasiImpor_(p || {});
    if (v.galat.length) throw new Error('Masih ada kesalahan data. Periksa ulang file Excel.');
    const daftarT = Object.keys(v.peta).map(function (k) { return v.peta[k]; });
    const paket = metaPaket ? siapkanPaketImpor_(metaPaket, daftarT.map(function (t) { return t.idm; }), daftarT.length) : null;
    const rs = [], ro = [], rp = [];
    Object.keys(v.peta).forEach(function (k) {
      const t = v.peta[k], id = idBaru_('SOL');
      rs.push({ id_soal: id, id_mapel: t.idm, materi: t.materi, tipe: t.tipe, pertanyaan: t.pertanyaan, gambar_url: t.gambar,
        kunci: t.tipe === 'KATEGORI' ? '' : t.kunci.join(','), skor_parsial: '', pembahasan: t.pembahasan, status: 'aktif' });
      t.opsi.forEach(function (o) {
        ro.push({ id_opsi: idBaru_('OPS'), id_soal: id, label: o.label, teks: o.teks, gambar_url: o.gambar,
          benar: t.kunci.indexOf(o.label) >= 0 ? 'TRUE' : 'FALSE' });
      });
      t.pernyataan.sort(function (a, b) { return a.urutan - b.urutan; }).forEach(function (r, i) {
        rp.push({ id_pernyataan: idBaru_('PRN'), id_soal: id, urutan: i + 1, teks: r.teks, kunci: r.kunci });
      });
    });
    tambahBanyak_('SOAL', rs); tambahBanyak_('OPSI', ro); tambahBanyak_('PERNYATAAN', rp);
    const idPaket = paket ? buatPaketDraf_(paket, rs.map(function (x) { return x.id_soal; })) : '';
    return { ok: true, jumlah: rs.length, idPaket: idPaket, namaPaket: paket ? paket.nama : '' };
  }
}

/* ---------- Daftar, detail, edit, hapus ---------- */
function apiDaftarSoal(token) {
  wajibPeran_(token, 'admin');
  const nm = {};
  const mapel = bacaSemua_('MAPEL');
  mapel.forEach(function (m) { nm[m.id_mapel] = m.nama_mapel; });
  const soal = bacaSemua_('SOAL').map(function (s) {
    const t = String(s.pertanyaan);
    return { id: s.id_soal, mapel: nm[s.id_mapel] || '', materi: s.materi, tipe: s.tipe, status: s.status,
      pertanyaan: t.length > 140 ? t.slice(0, 140) + '…' : t };
  });
  return { ok: true, mapel: mapel.map(function (m) { return m.nama_mapel; }), soal: soal };
}
function apiDetailSoal(token, id) {
  wajibPeran_(token, 'admin');
  const s = cari_('SOAL', 'id_soal', id);
  if (!s) throw new Error('Soal tidak ditemukan.');
  const m = cari_('MAPEL', 'id_mapel', s.id_mapel);
  const sama = function (x) { return String(x.id_soal) === String(id); };
  return {
    ok: true,
    soal: { id: s.id_soal, mapel: m ? m.nama_mapel : '', materi: s.materi, tipe: s.tipe, pertanyaan: s.pertanyaan,
      gambar_url: s.gambar_url, kunci: s.kunci, pembahasan: s.pembahasan, status: s.status },
    opsi: bacaSemua_('OPSI').filter(sama).map(function (o) { return { label: o.label, teks: o.teks, gambar_url: o.gambar_url, benar: String(o.benar) === 'TRUE' }; }),
    pernyataan: bacaSemua_('PERNYATAAN').filter(sama).sort(function (a, b) { return Number(a.urutan) - Number(b.urutan); })
      .map(function (r) { return { urutan: r.urutan, teks: r.teks, kunci: r.kunci }; })
  };
}
function apiSimpanSoal(token, d) {
  wajibPeran_(token, 'admin');
  const s = cari_('SOAL', 'id_soal', d.id);
  if (!s) throw new Error('Soal tidak ditemukan.');
  const pertanyaan = String(d.pertanyaan || '').trim();
  if (!pertanyaan) throw new Error('Pertanyaan tidak boleh kosong.');
  if (d.status !== 'aktif' && d.status !== 'nonaktif') throw new Error('Status tidak valid.');
  const gambar = gambarAman_(d.gambar_url);
  if (gambar && !/^https?:\/\//i.test(gambar)) throw new Error('Link gambar harus diawali http atau https.');

  const opsiLama = bacaSemua_('OPSI').filter(function (o) { return String(o.id_soal) === String(s.id_soal); });
  const prnLama = bacaSemua_('PERNYATAAN').filter(function (o) { return String(o.id_soal) === String(s.id_soal); });
  const opsiMasuk = Array.isArray(d.opsi) ? d.opsi : opsiLama.map(function(o){ return { label:o.label, teks:o.teks, gambar_url:o.gambar_url, benar:String(o.benar)==='TRUE' }; });
  const prnMasuk = Array.isArray(d.pernyataan) ? d.pernyataan : prnLama.map(function(p){ return { urutan:p.urutan, teks:p.teks, kunci:p.kunci }; });
  const labelTerpakai = {};
  const opsiBaru = opsiMasuk.map(function(o, i) {
    const label = String(o.label || String.fromCharCode(65+i)).trim().toUpperCase();
    const teks = String(o.teks || '').trim();
    const gbr = gambarAman_(o.gambar_url);
    if (!/^[A-Z]$/.test(label)) throw new Error('Label opsi harus satu huruf A-Z.');
    if (labelTerpakai[label]) throw new Error('Label opsi ' + label + ' digunakan lebih dari sekali.');
    labelTerpakai[label] = true;
    if (!teks && !gbr) throw new Error('Opsi ' + label + ' harus memiliki teks atau gambar.');
    if (gbr && !/^https?:\/\//i.test(gbr)) throw new Error('Link gambar opsi ' + label + ' harus diawali http atau https.');
    return { label:label, teks:teks, gambar_url:gbr, benar:o.benar === true || String(o.benar).toUpperCase() === 'TRUE' };
  });
  if (s.tipe !== 'KATEGORI' && opsiBaru.length < 2) throw new Error('Soal harus memiliki minimal 2 opsi.');
  if (s.tipe === 'KATEGORI' && opsiBaru.length === 1) throw new Error('Kategori bebas harus memiliki minimal 2 kategori.');

  let kunci = [];
  if (s.tipe === 'PG' || s.tipe === 'MCMA') {
    kunci = kunciKeDaftar_(d.kunci);
    if (kunci.some(function(k){ return !labelTerpakai[k]; })) throw new Error('Kunci harus sesuai label opsi yang tersedia: ' + Object.keys(labelTerpakai).join(', '));
    if (s.tipe === 'PG' && kunci.length !== 1) throw new Error('Soal PG harus punya tepat 1 kunci.');
    if (s.tipe === 'MCMA' && kunci.length < 2) throw new Error('Soal MCMA harus punya minimal 2 kunci.');
    opsiBaru.forEach(function(o){ o.benar = kunci.indexOf(o.label) >= 0; });
  } else {
    if (prnMasuk.length < 1) throw new Error('Soal kategori harus memiliki minimal 1 pernyataan.');
    const kategori = opsiBaru.length ? opsiBaru : [{label:'B',teks:'Benar'},{label:'S',teks:'Salah'}];
    prnMasuk.forEach(function(p){
      const v = String(p.kunci || '').trim();
      const cocok = kategori.filter(function(o){ return o.label.toLowerCase() === v.toLowerCase() || o.teks.toLowerCase() === v.toLowerCase(); })[0];
      if (!cocok) throw new Error('Kunci pernyataan nomor ' + p.urutan + ' harus salah satu kategori: ' + kategori.map(function(o){return o.teks;}).join(', '));
      p.kunci = cocok.label;
      p.teks = String(p.teks || '').trim();
      if (!p.teks) throw new Error('Teks pernyataan nomor ' + p.urutan + ' tidak boleh kosong.');
    });
  }

  const ubahan = { pertanyaan: pertanyaan, materi: String(d.materi || '').trim(), gambar_url: gambar,
    pembahasan: String(d.pembahasan || '').trim(), status: d.status };
  if (s.tipe !== 'KATEGORI') ubahan.kunci = kunci.join(',');
  ubah_('SOAL', s._baris, ubahan);

  // Opsi dan pernyataan disimpan pada record global soal yang sama; semua paket pemakai ikut diperbarui.
  const idsOpsiLama = {};
  opsiLama.forEach(function(o){ idsOpsiLama[String(o.label)] = o; });
  const barisOpsiHapus = opsiLama.map(function(o){return o._baris;});
  hapusBaris_('OPSI', barisOpsiHapus);
  tambahBanyak_('OPSI', opsiBaru.map(function(o){ return { id_opsi:idBaru_('OPS'), id_soal:s.id_soal, label:o.label, teks:o.teks, gambar_url:o.gambar_url, benar:o.benar?'TRUE':'FALSE' }; }));

  hapusBaris_('PERNYATAAN', prnLama.map(function(p){return p._baris;}));
  if (s.tipe === 'KATEGORI') {
    tambahBanyak_('PERNYATAAN', prnMasuk.map(function(p,i){ return { id_pernyataan:idBaru_('PRN'), id_soal:s.id_soal, urutan:i+1, teks:String(p.teks).trim(), kunci:String(p.kunci) }; }));
  }
  return { ok: true };
}
function apiHapusSoal(token, id) {
  wajibPeran_(token, 'admin');
  const s = cari_('SOAL', 'id_soal', id);
  if (!s) throw new Error('Soal tidak ditemukan.');
  const dipakai = bacaSemua_('PAKET_SOAL').some(function (r) { return String(r.id_soal) === String(id); });
  if (dipakai) throw new Error('Soal ini dipakai di paket. Nonaktifkan saja, jangan dihapus.');
  const baris = function (nama) {
    return bacaSemua_(nama).filter(function (x) { return String(x.id_soal) === String(id); }).map(function (x) { return x._baris; });
  };
  hapusBaris_('OPSI', baris('OPSI'));
  hapusBaris_('PERNYATAAN', baris('PERNYATAAN'));
  hapusBaris_('SOAL', [s._baris]);
  return { ok: true };
}
