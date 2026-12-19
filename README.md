# Aplikasi TKA SD Kelas 6 — Tahap 1 (GitHub Pages + Apps Script API)

Struktur repo:
- docs/  → tampilan PWA (di-host GitHub Pages)
- src/   → kode Google Apps Script (API)
- appsscript.json

## A. Backend (Apps Script)
1. Buat Spreadsheet baru → Ekstensi → Apps Script.
2. Buat file: Config.gs, Database.gs, Auth.gs, Code.gs (isi dari folder src/). Samakan appsscript.json
   (Project Settings → centang "Show appsscript.json").
3. Jalankan `setupDatabase` → beri izin → catat password admin di Execution log.
4. Jalankan `pasangBackupHarian` (sekali). Opsional: `buatMuridUji`.
5. Deploy → New deployment → Web app: Execute as = Me, Who has access = Anyone → salin URL berakhiran /exec.
   Cek: buka URL itu di browser, harus tampil JSON {"ok":true,...}.

## B. Frontend (GitHub)
1. Buka docs/index.html, ganti `API_URL` dengan URL /exec tadi.
2. Buat repositori GitHub, unggah semua isi folder ini.
3. Settings → Pages → Source: Deploy from a branch → Branch: main, folder: /docs → Save.
4. Buka https://<username>.github.io/<nama-repo>/ lalu uji login.

## Update
- Kode Apps Script berubah: Deploy → Manage deployments → Edit → New version (URL tetap).
- Tampilan berubah: commit ke GitHub; jika tampilan lama masih muncul, naikkan `CACHE` di docs/sw.js.
