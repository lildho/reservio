# Reservio — Local Development Guide

Dokumen ini menetapkan cara menjalankan Reservio untuk kebutuhan tugas kuliah. Target akhir adalah demo yang berjalan di komputer developer, bukan aplikasi yang di-hosting atau dipublikasikan.

## 1. Batas runtime

- Next.js berjalan secara lokal pada `http://localhost:3000`.
- Perintah utama menjalankan aplikasi adalah `npm run dev`.
- Tidak ada Vercel, hosting, domain publik, CI/CD, atau deployment pada scope proyek.
- Gunakan satu Supabase development project khusus untuk Auth, PostgreSQL, dan Storage (jika upload foto digunakan). Jangan gunakan Supabase project produksi atau data produksi.
- Seluruh stack Supabase yang berjalan offline di komputer melalui CLI/Docker bukan kebutuhan MVP. Jangan menambahkan setup tersebut kecuali diminta oleh pemilik proyek.

> **Penting:** aplikasi web berjalan lokal, sedangkan Supabase dapat menjadi layanan backend development yang diakses melalui internet. Ini bukan deployment aplikasi Reservio.

## 2. Prasyarat

- Node.js versi LTS yang kompatibel dengan versi Next.js pada repository.
- npm (atau package manager yang sudah ditentukan oleh lockfile repository).
- Git.
- Akses ke Supabase development project milik tugas ini.
- Browser modern.

Jangan mengganti package manager bila repository sudah memiliki lockfile.

## 3. Setup pertama kali

1. Buka root repository Reservio.
2. Install dependency sesuai lockfile, misalnya `npm install`.
3. Salin `.env.example` menjadi `.env.local`.
4. Isi konfigurasi Supabase development project pada `.env.local`. Jangan commit file ini.
5. Pada Supabase Dashboard development project, nonaktifkan konfirmasi email (Authentication > Sign In / Providers > Email > matikan "Confirm email"). Registrasi kemudian langsung membuat session (keputusan D6, `IMPLEMENTATION_LOG.md`).
6. Jalankan migration database sesuai urutan file pada `supabase/migrations/` menggunakan Supabase CLI (`supabase link` ke development project, lalu `npm run db:push` = `supabase db push --remote --include-seed`; flag `--remote` wajib karena Supabase CLI v3 default ke stack lokal Docker yang tidak dipakai proyek ini). Fallback: jalankan isi setiap file migration secara berurutan di SQL Editor Supabase (keputusan D7). Perintah persis akan didokumentasikan di README saat migration dibuat.
7. Jalankan seed development bila tersedia. Seed harus berisi data fiktif dan tidak menghapus data yang tidak berkaitan.
8. Buat akun admin development melalui prosedur yang aman dan terdokumentasi. Registrasi publik tetap hanya membuat role `user`.
9. Jalankan `npm run dev`.
10. Buka `http://localhost:3000`.

Jika konfigurasi Supabase belum tersedia, coding agent harus tetap membuat `.env.example`, menyelesaikan task yang tidak terblokir, dan menuliskan langkah manual yang perlu dilakukan pemilik proyek. Agent tidak boleh mengarang URL, API key, password, atau project reference.

## 4. Environment variables

Minimal `.env.example` menyediakan placeholder berikut (nama akhir harus konsisten dengan Supabase client yang diimplementasikan):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Gunakan `.env.local` untuk nilai aktual. Pastikan `.env.local` tercantum dalam `.gitignore`. Jangan memasukkan `SUPABASE_SERVICE_ROLE_KEY`, database password, access token, atau secret lain ke bundle browser, commit Git, screenshot, atau laporan. Jika suatu secret server-side benar-benar dibutuhkan, gunakan hanya di server dan jelaskan alasan penggunaannya.

## 5. Perintah development dan validasi

Perintah inti yang diharapkan (ikuti script aktual pada `package.json`):

```bash
npm run dev
npm run lint
npm run typecheck
npm run test
```

Tidak semua script harus sudah tersedia pada awal Fase 0. Coding agent harus memeriksa `package.json`, menambahkan script yang wajar bila dibutuhkan, dan mendokumentasikan script yang tidak digunakan. `npm run build` boleh dijalankan sebagai pemeriksaan kompilasi lokal jika diperlukan, tetapi bukan syarat deployment atau release.

## 6. Database dan data demo

