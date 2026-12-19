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
    + '</select><button class="go" id="kCetak" onclick="window.print()" disabled>Cetak / Simpan PDF</button><button class="putihK" onclick="tutupCetakKartu()">Tutup</button></div>'
    + '<div id="kInfo" class="kInfo noPrint"></div><div id="cetakWrap"></div>';
  document.body.appendChild(o); document.body.classList.add('cetakKartu');
  window.addEventListener('resize', skalaPratinjau);
  tarikKartu();
}
function tutupCetakKartu(){
  var o = $('ovCetak'); if (o) o.remove();
  document.body.classList.remove('cetakKartu'); window.removeEventListener('resize', skalaPratinjau);
}
async function tarikKartu(){
  $('kInfo').textContent = 'Memuat data kartu...'; $('kCetak').disabled = true; $('cetakWrap').innerHTML = '';
  var r = await api('dataKartu', { kelas: $('kKelas').value });
  if (!r.ok) { $('kInfo').textContent = r.pesan || 'Gagal memuat.'; return; }
  KT.data = r;
  var n = r.kartu.length, hal = Math.ceil(n / 10);
  var info = n ? n + ' kartu · ' + hal + ' halaman (10 kartu per halaman). Pada dialog cetak pilih ukuran A4, skala 100%, dan matikan "Header dan footer".' : 'Belum ada kartu yang bisa dicetak.';
  if (r.tanpaPassword.length) info += '<br><span style="color:#b45309">' + r.tanpaPassword.length + ' murid tidak punya password tercatat di sheet IMPOR_MURID sehingga kartunya tidak dibuat: '
    + esc(r.tanpaPassword.slice(0, 5).join(', ')) + (r.tanpaPassword.length > 5 ? ', ...' : '') + '. Lakukan Reset password untuk murid tersebut lalu buka lagi halaman ini.</span>';
  $('kInfo').innerHTML = info;
  $('cetakWrap').innerHTML = htmlLembarKartu(r.kartu, r.pengaturan);
  $('kCetak').disabled = !n; skalaPratinjau();
}
