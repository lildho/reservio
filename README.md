# Reservio

Aplikasi web reservasi ruangan dan fasilitas (MVP, proyek UAS). Next.js berjalan **lokal** di `http://localhost:3000`; database, Auth, dan Storage memakai satu **Supabase development project**. Tidak ada deployment dan tidak memerlukan Docker.

Dokumen acuan: [`prd.md`](prd.md), [`docs/system-design.md`](docs/system-design.md), [`docs/local-development.md`](docs/local-development.md), [`project-brief.md`](project-brief.md), [`IMPLEMENTATION_LOG.md`](IMPLEMENTATION_LOG.md), [`docs/qa-report.md`](docs/qa-report.md).

## Fitur MVP

- **Pengunjung:** beranda, katalog dan detail fasilitas aktif, registrasi (selalu role `user`), login.
- **User:** dashboard ringkasan, cek ketersediaan, ajukan reservasi (status `pending`, konflik jadwal ditolak secara atomik), riwayat dan detail reservasi, batalkan reservasi `pending`, notifikasi in-app, edit nama profil.
- **Admin:** dashboard statistik dari database, kelola fasilitas (tambah, edit, foto, aktif/nonaktif, hapus bila tanpa riwayat), daftar reservasi dengan filter status/tanggal, approve/reject dengan catatan, notifikasi permintaan baru.
- Bahasa Indonesia, waktu Asia/Jakarta (WIB).

## Setup lokal

1. Node.js 22+ dan npm. Jalankan `npm install`.
2. Salin `.env.example` menjadi `.env.local`, isi `NEXT_PUBLIC_SUPABASE_URL` (base URL, tanpa `/rest/v1`) dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`. **Jangan** menambahkan service-role key.
3. Di Supabase Dashboard: Authentication → Sign In / Providers → Email → matikan **Confirm email**.
4. Terapkan database:

   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>   # <ref> = subdomain pada URL Supabase
   npm run db:push                         # migration + seed fasilitas demo
   ```

5. Buat akun admin demo: registrasi lewat halaman `/register` seperti user biasa, lalu ubah email di `supabase/snippets/promote-dev-admin.sql` dan jalankan di SQL Editor (atau `npx supabase db query --remote -f supabase/snippets/promote-dev-admin.sql`). Keluar lalu masuk kembali; akun diarahkan ke `/admin`. Registrasi publik tidak pernah bisa membuat admin. Jangan menyimpan password akun demo di repository.
6. `npm run dev` lalu buka `http://localhost:3000`.

Detail lengkap ada di [`docs/local-development.md`](docs/local-development.md) §3 dan §6.1.

## Script

| Script | Fungsi |
|---|---|
| `npm run dev` | Server development di localhost |
| `npm run build` / `npm start` | Build dan jalankan versi produksi secara lokal |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm test` | Unit test (Vitest), tanpa jaringan |
| `npm run test:rls` | Integration test RLS/grant, Storage, RPC reservasi, dan RPC notifikasi terhadap Supabase dev project. Membuat data uji pada fasilitas `[Uji Otomatis]` (nonaktif setelah test). Butuh `RESERVIO_TEST_PASSWORD` di `.env.test.local` dan akun `rls-admin@reservio.test` yang sudah dipromosikan |
| `npm run test:auth` | Integration test proteksi route, halaman fasilitas, reservasi, dashboard, notifikasi, dan profil terhadap app lokal yang sedang berjalan (`APP_URL`, default `http://localhost:3000`); memakai akun uji yang sama |
| `npm run db:push` | `supabase db push --remote --include-seed` |
| `npm run db:types` | Regenerasi `types/database.ts` dari project yang di-link |

Menjalankan di laptop Windows lain dari file zip: lihat [`PANDUAN-WINDOWS.md`](PANDUAN-WINDOWS.md).

## Akun demo dan skenario demo

Siapkan satu akun User (registrasi biasa di `/register`) dan satu akun Admin (registrasi lalu promosi, langkah 5 di atas). Simpan password di luar repository. Akun `rls-*@reservio.test` hanya untuk test otomatis. Urutan demo end-to-end ada di [`docs/local-development.md`](docs/local-development.md) §7.

## Keterbatasan

Lihat [`docs/qa-report.md`](docs/qa-report.md) §5. Ringkasnya: hanya role `user`/`admin`; tanpa pembayaran, notifikasi email/WA, reservasi berulang, QR check-in, atau aplikasi mobile; tanpa jam operasional; notifikasi tanpa realtime push; `test:rls`/`test:auth` membutuhkan Supabase dev project dan akun uji.

## Struktur database

`supabase/migrations/` — schema, trigger profile + `is_admin()`, RLS dan grant, bucket Storage `facility-images` (foto fasilitas, hanya admin yang dapat upload). `supabase/seed.sql` — fasilitas demo. `supabase/snippets/` — promosi admin development, verifikasi constraint, dan `cleanup-test-data.sql` (menghapus data buatan `npm run test:rls` pada fasilitas `[Uji Otomatis]`; hanya untuk project development).
