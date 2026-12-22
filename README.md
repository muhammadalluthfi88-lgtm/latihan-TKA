# Aplikasi Latihan TKA SD Kelas 6 — Tahap 1 (GitHub Pages + Apps Script API)

Semua file berada di root (tanpa folder):
- index.html, soal.js, config.js, sw.js, manifest.json, icon-*.png → tampilan PWA (GitHub Pages)
- ujian.js, hasil.js → layar pengerjaan murid & tab Hasil guru
- paket.js → tab Paket (guru) dan daftar paket (murid)
- *.gs, appsscript.json → kode Google Apps Script (API)

## A. Backend (Apps Script)
1. Buat Spreadsheet baru → Ekstensi → Apps Script.
2. Buat file: Config.gs, Database.gs, Auth.gs, Code.gs, Murid.gs, Soal.gs, Paket.gs, Ujian.gs (file .gs di root). Samakan appsscript.json
   (Project Settings → centang "Show appsscript.json").
3. Jalankan `setupDatabase` → beri izin → catat password admin di Execution log.
4. Jalankan `pasangBackupHarian` (sekali). Opsional: `buatMuridUji`.
5. Deploy → New deployment → Web app: Execute as = Me, Who has access = Anyone → salin URL berakhiran /exec.
   Cek: buka URL itu di browser, harus tampil JSON {"ok":true,...}.

## B. Frontend (GitHub)
1. Buka config.js, ganti `API_URL` dengan URL /exec tadi.
2. Buat repositori GitHub, unggah semua isi folder ini.
3. Settings → Pages → Source: Deploy from a branch → Branch: main, folder: / (root) → Save.
4. Buka https://<username>.github.io/<nama-repo>/ lalu uji login.

## Update
- Kode Apps Script berubah: Deploy → Manage deployments → Edit → New version (URL tetap).
- Tampilan berubah: commit ke GitHub; jika tampilan lama masih muncul, naikkan `CACHE` di sw.js.

## Merilis paket soal ke murid (Tahap 4)
1. Login Guru/Admin → tab **Paket** → **Buat paket baru** → isi nama, jenis, durasi, jadwal, lalu centang soal → Simpan (status: Draf).
2. Tekan **Rilis ke murid**. Murid langsung melihatnya di menu Latihan atau Simulasi. **Tarik rilis** menyembunyikannya lagi.
3. Simulasi wajib punya waktu mulai & selesai. Paket yang sudah dikerjakan murid: soal dan durasinya dikunci.
4. Setelah mengganti kode Apps Script: Deploy → Manage deployments → Edit → New version.

## Pengerjaan soal & reset (Tahap 5)
- Murid: menu Latihan/Simulasi → Mulai. Jawaban tersimpan otomatis; waktu habis = dikumpulkan & dinilai otomatis. Murid yang keluar bisa Lanjutkan dari beranda.
- Pembahasan: latihan langsung tampil; simulasi tampil setelah jadwal ditutup (lihat di Riwayat).
- Guru: tab **Hasil** → filter paket/kelas → **Reset** membatalkan satu pengerjaan (jawaban & nilai dihapus, percobaan dibebaskan, murid bisa mengulang).
- Penilaian: PG & Kategori benar bila semua tepat; PG Kompleks mengikuti pengaturan `skor_parsial_mcma` (sheet PENGATURAN).

## Alur peserta ala TKA (Tahap 6)
- Guru: tab **Paket** → **Aktifkan untuk murid**. Hanya satu paket aktif; mengaktifkan paket lain otomatis menonaktifkan yang sebelumnya dan membuat **token baru** (disimpan di sheet PENGATURAN, kunci `token_ujian`; boleh diganti manual).
- Murid: login → (langsung ke paket aktif) → isi Data Peserta (nama & tanggal lahir, tidak diperiksa) → ketik token yang tampil di halaman → mengerjakan soal.
- Layar soal: sisa waktu, tombol "Daftar Soal" di kanan atas (panel tersembunyi berisi nomor, jawaban terpilih, dan tanda ragu-ragu), tombol Ragu-ragu, ukuran huruf A−/A+. Tombol Berikutnya di soal terakhir berubah menjadi Selesai (hijau), lalu muncul konfirmasi: centang pernyataan, tombol Selesai Tes (hijau) atau Kembali (merah).
- Selesai: nilai tampil dengan tombol **Kerjakan Lagi** (mengulang, tetap lewat token) dan pembahasan. Batas percobaan paket (jika diisi) tetap berlaku.
- Setelah mengganti kode Apps Script: Deploy → Manage deployments → Edit → New version.

## Pembaruan: data peserta, mata password, ringkasan nilai
- Data Peserta: nama lengkap peserta (dari akun) ditampilkan, peserta mengetik ulang dan harus sama (huruf besar/kecil dan spasi ganda diabaikan). Tanggal lahir lewat tiga dropdown (tanggal, bulan, tahun).
- Login: ikon mata di kolom password untuk menampilkan atau menyembunyikan.
- Jika paket aktif sudah pernah dikerjakan, murid melihat halaman hasil dengan tombol Kerjakan Ulang, serta ringkasan nilai tertinggi, terendah, dan rata-rata. Ringkasan yang sama tampil setelah selesai mengerjakan.
- Perlu deploy ulang Apps Script (Paket.gs) agar ringkasan nilai muncul.

## Laporan admin (tab Laporan)
- Latihan (belajar mandiri): per paket, tiap peserta tampil nilai tertinggi, terendah, rata-rata dari semua percobaannya; di bawahnya tertinggi, terendah, rata-rata keseluruhan dari semua pengerjaan.
- Simulasi: per paket, tiap peserta tampil hasil (nilai terbaik) dan peringkat (nilai sama = peringkat sama); di bawahnya tertinggi, terendah, rata-rata keseluruhan.
- Filter paket dan kelas; tombol Unduh PDF (pustaka jsPDF dimuat dari cdnjs, perlu internet). Hanya pengerjaan yang sudah selesai yang dihitung.
- Deploy ulang Apps Script: tambahkan file Laporan.gs, perbarui Code.gs.

