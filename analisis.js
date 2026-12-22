/* Analisis butir soal untuk intervensi pembelajaran (admin) — memakai api(), esc(), gbr(), $() */
var AN = { siap: false };

function muatAnalisis(){
  if (!AN.siap) {
    $('gAnalisis').innerHTML = '<div style="margin-top:12px"><select id="aPaket" onchange="tarikAnalisis()"><option value="">Semua paket</option></select>'
      + '<select id="aKelas" onchange="tarikAnalisis()"><option value="">Semua kelas</option></select>'
      + '<select id="aCoba" onchange="tarikAnalisis()"><option value="">Percobaan pertama (disarankan)</option><option value="1">Semua percobaan</option></select>'
      + '<div id="aIsi" style="margin-top:12px"></div></div>';
    AN.siap = true;
  }
  tarikAnalisis();
}
async function tarikAnalisis(){
  var vp = $('aPaket').value, vk = $('aKelas').value, r;
  $('aIsi').innerHTML = '<p class="sub">Menghitung...</p>';
  try { r = await api('analisisSoal', { idPaket: vp, kelas: vk, semua: !!$('aCoba').value }); }
  catch (e) { r = { ok: false, pesan: 'Gagal terhubung ke server.' }; }
  if (!r.ok) { $('aIsi').innerHTML = '<p class="sub">' + esc(r.pesan) + '</p>'; return; }
  $('aPaket').innerHTML = '<option value="">Semua paket</option>' + r.opsi.paket.map(function(p){ return '<option value="' + esc(p.id) + '">' + esc(p.nama) + '</option>'; }).join('');
  $('aPaket').value = vp;
  $('aKelas').innerHTML = '<option value="">Semua kelas</option>' + r.opsi.kelas.map(function(k){ return '<option value="' + esc(k) + '">Kelas ' + esc(k) + '</option>'; }).join('');
  $('aKelas').value = vk;
  if (!r.soal.length) { $('aIsi').innerHTML = '<p class="sub">Belum ada pengerjaan yang selesai.</p>'; return; }
  var perlu = r.soal.filter(function(s){ return s.persen >= 60; }).length, bahas = r.soal.filter(function(s){ return s.persen >= 40 && s.persen < 60; }).length;
  $('aIsi').innerHTML = '<p class="sub">' + r.pengerjaan + ' pengerjaan · <b>' + perlu + '</b> soal perlu intervensi · <b>' + bahas + '</b> soal perlu dibahas</p>'
    + r.soal.map(kartuAnalisis).join('');
}
function kartuAnalisis(s, i){
  var st = s.persen >= 60 ? ['#b91c1c', 'Perlu intervensi'] : s.persen >= 40 ? ['#b45309', 'Perlu dibahas'] : ['#15803d', 'Cukup dikuasai'];
  var rinci = s.tipe === 'KATEGORI'
    ? s.pernyataan.map(function(p){ return '<li>' + esc(p.teks) + ' <small>(kunci ' + esc(p.kunci) + ') — keliru ' + p.keliru + ' dari ' + p.menjawab + '</small></li>'; }).join('')
    : s.opsi.map(function(o){ return '<li' + (o.benar ? ' style="color:#15803d;font-weight:700"' : '') + '>' + esc(o.label) + '. ' + esc(o.teks) + ' <small>— dipilih ' + o.dipilih + (o.benar ? ' ✓ kunci' : '') + '</small></li>'; }).join('');
  return '<div class="row" style="display:block;border-left:5px solid ' + st[0] + '">'
    + '<div class="n">' + (i + 1) + '. <span style="color:' + st[0] + '">' + s.persen + '% belum benar · ' + st[1] + '</span></div>'
    + '<div class="m">' + esc([s.mapel, s.materi].filter(Boolean).join(' · ')) + '<br>Salah ' + s.salah + ' · Kosong ' + s.kosong + ' · dari ' + s.n + ' jawaban</div>'
    + '<div style="margin-top:6px;white-space:pre-line">' + esc(s.pertanyaan) + '</div>' + gbr(s.gambar)
    + '<details style="margin-top:6px"><summary>Lihat pilihan jawaban dan pembahasan</summary><ul style="list-style:none;padding-left:0">' + rinci + '</ul>'
    + (s.pembahasan ? '<p style="white-space:pre-line"><b>Pembahasan:</b> ' + esc(s.pembahasan) + '</p>' : '') + '</details></div>';
}
