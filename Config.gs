/** Config.gs — konstanta aplikasi & skema 12 sheet */
const APP = {
  NAMA: 'Aplikasi Latihan TKA SD Kelas 6',
  SEKOLAH: 'UPT SD Negeri 164 Gresik',
  ZONA: 'Asia/Jakarta',
  TOKEN_TTL_DETIK: 21600,   // 6 jam (batas maksimum CacheService)
  MAKS_GAGAL: 5,            // percobaan login gagal berturut-turut
  KUNCI_DETIK: 600,         // kunci login 10 menit
  HASH_ROUNDS: 1000,
  BACKUP_FOLDER: 'Backup TKA SD Kelas 6',
  BACKUP_SIMPAN: 14         // jumlah salinan backup yang disimpan
};

const SKEMA = {
  PENGATURAN: ['kunci', 'nilai', 'keterangan'],
  MURID: ['id_murid', 'nama', 'kelas', 'username', 'password_hash', 'salt', 'status', 'dibuat_pada', 'login_terakhir'],
  ADMIN: ['id_admin', 'nama', 'username', 'password_hash', 'salt', 'status', 'dibuat_pada', 'login_terakhir'],
  MAPEL: ['id_mapel', 'nama_mapel', 'status'],
  PAKET: ['id_paket', 'nama_paket', 'id_mapel', 'jenis', 'deskripsi', 'jumlah_soal', 'durasi_menit', 'tanggal_mulai', 'tanggal_selesai', 'acak_soal', 'acak_opsi', 'batas_percobaan', 'izin_mengulang', 'status', 'dibuat_pada'],
  SOAL: ['id_soal', 'id_mapel', 'materi', 'tipe', 'pertanyaan', 'gambar_url', 'kunci', 'skor_parsial', 'pembahasan', 'status'],
  OPSI: ['id_opsi', 'id_soal', 'label', 'teks', 'gambar_url', 'benar'],
  PERNYATAAN: ['id_pernyataan', 'id_soal', 'urutan', 'teks', 'kunci'],
  SESI: ['id_sesi', 'id_murid', 'id_paket', 'percobaan_ke', 'waktu_mulai', 'waktu_batas', 'waktu_selesai', 'status', 'urutan_soal'],
  JAWABAN: ['id_sesi', 'id_soal', 'jawaban', 'diperbarui_pada'],
  NILAI: ['id_sesi', 'id_murid', 'id_paket', 'benar', 'salah', 'kosong', 'nilai', 'durasi_detik', 'dinilai_pada'],
  PAKET_SOAL: ['id_paket', 'id_soal', 'urutan']
};

const PENGATURAN_AWAL = [
  ['nama_aplikasi', APP.NAMA, 'Nama aplikasi'],
  ['nama_sekolah', APP.SEKOLAH, 'Nama sekolah'],
  ['kelas_tersedia', '6-A,6-B', 'Daftar kelas'],
  ['peringatan_getar', 'TRUE', 'Getar saat murid keluar halaman ujian'],
  ['skor_parsial_mcma', 'FALSE', 'Skor parsial untuk soal MCMA'],
  ['kartu_judul', 'KARTU LOGIN', 'Judul kartu login peserta'],
  ['kartu_subjudul', 'LATIHAN TKA UPT SDN 164 GRESIK', 'Subjudul kartu login'],
  ['kartu_tahun', '2027', 'Tahun pada kartu login']
];
