/* Laporan hasil per paket (admin) + unduh PDF — memakai api(), esc(), $() */
var LP = { siap: false, data: null };

function muatLaporan(){
  if (!LP.siap) {
    $('gLaporan').innerHTML = '<div style="margin-top:12px"><select id="lPaket" onchange="tarikLaporan()"><option value="">Semua paket</option></select>'
      + '<select id="lKelas" onchange="tarikLaporan()"><option value="">Semua kelas</option></select>'
      + '<button class="go" id="lPdf" onclick="unduhLaporanPdf()" disabled>Unduh PDF</button>'
      + '<div id="lIsi" style="margin-top:12px"></div></div>';
    LP.siap = true;
  }
  tarikLaporan();
}
async function tarikLaporan(){
  var vp = $('lPaket').value, vk = $('lKelas').value;
  $('lIsi').innerHTML = '<p class="sub">Memuat laporan...</p>';
  var r = await api('laporan', { idPaket: vp, kelas: vk }); if (!r.ok) { $('lIsi').innerHTML = '<p class="sub">' + esc(r.pesan) + '</p>'; return; }
  LP.data = r; LP.filter = { paket: vp, kelas: vk };
  $('lPaket').innerHTML = '<option value="">Semua paket</option>' + r.opsi.paket.map(function(p){
    return '<option value="' + esc(p.id) + '">' + esc(p.nama) + ' (' + (p.jenis === 'simulasi' ? 'Simulasi' : 'Latihan') + ')</option>'; }).join('');
  $('lPaket').value = vp;
  $('lKelas').innerHTML = '<option value="">Semua kelas</option>' + r.opsi.kelas.map(function(k){ return '<option value="' + esc(k) + '">Kelas ' + esc(k) + '</option>'; }).join('');
  $('lKelas').value = vk;
  var ada = r.latihan.length + r.simulasi.length > 0;
  $('lPdf').disabled = !ada;
  $('lIsi').innerHTML = ada ? htmlLaporan(r) : '<p class="sub">Belum ada pengerjaan yang selesai.</p>';
}
function ringkasBaris(s){ return 'Tertinggi keseluruhan <b>' + s.tertinggi + '</b> · Terendah <b>' + s.terendah + '</b> · Rata-rata <b>' + s.rata + '</b>'; }
function htmlLaporan(r){
  var h = '';
  if (r.latihan.length) {
    h += '<h2 style="margin:16px 0 6px">Latihan (belajar mandiri)</h2>';
    r.latihan.forEach(function(p){
      h += '<div class="row" style="display:block"><div class="n" style="margin-bottom:6px">' + esc(p.nama) + '</div><table class="lpTab"><tr><th>Nama peserta</th><th>Tertinggi</th><th>Terendah</th><th>Rata-rata</th></tr>'
        + p.peserta.map(function(x){ return '<tr><td>' + esc(x.nama) + '<small>' + esc(x.kelas) + ' · ' + x.percobaan + 'x</small></td><td>' + x.tertinggi + '</td><td>' + x.terendah + '</td><td>' + x.rata + '</td></tr>'; }).join('')
        + '</table><div class="lpTotal">' + ringkasBaris(p.ringkas) + '</div></div>';
    });
  }
  if (r.simulasi.length) {
    h += '<h2 style="margin:16px 0 6px">Simulasi</h2>';
    r.simulasi.forEach(function(p){
      h += '<div class="row" style="display:block"><div class="n" style="margin-bottom:6px">' + esc(p.nama) + '</div><table class="lpTab"><tr><th>Peringkat</th><th>Nama peserta</th><th>Hasil</th></tr>'
        + p.peserta.map(function(x){ return '<tr><td>' + x.peringkat + '</td><td>' + esc(x.nama) + '<small>' + esc(x.kelas) + '</small></td><td>' + x.hasil + '</td></tr>'; }).join('')
        + '</table><div class="lpTotal">' + ringkasBaris(p.ringkas) + '</div></div>';
    });
  }
  return h;
}

