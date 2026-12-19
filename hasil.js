/* Hasil pekerjaan murid + tombol reset oleh admin (Tahap 5) — memakai api(), esc(), $(), semuaMurid, PK */
var HS = { siap: false };

function muatHasil(){
  if (!HS.siap) {
    $('gHasil').innerHTML = '<div style="margin-top:12px"><select id="hPaket" onchange="tarikHasil()"><option value="">Semua paket</option></select>'
      + '<select id="hKelas" onchange="tarikHasil()"></select><p class="sub" id="jmlHasil"></p><div id="daftarHasil"></div></div>';
    var kelas = []; semuaMurid.forEach(function(m){ if (kelas.indexOf(m.kelas) < 0) kelas.push(m.kelas); });
    $('hKelas').innerHTML = '<option value="">Semua kelas</option>' + kelas.sort().map(function(k){ return '<option value="' + esc(k) + '">Kelas ' + esc(k) + '</option>'; }).join('');
    HS.siap = true;
  }
  tarikHasil();
}
async function tarikHasil(){
  var v = $('hPaket').value;
  var r = await api('daftarHasil', { idPaket: v, kelas: $('hKelas').value }); if (!r.ok) return;
  $('hPaket').innerHTML = '<option value="">Semua paket</option>' + r.paket.map(function(p){ return '<option value="' + esc(p.id) + '">' + esc(p.nama) + '</option>'; }).join('');
  $('hPaket').value = v;
  $('jmlHasil').textContent = r.total + ' pengerjaan' + (r.terpotong ? ' (menampilkan 500 terbaru, gunakan filter)' : '');
  $('daftarHasil').innerHTML = r.hasil.map(function(x){
    var selesai = x.status === 'selesai';
    return '<div class="row"><div class="n">' + esc(x.murid) + '<span class="badge b-arsip">' + esc(x.kelas) + '</span>'
      + '<span class="badge b-' + (selesai ? 'aktif' : 'draf') + '">' + (selesai ? 'Selesai' : 'Berjalan') + '</span></div>'
      + '<div class="m">' + esc(x.paket) + ' · percobaan ke-' + x.percobaanKe + ' · ' + esc(x.mulai.slice(0, 16))
      + (selesai ? '<br><b style="color:#1e3a8a;font-size:15px">Nilai ' + esc(x.nilai) + '</b> · Benar ' + x.benar + ' · Salah ' + x.salah + ' · Kosong ' + x.kosong + ' · ' + mmss(x.durasi) : '<br>Belum dikumpulkan') + '</div>'
      + '<button style="color:#b91c1c;border-color:#fecaca" onclick="resetSesi(\'' + esc(x.idSesi) + '\',\'' + esc(x.murid).replace(/'/g, '') + '\',\'' + esc(x.paket).replace(/'/g, '') + '\')">Reset</button></div>';
  }).join('') || '<p class="sub">Belum ada pengerjaan.</p>';
}
async function resetSesi(id, murid, paket){
  if (!confirm('Reset pengerjaan ' + murid + ' pada "' + paket + '"?\n\nJawaban dan nilainya dihapus, percobaan tidak dihitung, dan murid bisa mengerjakan ulang. Tidak bisa dibatalkan.')) return;
  var r = await api('resetSesi', { idSesi: id }); if (!r.ok) return alert(r.pesan);
  tarikHasil(); if (PK.siap) tarikPaket();
}