## Cetak kartu login peserta (tab Murid)
- Tombol **Cetak Kartu Login Peserta**: A4, 10 kartu per halaman (2 x 5) dengan garis potong putus-putus; desain mengikuti Cetak_Kartu_Peserta.pdf (logo di logo-sekolah.jpg).
- Password murid hanya tersimpan sebagai hash, jadi kartu dibuat dari kolom password di sheet IMPOR_MURID (selama belum dibersihkan). Reset password lewat aplikasi ikut memperbarui kolom itu agar kartu tetap cocok.
- Judul, subjudul, dan tahun kartu bisa diubah di sheet PENGATURAN: kunci kartu_judul, kartu_subjudul, kartu_tahun (jika belum ada, tambahkan barisnya; bawaan: KARTU LOGIN, LATIHAN TKA UPT SDN 164 GRESIK, 2027).
- Cetak: tombol Cetak / Simpan PDF membuka dialog cetak browser; pilih A4, skala 100%, matikan header dan footer.


## Versi aplikasi
- Versi tampilan saat ini: **v34** (ditampilkan di bagian bawah aplikasi).
- Service worker menggunakan cache `tka-v34` agar perangkat mengambil cangkang aplikasi versi terbaru.


## Perbaikan kecepatan (v27)
- **Galat "Batas waktu penguncian habis" dihilangkan.** Sebelumnya hampir semua fungsi (termasuk membuka daftar paket) memegang kunci global sampai 20 detik. Sekarang kunci hanya dipegang selama proses menulis (milidetik, fungsi `kunciSingkat_` di Database.gs) dan tidak pernah menimbulkan galat: jika kunci tidak didapat dalam 5 detik, proses tetap jalan.
- Sheet yang jarang berubah (PENGATURAN, MAPEL, PAKET, PAKET_SOAL, SOAL, OPSI, PERNYATAAN) disimpan di cache dan otomatis dibuang saat diubah lewat aplikasi. Jika diedit langsung di Spreadsheet, perubahan terbaca paling lama 2 menit kemudian.
- Simpan jawaban hanya membaca 2 kolom sheet JAWABAN (bukan seluruh sheet) dan menulis satu baris sekali jalan.
- Ubah beberapa kolom dalam satu baris = 1 baca + 1 tulis; hapus baris berurutan = 1 panggilan; hash password memakai konversi hex lebih cepat (hasil sama, password lama tetap berlaku).
- Tampilan: pustaka Excel (XLSX) dimuat hanya saat Template/Impor dipakai; service worker membuka aplikasi dari cache lebih dulu lalu memperbarui di latar belakang.
- Deploy ulang: salin semua file .gs ke Apps Script (Database.gs, Auth.gs, Soal.gs, Paket.gs, Ujian.gs, Laporan.gs), lalu Deploy → Manage deployments → Edit → New version. Unggah file tampilan ke GitHub.


## Dialog impor dan bagikan ke WhatsApp (v28)
- Impor Excel memakai dialog: pemeriksaan file, pengaturan paket (jenis, durasi, jadwal, acak), lalu hasil dengan tombol Aktifkan, Preview, dan Ubah pengaturan.
- Tab Paket: paket yang aktif punya tombol **Bagikan ke WhatsApp** (pesan bisa diubah atau disalin).
- Cukup unggah file tampilan ke GitHub, termasuk file baru `dialog.js`. Backend tidak berubah.

## Impor peserta dan cetak kartu (v29)
- Tab Murid: **Impor peserta** (template Excel: nama, kelas, username, password). Nama + kelas yang sudah terdaftar dilewati.
- Cetak kartu: cari nama, buat password untuk peserta yang belum tercatat, halaman kosong saat cetak sudah diperbaiki.
- Urutan pasang: deploy backend (jalankan `sql/kartu_login.sql` bila tabel belum ada), baru unggah tampilan.

## Pengiriman jawaban lebih aman (v31)
- Kiriman yang tidak dibalas dalam 15 detik dibatalkan dan diulang; muncul peringatan merah bila jawaban tertahan.
- Cadangan di perangkat baru dihapus setelah server memastikan semua jawaban diterima.
- Deploy backend dulu, baru unggah tampilan.


## Pencegah tangkapan layar (v33)
- `aman.js` aktif di layar ujian dan pembahasan murid: watermark nama/kelas/username/waktu, layar ditutup saat pindah aplikasi, salin/klik kanan/cetak diblokir.
- Batasan: screenshot lewat tombol ponsel atau foto dari perangkat lain tidak bisa diblokir oleh aplikasi web.
- Backend tidak berubah. Cukup unggah file tampilan, termasuk `aman.js`.

## Peringatan screenshot dan Analisis Soal (v35)
- Watermark dihapus. Peringatan "Dilarang screenshot" muncul saat masuk ujian/pembahasan, dan saat tombol PrintScreen terdeteksi.
- Tab **Analisis Soal**: urutan soal yang paling banyak belum benar, untuk bahan intervensi.
- v36: tombol **Unduh PDF** di Analisis Soal (hanya file tampilan yang berubah).
- Urutan pasang: deploy backend (ZIP v35) dulu, baru unggah tampilan.

## Bagikan hasil (v34)
- Tombol **Bagikan Hasil** di halaman hasil hanya mengirim nama, tes, percobaan, nilai, dan jumlah benar/salah/kosong. Soal dan pembahasan tidak ikut.
