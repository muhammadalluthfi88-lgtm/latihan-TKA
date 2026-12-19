/* Laporan hasil pengerjaan per paket (admin).
   - Latihan  : per peserta nilai tertinggi, terendah, rata-rata (dari semua percobaan); ringkasan keseluruhan dari semua pengerjaan.
   - Simulasi : per peserta hasil (nilai terbaik) + peringkat; ringkasan keseluruhan dari hasil tiap peserta. */
function bulat1_(x) { return Math.round(x * 10) / 10; }
function statNilai_(v) {
  if (!v.length) return { tertinggi: 0, terendah: 0, rata: 0 };
  const jml = v.reduce(function (a, b) { return a + b; }, 0);
  return { tertinggi: Math.max.apply(null, v), terendah: Math.min.apply(null, v), rata: bulat1_(jml / v.length) };
}

function apiLaporan(token, d) {
  wajibPeran_(token, 'admin');
  d = d || {};
  dalamLock_(function () { selesaikanKadaluarsa_(null, 30); });
  const murid = {}, paket = {}, nilai = {}, mapel = {};
  bacaSemua_('MURID').forEach(function (m) { murid[m.id_murid] = m; });
  bacaSemua_('PAKET').forEach(function (p) { paket[p.id_paket] = p; });
  bacaSemua_('MAPEL').forEach(function (m) { mapel[m.id_mapel] = m.nama_mapel; });
  bacaSemua_('NILAI').forEach(function (n) { nilai[n.id_sesi] = n; });

  const selesai = bacaSemua_('SESI').filter(function (x) { return String(x.status) === 'selesai' && nilai[x.id_sesi] && paket[x.id_paket] && murid[x.id_murid]; });

  // Pilihan filter diambil dari semua data selesai (tanpa filter)
  const opsiPaket = {}, opsiKelas = {};
  selesai.forEach(function (x) {
    const p = paket[x.id_paket];
    opsiPaket[x.id_paket] = { id: x.id_paket, nama: p.nama_paket, jenis: String(p.jenis) === 'simulasi' ? 'simulasi' : 'latihan' };
    const k = String(murid[x.id_murid].kelas || ''); if (k) opsiKelas[k] = true;
  });

  // Kelompokkan: paket -> murid -> daftar nilai
  const grup = {};
  selesai.forEach(function (x) {
    if (d.idPaket && String(x.id_paket) !== String(d.idPaket)) return;
    const m = murid[x.id_murid];
    if (d.kelas && String(m.kelas) !== String(d.kelas)) return;
    const g = grup[x.id_paket] = grup[x.id_paket] || {};
    (g[x.id_murid] = g[x.id_murid] || []).push({ ke: Number(x.percobaan_ke), nilai: Number(nilai[x.id_sesi].nilai) });
  });

  const latihan = [], simulasi = [];
  Object.keys(grup).forEach(function (idPaket) {
    const p = paket[idPaket], sim = String(p.jenis) === 'simulasi';
    const semua = [], peserta = [];
    Object.keys(grup[idPaket]).forEach(function (idMurid) {
      const arr = grup[idPaket][idMurid].sort(function (a, b) { return a.ke - b.ke; });
      const v = arr.map(function (a) { return a.nilai; }), s = statNilai_(v);
      v.forEach(function (n) { semua.push(n); });
      peserta.push({ nama: murid[idMurid].nama, kelas: murid[idMurid].kelas, percobaan: v.length,
        tertinggi: s.tertinggi, terendah: s.terendah, rata: s.rata, hasil: s.tertinggi });
    });
    const item = { id: idPaket, nama: p.nama_paket, mapel: mapel[p.id_mapel] || 'Campuran', jumlahPeserta: peserta.length, peserta: peserta };
    if (sim) {
      peserta.sort(function (a, b) { return b.hasil - a.hasil || String(a.nama).localeCompare(String(b.nama)); });
      peserta.forEach(function (x, i) { x.peringkat = (i > 0 && x.hasil === peserta[i - 1].hasil) ? peserta[i - 1].peringkat : i + 1; });
      item.ringkas = statNilai_(peserta.map(function (x) { return x.hasil; }));
      simulasi.push(item);
    } else {
      peserta.sort(function (a, b) { return String(a.nama).localeCompare(String(b.nama)); });
      item.ringkas = statNilai_(semua);
      item.jumlahPengerjaan = semua.length;
      latihan.push(item);
    }
  });
  const urut = function (a, b) { return String(a.nama).localeCompare(String(b.nama)); };
  latihan.sort(urut); simulasi.sort(urut);
  return { ok: true, latihan: latihan, simulasi: simulasi,
    opsi: { paket: Object.keys(opsiPaket).map(function (k) { return opsiPaket[k]; }).sort(urut), kelas: Object.keys(opsiKelas).sort() } };
}
