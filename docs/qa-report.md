# Reservio — Laporan QA Fase 7

Tanggal: 2026-11-28. Lingkungan: Next.js 16.4.6 lokal (`npm run dev`), Supabase development project `reservio-dev`. Tidak ada deployment.

## 1. Ringkasan hasil

| Perintah | Hasil |
|---|---|
| `npm run lint` | Lulus |
| `npm run typecheck` | Lulus |
| `npm test` (unit) | 70 lulus |
| `npm run test:rls` (Supabase API dengan sesi user/admin/anon) | 46 lulus |
| `npm run test:auth` (halaman lokal, `APP_URL=http://localhost:3001`) | 38 lulus |
| `npm run build` | Lulus |

Port 3000 di komputer pengembang sedang dipakai aplikasi lain, sehingga dev server berjalan di 3001. Aplikasi tetap memakai port default 3000 bila port itu kosong.

## 2. Traceability skenario uji PRD (§14)

| TC | Skenario | Bukti otomatis |
|---|---|---|
| TC-01 | Registrasi valid → role `user` | `tests/rls/rls.test.ts` "registrasi publik selalu menghasilkan role user…"; `lib/validations/auth.test.ts` |
| TC-02 | Registrasi mengirim role `admin` | `tests/rls/rls.test.ts` (metadata `role: admin` diabaikan; ubah metadata Auth tidak mengubah role); `lib/validations/auth.test.ts` "mengabaikan field role" |
| TC-03 | Login valid → dashboard sesuai role | `tests/rls/login.test.ts`; `lib/auth/redirects.test.ts`; `tests/auth/guards.test.ts` |
| TC-04 | Password salah | `tests/rls/login.test.ts` (tanpa sesi, pesan "Email atau kata sandi salah.") |
| TC-05 | User membuka route admin | `tests/auth/guards.test.ts`, `tests/auth/facilities.test.ts`, `tests/auth/reservations.test.ts`, `tests/auth/dashboard.test.ts` |
| TC-06 | Membaca reservasi orang lain | `tests/rls/rls.test.ts`, `tests/rls/reservations.test.ts`, `tests/auth/reservations.test.ts` (halaman not found) |
| TC-07 | Admin menambah fasilitas | `tests/rls/rls.test.ts` "admin dapat menambah, mengubah, dan menghapus fasilitas"; `lib/validations/facility.test.ts` |
| TC-08 | Admin mengubah kapasitas | idem; constraint kapasitas di database |
| TC-09 | Reservasi valid → `pending` | `tests/rls/reservations.test.ts` |
| TC-10 / TC-11 | Overlap dengan pending / approved | `tests/rls/reservations.test.ts` |
| TC-12 | Jam bersebelahan diizinkan | `tests/rls/reservations.test.ts`; `lib/reservations/format` unit |
| TC-13 / TC-14 / TC-15 | Kapasitas, jam terbalik, tanggal lampau | `tests/rls/reservations.test.ts`; `lib/validations/reservation.test.ts` |
| TC-16 / TC-17 | Approve / reject + notifikasi | `tests/rls/reservations.test.ts`, `tests/rls/notifications.test.ts` |
| TC-18 / TC-19 | Batal milik sendiri / milik orang lain | `tests/rls/reservations.test.ts` |
| TC-20 | Riwayat hanya milik sendiri | `tests/rls/rls.test.ts`, `tests/auth/reservations.test.ts`, `tests/auth/dashboard.test.ts` |
| TC-21 | Fasilitas nonaktif | `tests/rls/rls.test.ts`, `tests/auth/facilities.test.ts`, `tests/rls/reservations.test.ts` (`facility_inactive`) |
| TC-22 / TC-26 | Notifikasi orang lain (baca / tandai dibaca) | `tests/rls/rls.test.ts`, `tests/rls/notifications.test.ts` |
| TC-23 | Ubah `profiles.role` via API | `tests/rls/rls.test.ts` "user tidak dapat mengubah role atau email" |
| TC-24 | Insert reservasi langsung (status/pemilik dimanipulasi) | `tests/rls/rls.test.ts` "user dan admin tidak dapat insert langsung" |
| TC-25 | Ubah status reservasi langsung | `tests/rls/rls.test.ts`, `tests/rls/reservations.test.ts` |
| Konkurensi | 3 request bersamaan untuk slot sama | `tests/rls/reservations.test.ts` (tepat satu berhasil) |

