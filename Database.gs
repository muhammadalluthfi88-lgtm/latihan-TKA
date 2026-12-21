/** Database.gs — setup & fungsi bantu Google Spreadsheet */

var SS_ = null;
function getSS_() {
  if (SS_) return SS_;
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) return (SS_ = SpreadsheetApp.openById(id));
  throw new Error('Database belum disiapkan. Jalankan setupDatabase() dari editor Apps Script.');
}
function sheet_(nama) {
  const sh = getSS_().getSheetByName(nama);
  if (!sh) throw new Error('Sheet ' + nama + ' tidak ditemukan. Jalankan setupDatabase().');
  return sh;
}
function waktuSekarang_() { return Utilities.formatDate(new Date(), APP.ZONA, 'yyyy-MM-dd HH:mm:ss'); }
function idBaru_(prefix) { return prefix + '-' + Utilities.getUuid().slice(0, 8).toUpperCase(); }

/* ---------- Kunci: HANYA untuk penulisan singkat, tidak pernah melempar galat ----------
   Menunggu maksimal 5 detik; bila gagal, penulisan tetap jalan (tidak ada lagi "Batas waktu penguncian habis"). */
var KUNCI_DALAM_ = 0;
function kunciSingkat_(fn) {
  if (KUNCI_DALAM_ > 0) return fn();
  const lock = LockService.getScriptLock();
  let dapat = false;
  try { dapat = lock.tryLock(5000); } catch (e) {}
  KUNCI_DALAM_++;
  try { return fn(); }
  finally { KUNCI_DALAM_--; if (dapat) { try { lock.releaseLock(); } catch (e) {} } }
}

/* ---------- Cache baca ----------
   MEMO_ : per permintaan. CacheService : lintas permintaan, hanya sheet yang jarang berubah (otomatis dihapus saat ditulis lewat aplikasi;
   bila diedit manual di Spreadsheet, perubahan terbaca maksimal 2 menit kemudian). */
const STATIK_ = { PENGATURAN: 1, MAPEL: 1, PAKET: 1, PAKET_SOAL: 1, SOAL: 1, OPSI: 1, PERNYATAAN: 1 };
const TTL_CACHE_ = 120, POTONG_ = 40000;
var MEMO_ = {};

function cacheBaca_(nama) {
  try {
    const c = CacheService.getScriptCache(), n = Number(c.get('t_' + nama));
    if (!n) return null;
    const kunci = []; for (let i = 0; i < n; i++) kunci.push('t_' + nama + '_' + i);
    const m = c.getAll(kunci); let s = '';
    for (let i = 0; i < n; i++) { if (m[kunci[i]] == null) return null; s += m[kunci[i]]; }
    return JSON.parse(s);
  } catch (e) { return null; }
}
function cacheTulis_(nama, rows) {
  try {
    const s = JSON.stringify(rows), n = Math.ceil(s.length / POTONG_);
    if (n < 1 || n > 40) return;
    const kv = { ['t_' + nama]: String(n) };
    for (let i = 0; i < n; i++) kv['t_' + nama + '_' + i] = s.substr(i * POTONG_, POTONG_);
    CacheService.getScriptCache().putAll(kv, TTL_CACHE_);
  } catch (e) {}
}
function cacheHapus_(nama) {
  try {
    const c = CacheService.getScriptCache(), n = Number(c.get('t_' + nama)) || 0, kunci = ['t_' + nama];
    for (let i = 0; i < n; i++) kunci.push('t_' + nama + '_' + i);
    c.removeAll(kunci);
  } catch (e) {}
}
/** Buang cache sheet (setelah menambah/menghapus baris atau bila perlu data terbaru). */
function segar_(nama) { delete MEMO_[nama]; if (STATIK_[nama]) cacheHapus_(nama); }

