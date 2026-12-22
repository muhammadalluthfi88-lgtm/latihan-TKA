/* Cetak kartu login peserta (admin): A4, 10 kartu per halaman (2 x 5), garis potong putus-putus.
   Memakai api(), esc(), $() dan semuaMurid dari index.html. */
var KT = { data: null };

function htmlKartu(k, p){
  var n = String(k.nama || ''), ukuran = n.length > 34 ? ' style="font-size:7pt"' : (n.length > 28 ? ' style="font-size:8pt"' : '');
  return '<div class="kCell"><div class="kCard">'
    + '<div class="kHead"><img class="kLogo" src="logo-sekolah.jpg" alt=""><div class="kJudul"><div class="k1">' + esc(p.judul) + '</div><div class="k2">' + esc(p.subjudul) + '</div><div class="k3">Tahun ' + esc(p.tahun) + '</div></div></div>'
    + '<div class="kRow kN"><span class="kL">Nama</span><span class="kC">:</span><span class="kV"' + ukuran + '>' + esc(n) + '</span></div>'
    + '<div class="kRow kU"><span class="kL">Username</span><span class="kC">:</span><span class="kV">' + esc(k.username) + '</span></div>'
    + '<div class="kRow kP"><span class="kL">Password</span><span class="kC">:</span><span class="kV">' + esc(k.password) + '</span></div>'
    + '</div></div>';
}
function htmlLembarKartu(daftar, p){
  var h = '';
  for (var i = 0; i < daftar.length; i += 10)
    h += '<div class="kSheet">' + daftar.slice(i, i + 10).map(function(k){ return htmlKartu(k, p); }).join('') + '</div>';
  return h;
}
function skalaPratinjau(){
  var w = document.documentElement.clientWidth - 20, a4 = 793.7;
  var z = Math.min(1, w / a4), e = $('cetakWrap'); if (e) e.style.zoom = z;
}
async function bukaCetakKartu(){
  if ($('ovCetak')) $('ovCetak').remove();
  var kelas = []; (window.semuaMurid || []).forEach(function(m){ if (kelas.indexOf(m.kelas) < 0) kelas.push(m.kelas); });
  var o = document.createElement('div'); o.id = 'ovCetak';
  o.innerHTML = '<div class="kBar noPrint"><select id="kKelas" onchange="tarikKartu()"><option value="">Semua kelas</option>'
    + kelas.sort().map(function(k){ return '<option value="' + esc(k) + '">Kelas ' + esc(k) + '</option>'; }).join('')
    + '</select><input id="kCari" type="search" placeholder="Cari nama" aria-label="Cari nama peserta" oninput="gambarKartu()"><button class="go" id="kCetak" onclick="window.print()" disabled>Cetak / Simpan PDF</button><button class="putihK" onclick="tutupCetakKartu()">Tutup</button></div>'
    + '<div id="kInfo" class="kInfo noPrint" role="status"></div><div id="cetakWrap"></div>';
  document.body.appendChild(o); document.body.classList.add('cetakKartu');
  window.addEventListener('resize', skalaPratinjau);
  tarikKartu();
}
function tutupCetakKartu(){
  var o = $('ovCetak'); if (o) o.remove();
  document.body.classList.remove('cetakKartu'); window.removeEventListener('resize', skalaPratinjau);
}
async function tarikKartu(){
  $('kInfo').textContent = 'Memuat data kartu...'; $('kCetak').disabled = true; $('cetakWrap').innerHTML = ''; KT.data = null;
  var r;
  try { r = await api('dataKartu', { kelas: $('kKelas').value }); }
  catch (e) { r = { ok: false, pesan: 'Koneksi terputus.' }; }
  if (!$('ovCetak')) return;
  if (!r.ok) { $('kInfo').innerHTML = esc(r.pesan || 'Gagal memuat.') + '<br><button class="kAksi" onclick="tarikKartu()">Coba lagi</button>'; return; }
  KT.data = r; gambarKartu();
}
function gambarKartu(){
  var r = KT.data; if (!r) return;
  var q = $('kCari').value.trim().toLowerCase();
  var daftar = r.kartu.filter(function(k){ return !q || String(k.nama).toLowerCase().indexOf(q) >= 0; });
  var n = daftar.length;
  var info = n ? n + ' kartu, ' + Math.ceil(n / 10) + ' halaman. Di dialog cetak pilih A4, skala 100%, tanpa header dan footer.'
    : (q ? 'Tidak ada nama yang cocok.' : 'Belum ada kartu yang bisa dicetak.');
  var t = r.tanpaPassword.length;
  if (t) info += '<div class="kAwas">' + t + ' peserta belum punya kartu karena password-nya tidak tercatat: '
    + esc(r.tanpaPassword.slice(0, 5).join(', ')) + (t > 5 ? ', ...' : '') + '<br><button class="kAksi" onclick="tanyaPasswordKartu()">Buat password untuk mereka</button></div>';
  $('kInfo').innerHTML = info;
  $('cetakWrap').innerHTML = htmlLembarKartu(daftar, r.pengaturan);
  $('kCetak').disabled = !n; skalaPratinjau();
}
function tanyaPasswordKartu(){
  bukaDialog('Buat password baru?', '<p>' + KT.data.tanpaPassword.length + ' peserta akan mendapat password baru. Password lama mereka tidak bisa dipakai lagi. Peserta lain tidak berubah.</p><div id="dlgPesan" class="err" role="alert"></div>',
    tbl('Buat password', 'buatPasswordKartu()', 'utama', 'pkKirim') + tbl('Batal', 'tutupDialog()'));
}
async function buatPasswordKartu(){
  var b = $('pkKirim'), kelas = $('kKelas').value, r;
  b.disabled = true; DLG.kunci = true;
  do {
    b.textContent = 'Membuat password...';
    try { r = await api('buatPasswordKartu', { kelas: kelas }); }
    catch (e) { r = { ok: false, pesan: 'Koneksi terputus. Coba lagi.' }; }
  } while (r.ok && r.sisa > 0 && r.dibuat > 0);
  DLG.kunci = false;
  if (!r.ok) { b.disabled = false; b.textContent = 'Buat password'; return pesanDialog(r.pesan); }
  tutupDialog(); tarikKartu();
}