Alur end-to-end di browser (register → reservasi → konflik → approve/reject → status dan notifikasi → pembatalan; dashboard; profil; tampilan mobile) diuji manual oleh pemilik proyek pada akhir Fase 4, 5, dan 6.

## 3. Audit keamanan

Diperiksa dengan query read-only ke katalog PostgreSQL (`npx supabase db query --remote --read-only`) dan test API.

- RLS aktif pada keempat tabel aplikasi: `profiles`, `facilities`, `reservations`, `notifications`.
- Hak tulis role `authenticated` hanya pada kolom `facilities.*` (dibatasi policy admin) dan `profiles.full_name` (baris milik sendiri). `reservations` dan `notifications` tidak memiliki grant INSERT/UPDATE/DELETE untuk klien; perubahan hanya lewat RPC.
- Semua RPC `SECURITY DEFINER` memakai `search_path = ''`. RPC mutasi tidak dapat dieksekusi `anon`; hanya `get_facility_availability` (tanpa data pemesan) yang terbuka untuk `anon`.
- Route admin dijaga server-side (`RoleGate` → `requireRole`) dan oleh RLS; proxy hanya redirect optimistis.
- `SUPABASE_SERVICE_ROLE_KEY` tidak dipakai di kode mana pun dan tidak ada di bundle `.next/static`. Variabel publik hanya `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- `.env.local` dan `.env.test.local` diabaikan Git (`.gitignore`). `.env.example` berisi placeholder; nilai asli project dev yang sempat tertulis di sana diganti placeholder pada Fase 7.
- Input divalidasi di Server Action (pesan Bahasa Indonesia) dan diulang di database (constraint, exclusion constraint, RPC).

## 4. UI QA

- Halaman publik (`/`, `/facilities`, detail fasilitas, detail tidak ditemukan, `/login`, `/register`) pada lebar 375 px: tidak ada horizontal overflow, tidak ada link `#`/tanpa `href`.
- Link internal pada halaman publik, user, dan admin utama tidak ada yang 4xx/5xx (`tests/auth/links.test.ts`).
- Badge status memakai satu komponen (`ReservationStatusBadge`, `FacilityStatusBadge`) dengan label/tone dari `lib/reservation-status.ts`.
- Aksi penting memakai dialog konfirmasi: batal reservasi, approve/reject, nonaktifkan/aktifkan fasilitas, hapus fasilitas.
- Tidak ada placeholder fase tersisa (`PhasePlaceholder` dihapus); semua angka dashboard berasal dari database.
- Bug yang diperbaiki selama QA Fase 6: ukuran angka StatCard hilang karena `cn()`; error dev `Date.now()` saat App Shell prerender (lihat `IMPLEMENTATION_LOG.md`).

## 5. Keterbatasan yang diketahui

- Hanya role `user` dan `admin`; tanpa pembayaran, notifikasi email/WhatsApp, reservasi berulang, QR check-in, atau aplikasi mobile (di luar scope MVP).
- Tanpa jam operasional atau batas hari pemesanan; pilihan jam per 30 menit (keputusan D3).
- Notifikasi bersifat in-app dan diperbarui saat halaman dimuat/aksi dilakukan (tanpa realtime push).
- Riwayat reservasi tidak dapat dihapus lewat aplikasi; data uji otomatis dibersihkan dengan `supabase/snippets/cleanup-test-data.sql` hanya atas persetujuan pemilik proyek.
- `npm run test:rls` dan `npm run test:auth` membutuhkan jaringan ke Supabase dev project dan akun uji; `test:auth` juga membutuhkan dev server yang sedang berjalan.