function bacaSheet_(nama) {
  const sh = sheet_(nama), kol = SKEMA[nama], last = sh.getLastRow();
  if (last < 2) return [];
  const n = kol.length, v = sh.getRange(2, 1, last - 1, n).getValues(), hasil = new Array(v.length);
  for (let i = 0; i < v.length; i++) {
    const r = v[i], o = { _baris: i + 2 };
    for (let j = 0; j < n; j++) {
      const x = r[j];
      o[kol[j]] = x instanceof Date ? Utilities.formatDate(x, APP.ZONA, 'yyyy-MM-dd HH:mm:ss') : x;
    }
    hasil[i] = o;
  }
  return hasil;
}
function bacaSemua_(nama) {
  if (MEMO_[nama]) return MEMO_[nama];
  let rows = STATIK_[nama] ? cacheBaca_(nama) : null;
  if (!rows) { rows = bacaSheet_(nama); if (STATIK_[nama]) cacheTulis_(nama, rows); }
  return (MEMO_[nama] = rows);
}
function cari_(nama, kolom, nilai) {
  const target = String(nilai).trim().toLowerCase(), rows = bacaSemua_(nama);
  for (let i = 0; i < rows.length; i++) if (String(rows[i][kolom]).trim().toLowerCase() === target) return rows[i];
  return null;
}
function tambah_(nama, obj) {
  tambahBanyak_(nama, [obj]);
}
/** Ubah beberapa kolom satu baris dengan 1 pembacaan + 1 penulisan (bukan 1 panggilan per kolom). */
function ubah_(nama, baris, perubahan) {
  const sh = sheet_(nama), kol = SKEMA[nama], ix = {};
  let min = 1e9, max = -1;
  Object.keys(perubahan).forEach(function (k) {
    const i = kol.indexOf(k);
    if (i >= 0) { ix[i] = perubahan[k]; if (i < min) min = i; if (i > max) max = i; }
  });
  if (max < 0) return;
  if (min === max) sh.getRange(baris, min + 1).setValue(ix[min]);
  else {
    const rng = sh.getRange(baris, min + 1, 1, max - min + 1), v = rng.getValues();
    Object.keys(ix).forEach(function (i) { v[0][i - min] = ix[i]; });
    rng.setValues(v);
  }
  // samakan salinan memori & buang cache lintas permintaan
  const memo = MEMO_[nama];
  if (memo) for (let i = 0; i < memo.length; i++) if (memo[i]._baris === baris) { Object.keys(perubahan).forEach(function (k) { if (kol.indexOf(k) >= 0) memo[i][k] = perubahan[k]; }); break; }
  if (STATIK_[nama]) cacheHapus_(nama);
}

/** Jalankan SEKALI dari editor Apps Script. Aman dijalankan ulang. */
function setupDatabase() {
  const props = PropertiesService.getScriptProperties();
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (!ss) {
    const id = props.getProperty('SPREADSHEET_ID');
    ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create('Database TKA SD Kelas 6');
  }
  props.setProperty('SPREADSHEET_ID', ss.getId());

  Object.keys(SKEMA).forEach(function (nama) {
    const h = SKEMA[nama];
    const sh = ss.getSheetByName(nama) || ss.insertSheet(nama);
    sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#1e40af').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    if (sh.getMaxRows() > 1) sh.getRange(2, 1, sh.getMaxRows() - 1, h.length).setNumberFormat('@');
  });
  const bawaan = ss.getSheetByName('Sheet1') || ss.getSheetByName('Lembar1');
  if (bawaan && ss.getSheets().length > 1 && bawaan.getLastRow() === 0) ss.deleteSheet(bawaan);

  if (bacaSemua_('PENGATURAN').length === 0) {
    PENGATURAN_AWAL.forEach(function (r) { tambah_('PENGATURAN', { kunci: r[0], nilai: r[1], keterangan: r[2] }); });
  }
  if (bacaSemua_('MAPEL').length === 0) {
    tambah_('MAPEL', { id_mapel: 'MP-BIN', nama_mapel: 'Bahasa Indonesia', status: 'aktif' });
    tambah_('MAPEL', { id_mapel: 'MP-MTK', nama_mapel: 'Matematika', status: 'aktif' });
  }
  if (bacaSemua_('ADMIN').length === 0) {
    const pw = passwordAcak_(10);
    buatAkun_('ADMIN', { id_admin: idBaru_('ADM'), nama: 'Administrator', username: 'admin' }, pw);
    Logger.log('=== AKUN ADMIN AWAL ===\nusername: admin\npassword: ' + pw + '\nCatat, lalu ganti dengan resetPasswordAdmin().');
  }
  Logger.log('Database siap: ' + ss.getUrl());
}

/** Backup otomatis: salinan Spreadsheet ke folder Drive, simpan N terbaru. */
function backupDatabase() {
  const ss = getSS_();
  const it = DriveApp.getFoldersByName(APP.BACKUP_FOLDER);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(APP.BACKUP_FOLDER);
  DriveApp.getFileById(ss.getId()).makeCopy('Backup ' + waktuSekarang_(), folder);
  const files = [], fi = folder.getFiles();
  while (fi.hasNext()) files.push(fi.next());
  files.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  files.slice(APP.BACKUP_SIMPAN).forEach(function (f) { f.setTrashed(true); });
}
/** Jalankan sekali untuk menjadwalkan backup harian (jam 02.00). */
function pasangBackupHarian() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'backupDatabase') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('backupDatabase').timeBased().everyDays(1).atHour(2).create();
}