- Semua perubahan schema harus memiliki SQL migration yang tersimpan di repository.
- Gunakan Supabase development project khusus.
- Data seed harus fiktif, mudah dikenali sebagai data demo, dan tidak mengandung data pribadi nyata.
- Buat minimal beberapa fasilitas contoh dengan kapasitas dan status berbeda.
- Siapkan satu akun User dan satu akun Admin untuk skenario demonstrasi. Kredensial demo disimpan di luar repository dan diberikan melalui cara yang aman.
- Jangan menghapus atau mereset seluruh database kecuali pemilik proyek menyetujui tindakan tersebut.

### 6.1 Migration, seed, dan akun admin (perintah persis)

Semua perintah dijalankan dari root repository. Supabase CLI adalah devDependency (`npx supabase`); Docker tidak diperlukan karena semua perintah memakai `--remote` (project development yang di-link).

1. `npx supabase login` — sekali per komputer.
2. `npx supabase link --project-ref <ref>` — `<ref>` adalah subdomain pada `NEXT_PUBLIC_SUPABASE_URL`; masukkan password database saat diminta.
3. `npm run db:push` — menerapkan `supabase/migrations/*.sql` berurutan dan `supabase/seed.sql` (6 fasilitas demo bertanda `[Data demo]`, idempoten). Migration juga membuat bucket Storage `facility-images` (publik-baca, upload hanya admin, maks 5 MB, PNG/JPEG/WebP); tidak perlu membuat bucket manual di Dashboard.
4. Daftarkan akun admin demo lewat halaman registrasi (atau jalankan `npm run test:rls` untuk akun uji), lalu promosikan dengan `supabase/snippets/promote-dev-admin.sql` (SQL Editor atau `npx supabase db query --remote -f supabase/snippets/promote-dev-admin.sql`). Registrasi publik tidak pernah membuat admin.
5. Verifikasi: `npm run test:rls` dan `supabase/snippets/verify-constraints.sql`.
6. Setelah mengubah schema: buat file migration baru (jangan mengedit migration yang sudah di-push), jalankan `npm run db:push`, lalu `npm run db:types` untuk memperbarui `types/database.ts`.

Fallback tanpa CLI: jalankan isi setiap file `supabase/migrations/` berurutan, lalu `supabase/seed.sql`, di SQL Editor.

Akun uji RLS (`rls-user-a@reservio.test`, `rls-user-b@reservio.test`, `rls-admin@reservio.test`) memakai password acak dari `.env.test.local` (tidak di-commit). Akun ini hanya untuk pengujian dan bukan akun demo.

## 7. Skenario demo UAS

Jalankan aplikasi dan demonstrasikan urutan berikut dari browser lokal:

1. Login sebagai User.
2. Buka katalog dan detail fasilitas.
3. Pilih tanggal serta rentang waktu yang tersedia.
4. Ajukan reservasi dan tunjukkan status `pending`.
5. Coba ajukan reservasi lain yang bertabrakan untuk menunjukkan validasi konflik.
6. Logout, lalu login sebagai Admin.
7. Buka daftar reservasi dan approve atau reject permintaan.
8. Logout dan login kembali sebagai User.
9. Tunjukkan perubahan status dan notifikasi/riwayat reservasi.
10. (Opsional) Batalkan reservasi `pending` lain sebagai User, lalu tunjukkan notifikasi "Reservasi dibatalkan" di akun Admin dan slot yang kembali tersedia.

Persiapan sebelum presentasi:

- `npm run dev`, lalu buka `http://localhost:3000` (atau port yang dicetak terminal bila 3000 dipakai aplikasi lain).
- Pastikan akun User dan Admin demo bisa login, dan minimal satu fasilitas `[Data demo]` aktif.
- Pilih tanggal demo yang belum lewat; untuk langkah 5 gunakan rentang jam yang tumpang tindih dengan reservasi langkah 4.
- Bila ingin database bersih dari data test otomatis, jalankan `supabase/snippets/cleanup-test-data.sql` hanya setelah pemilik proyek menyetujui (operasi hapus).

Pastikan data demo sudah disiapkan sebelum presentasi. Skenario harus dapat dijalankan tanpa memerlukan deployment publik.

## 8. Definition of Done untuk local demo

- [x] `npm run dev` berhasil dijalankan.
- [x] Website dapat diakses melalui `http://localhost:3000`.
- [x] Aplikasi terhubung ke Supabase development project yang benar.
- [x] Tidak ada secret yang masuk ke source control atau browser bundle.
- [x] Akun User dan Admin development tersedia melalui setup aman.
- [x] Alur reservasi User dan approval Admin berjalan end-to-end.
- [x] Validasi konflik jadwal berfungsi.
- [x] Dokumentasi setup, migration, seed, dan skenario demo tersedia.
- [x] Tidak ada konfigurasi hosting atau deployment yang diperlukan.