/* ---------- PDF (jsPDF + AutoTable dimuat saat dibutuhkan) ---------- */
function muatSkrip(src){
  return new Promise(function(ok, gagal){
    var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function(){ gagal(new Error('gagal ' + src)); };
    document.head.appendChild(s);
  });
}
async function siapkanPdf(){
  if (!(window.jspdf && window.jspdf.jsPDF)) await muatSkrip('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  if (!(window.jspdf && window.jspdf.jsPDF.API.autoTable)) await muatSkrip('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
}
async function unduhLaporanPdf(){
  var r = LP.data; if (!r) return;
  var tombol = $('lPdf'); tombol.disabled = true; tombol.textContent = 'Menyiapkan PDF...';
  try { await siapkanPdf(); }
  catch (e) { tombol.disabled = false; tombol.textContent = 'Unduh PDF'; return alert('Pustaka PDF gagal dimuat. Pastikan internet aktif lalu coba lagi.'); }
  try {
    var doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' }), L = 40, y = 44, W = doc.internal.pageSize.getWidth(), Hh = doc.internal.pageSize.getHeight();
    var tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text('Laporan Hasil Pengerjaan Latihan TKA', L, y); y += 18;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.text('UPT SD Negeri 164 Gresik - SD Kelas 6', L, y); y += 13;
    var f = [];
    if (LP.filter.paket) { var op = r.opsi.paket.filter(function(p){ return String(p.id) === String(LP.filter.paket); })[0]; if (op) f.push('Paket: ' + op.nama); }
    if (LP.filter.kelas) f.push('Kelas: ' + LP.filter.kelas);
    doc.text('Dicetak: ' + tgl + (f.length ? '  |  ' + f.join('  |  ') : ''), L, y); y += 22;

    var ringkasTeks = function(s){ return 'Tertinggi keseluruhan: ' + s.tertinggi + '    Terendah: ' + s.terendah + '    Rata-rata: ' + s.rata; };
    var bagian = function(judul){
      if (y > Hh - 120) { doc.addPage(); y = 44; }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(11, 42, 91); doc.text(judul, L, y); y += 8;
      doc.setDrawColor(11, 42, 91); doc.setLineWidth(1); doc.line(L, y, W - L, y); y += 16; doc.setTextColor(0);
    };
    var paketBlok = function(p, head, baris, lebarKol){
      if (y > Hh - 130) { doc.addPage(); y = 44; }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.text(p.nama, L, y); y += 6;
      doc.autoTable({ startY: y, head: [head], body: baris, margin: { left: L, right: L }, theme: 'grid',
        styles: { fontSize: 9.5, cellPadding: 4 }, headStyles: { fillColor: [30, 64, 175] }, columnStyles: lebarKol });
      y = doc.lastAutoTable.finalY + 14;
      if (y > Hh - 50) { doc.addPage(); y = 44; }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text(ringkasTeks(p.ringkas), L, y); y += 26;
    };
    if (r.latihan.length) {
      bagian('Latihan (belajar mandiri)');
      r.latihan.forEach(function(p){
        paketBlok(p, ['No', 'Nama Peserta', 'Kelas', 'Mengerjakan', 'Tertinggi', 'Terendah', 'Rata-rata'],
          p.peserta.map(function(x, i){ return [i + 1, x.nama, x.kelas, x.percobaan + 'x', x.tertinggi, x.terendah, x.rata]; }),
          { 0: { cellWidth: 28, halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' }, 4: { halign: 'center' }, 5: { halign: 'center' }, 6: { halign: 'center' } });
      });
    }
    if (r.simulasi.length) {
      bagian('Simulasi');
      r.simulasi.forEach(function(p){
        paketBlok(p, ['Peringkat', 'Nama Peserta', 'Kelas', 'Hasil'],
          p.peserta.map(function(x){ return [x.peringkat, x.nama, x.kelas, x.hasil]; }),
          { 0: { cellWidth: 60, halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' } });
      });
    }
    var n = doc.getNumberOfPages();
    for (var i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120); doc.text('Halaman ' + i + ' dari ' + n, W - L, Hh - 20, { align: 'right' }); }
    doc.save('Laporan-TKA-' + new Date().toISOString().slice(0, 10) + '.pdf');
  } catch (e) { alert('Gagal membuat PDF: ' + e.message); }
  tombol.disabled = false; tombol.textContent = 'Unduh PDF';
}
