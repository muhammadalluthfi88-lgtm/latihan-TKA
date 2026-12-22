/* Analisis butir soal untuk intervensi pembelajaran (admin) — memakai api(), esc(), gbr(), $() */
var AN = { siap: false };

function muatAnalisis(){
  if (!AN.siap) {
    $('gAnalisis').innerHTML = '<div style="margin-top:12px"><select id="aPaket" onchange="tarikAnalisis()"><option value="">Semua paket</option></select>'
      + '<select id="aKelas" onchange="tarikAnalisis()"><option value="">Semua kelas</option></select>'
      + '<select id="aCoba" onchange="tarikAnalisis()"><option value="">Percobaan pertama (disarankan)</option><option value="1">Semua percobaan</option></select>'
      + '<button class="go" id="aPdf" onclick="unduhAnalisisPdf()" disabled>Unduh PDF</button>'
      + '<div id="aIsi" style="margin-top:12px"></div></div>';
    AN.siap = true;
  }
  tarikAnalisis();
}
async function tarikAnalisis(){
  var vp = $('aPaket').value, vk = $('aKelas').value, r;
  $('aIsi').innerHTML = '<p class="sub">Menghitung...</p>';
  $('aPdf').disabled = true; AN.data = null;
  var urut = AN.urut = (AN.urut || 0) + 1;
  try { r = await api('analisisSoal', { idPaket: vp, kelas: vk, semua: !!$('aCoba').value }); }
  catch (e) { r = { ok: false, pesan: 'Gagal terhubung ke server.' }; }
  if (urut !== AN.urut) return;   // filter sudah diganti
  if (!r.ok) { $('aIsi').innerHTML = '<p class="sub">' + esc(r.pesan) + '</p>'; return; }
  $('aPaket').innerHTML = '<option value="">Semua paket</option>' + r.opsi.paket.map(function(p){ return '<option value="' + esc(p.id) + '">' + esc(p.nama) + '</option>'; }).join('');
  $('aPaket').value = vp;
  $('aKelas').innerHTML = '<option value="">Semua kelas</option>' + r.opsi.kelas.map(function(k){ return '<option value="' + esc(k) + '">Kelas ' + esc(k) + '</option>'; }).join('');
  $('aKelas').value = vk;
  if (!r.soal.length) { $('aIsi').innerHTML = '<p class="sub">Belum ada pengerjaan yang selesai.</p>'; return; }
  AN.data = r; $('aPdf').disabled = false;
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

/* ---------- PDF (memakai siapkanPdf() dari laporan.js) ---------- */
function teksPdf(s){   // huruf bawaan PDF tidak mengenal sebagian simbol matematika
  var ganti = { '\u2212': '-', '\u2013': '-', '\u2014': '-', '\u2018': "'", '\u2019': "'", '\u201C': '"', '\u201D': '"', '\u2026': '...',
    '\u2264': '<=', '\u2265': '>=', '\u2260': 'tidak sama dengan', '\u2248': '~', '\u221A': 'akar ', '\u03C0': 'pi', '\u2044': '/' };
  return String(s == null ? '' : s).replace(/[^\x00-\xFF]/g, function(c){ return ganti[c] !== undefined ? ganti[c] : '?'; });
}
function jawabanPdf(s){
  if (s.tipe === 'KATEGORI') return s.pernyataan.map(function(p, i){ return (i + 1) + '. ' + p.teks + ' (kunci ' + p.kunci + '): keliru ' + p.keliru + '/' + p.menjawab; }).join('\n');
  return s.opsi.map(function(o){ return o.label + '. ' + o.teks + ': ' + o.dipilih + (o.benar ? ' (kunci)' : ''); }).join('\n');
}
async function unduhAnalisisPdf(){
  var r = AN.data; if (!r) return;
  var tombol = $('aPdf'); tombol.disabled = true; tombol.textContent = 'Menyiapkan PDF...';
  var saring = [ 'aPaket', 'aKelas', 'aCoba' ].map(function(id){ var e = $(id); return e.options[e.selectedIndex].text; }).join('  |  ');
  try {
    await siapkanPdf();
    var doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' }), L = 32;
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text('Analisis Soal - Latihan TKA', L, 40);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.text('UPT SD Negeri 164 Gresik - SD Kelas 6', L, 56);
    doc.text(teksPdf('Dicetak: ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) + '  |  ' + saring), L, 70);
    doc.autoTable({ startY: 82, margin: { left: L, right: L, bottom: 34 }, theme: 'grid',
      head: [['No', 'Soal', 'Pilihan jawaban / pernyataan', 'Salah', 'Kosong', 'Belum benar', 'Tindak lanjut']],
      body: r.soal.map(function(s, i){
        var info = [s.mapel, s.materi].filter(Boolean).join(' - ');
        return [i + 1, teksPdf((info ? info + '\n' : '') + s.pertanyaan + (s.gambar ? '\n(soal bergambar, lihat di aplikasi)' : '')), teksPdf(jawabanPdf(s)),
          s.salah + '/' + s.n, s.kosong + '/' + s.n, s.persen + '%', s.persen >= 60 ? 'Perlu intervensi' : s.persen >= 40 ? 'Perlu dibahas' : 'Cukup dikuasai'];
      }),
      styles: { fontSize: 8.5, cellPadding: 4, valign: 'top', overflow: 'linebreak' }, headStyles: { fillColor: [30, 64, 175] },
      columnStyles: { 0: { cellWidth: 26 }, 1: { cellWidth: 270 }, 2: { cellWidth: 232 }, 3: { cellWidth: 44 }, 4: { cellWidth: 46 }, 5: { cellWidth: 48 }, 6: { cellWidth: 'auto' } } });
    var n = doc.getNumberOfPages();
    for (var i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120); doc.text('Halaman ' + i + ' dari ' + n, W - L, H - 16, { align: 'right' }); }
    doc.save('Analisis-Soal-' + new Date().toISOString().slice(0, 10) + '.pdf');
  } catch (e) { alert('Gagal membuat PDF. Pastikan internet aktif lalu coba lagi. ' + e.message); }
  tombol.disabled = !AN.data; tombol.textContent = 'Unduh PDF';
}
