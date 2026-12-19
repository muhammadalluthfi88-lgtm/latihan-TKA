/** Auth.gs — hash+salt password, token sesi, login */

function bytesToHex_(bytes) {
  return bytes.map(function (b) { return ('0' + (b < 0 ? b + 256 : b).toString(16)).slice(-2); }).join('');
}
function sha256_(teks) {
  return bytesToHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, teks, Utilities.Charset.UTF_8));
}
function buatSalt_() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); }
function hashPassword_(password, salt) {
  let h = salt + password;
  for (let i = 0; i < APP.HASH_ROUNDS; i++) h = sha256_(h + salt);
  return h;
}
function samaAman_(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function passwordAcak_(n) {
  const huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < n; i++) s += huruf.charAt(Math.floor(Math.random() * huruf.length));
  return s;
}
function buatAkun_(sheetNama, data, password) {
  const salt = buatSalt_();
  data.password_hash = hashPassword_(password, salt);
  data.salt = salt;
  data.status = 'aktif';
  data.dibuat_pada = waktuSekarang_();
  tambah_(sheetNama, data);
}

/* ---------- Token sesi (disimpan di CacheService, berlaku 6 jam) ---------- */
function kunciToken_(token) { return 'tok_' + sha256_(token); }
function buatToken_(payload) {
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  CacheService.getScriptCache().put(kunciToken_(token), JSON.stringify(payload), APP.TOKEN_TTL_DETIK);
  return token;
}
function validasiToken_(token) {
  if (!token || typeof token !== 'string') return null;
  const v = CacheService.getScriptCache().get(kunciToken_(token));
  return v ? JSON.parse(v) : null;
}
/** Dipakai fungsi API tahap berikutnya: wajibPeran_(token,'admin'). */
function wajibPeran_(token, peran) {
  const s = validasiToken_(token);
  if (!s) throw new Error('Sesi berakhir. Silakan login kembali.');
  if (peran && s.peran !== peran) throw new Error('Anda tidak memiliki akses.');
  return s;
}

/* ---------- Login ---------- */
function proses_(login) {
  try { return login(); }
  catch (e) { return { ok: false, pesan: String(e.message || e) }; }
}
function apiLogin(username, password, peran) {
  return proses_(function () {
    peran = peran === 'admin' ? 'admin' : 'murid';
    username = String(username || '').trim();
    password = String(password || '');
    if (!username || !password) return { ok: false, pesan: 'Username dan password wajib diisi.' };

    const cache = CacheService.getScriptCache();
    const kGagal = 'gagal_' + peran + '_' + username.toLowerCase();
    const gagal = Number(cache.get(kGagal) || 0);
    if (gagal >= APP.MAKS_GAGAL) return { ok: false, pesan: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' };

    const sheetNama = peran === 'admin' ? 'ADMIN' : 'MURID';
    const u = cari_(sheetNama, 'username', username);
    const cocok = u && String(u.status) === 'aktif' &&
      samaAman_(hashPassword_(password, String(u.salt)), String(u.password_hash));
    if (!cocok) {
      cache.put(kGagal, String(gagal + 1), APP.KUNCI_DETIK);
      return { ok: false, pesan: 'Username atau password salah, atau akun tidak aktif.' };
    }
    cache.remove(kGagal);
    ubah_(sheetNama, u._baris, { login_terakhir: waktuSekarang_() });

    const id = peran === 'admin' ? u.id_admin : u.id_murid;
    const user = { id: id, nama: u.nama, peran: peran, kelas: peran === 'murid' ? u.kelas : '' };
    return { ok: true, token: buatToken_(user), user: user };
  });
}
function apiCekSesi(token) {
  const s = validasiToken_(token);
  return s ? { ok: true, user: s } : { ok: false, pesan: 'Sesi tidak valid atau sudah berakhir.' };
}
function apiLogout(token) {
  if (token) CacheService.getScriptCache().remove(kunciToken_(token));
  return { ok: true };
}

/* ---------- Utilitas admin (jalankan manual dari editor) ---------- */
function resetPasswordAdmin() {
  const PASSWORD_BARU = 'GANTI-DENGAN-PASSWORD-BARU'; // ubah dulu sebelum menjalankan
  if (PASSWORD_BARU.indexOf('GANTI-') === 0 || PASSWORD_BARU.length < 8) throw new Error('Isi PASSWORD_BARU (minimal 8 karakter).');
  const a = cari_('ADMIN', 'username', 'admin');
  const salt = buatSalt_();
  ubah_('ADMIN', a._baris, { salt: salt, password_hash: hashPassword_(PASSWORD_BARU, salt) });
  Logger.log('Password admin diperbarui.');
}
/** Membuat satu murid uji untuk mencoba login. Hapus barisnya setelah tes. */
function buatMuridUji() {
  const pw = passwordAcak_(8);
  buatAkun_('MURID', { id_murid: idBaru_('MRD'), nama: 'Murid Uji', kelas: '6-A', username: 'murid.uji' }, pw);
  Logger.log('username: murid.uji\npassword: ' + pw);
}
