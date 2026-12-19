/** Database.gs — setup & fungsi bantu Google Spreadsheet */

function getSS_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  throw new Error('Database belum disiapkan. Jalankan setupDatabase() dari editor Apps Script.');
}
function sheet_(nama) {
  const sh = getSS_().getSheetByName(nama);
  if (!sh) throw new Error('Sheet ' + nama + ' tidak ditemukan. Jalankan setupDatabase().');
  return sh;
}
function waktuSekarang_() { return Utilities.formatDate(new Date(), APP.ZONA, 'yyyy-MM-dd HH:mm:ss'); }
function idBaru_(prefix) { return prefix + '-' + Utilities.getUuid().slice(0, 8).toUpperCase(); }

function bacaSemua_(nama) {
  const sh = sheet_(nama), kol = SKEMA[nama], last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, kol.length).getValues().map(function (r, i) {
    const o = { _baris: i + 2 };
    kol.forEach(function (k, j) { o[k] = r[j]; });
    return o;
  });
}
function cari_(nama, kolom, nilai) {
  const target = String(nilai).trim().toLowerCase();
  const hasil = bacaSemua_(nama).filter(function (o) { return String(o[kolom]).trim().toLowerCase() === target; });
  return hasil.length ? hasil[0] : null;
}
function tambah_(nama, obj) {
  sheet_(nama).appendRow(SKEMA[nama].map(function (k) { return obj[k] === undefined ? '' : obj[k]; }));
}
function ubah_(nama, baris, perubahan) {
  const sh = sheet_(nama), kol = SKEMA[nama];
  Object.keys(perubahan).forEach(function (k) {
    const idx = kol.indexOf(k);
    if (idx >= 0) sh.getRange(baris, idx + 1).setValue(perubahan[k]);
  });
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
