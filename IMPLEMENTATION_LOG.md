# Reservio — Implementation Log

Catatan keputusan implementasi, asumsi, dan blocker. Dokumen acuan: `AGENTS.md`, `prd.md`, `docs/system-design.md`, `docs/local-development.md`, `project-brief.md`.

---

## Fase 0 — Repository Audit (2026-11-27)

**Status:** selesai (quality gate lulus).

### Kondisi awal repository

- Hanya berisi dokumentasi (`AGENTS.md`, `prd.md`, `project-brief.md`, `system-design.md`, `local-development.md`) dan folder `design/`.
- Belum ada `package.json`, kode aplikasi, migration, `.env*`, `.gitignore`, maupun repository Git.
- Toolchain terpasang: Node.js v22.20.0, npm 10.9.3.
- Supabase development project belum dikonfigurasi (belum ada kredensial).

### Lokasi referensi desain

- Mockup: `design/stitch_reservio_facility_booking_system/<screen>/{code.html,screen.png}` (18 layar; `reservio_daftar_akun` hanya memiliki `code.html`).
- Design tokens: `design/stitch_reservio_facility_booking_system/reservio_clean_workspace/DESIGN.md`.
- Logo: `design/reservio-logo.svg`, `design/reservio-mark.svg`.

### Pemetaan mockup → route

| Mockup | Route |
|---|---|
| `reservio_landing_page_publik` | `/` |
| `reservio_masuk` | `/login` |
| `reservio_daftar_akun` | `/register` |
| `reservio_jelajahi_fasilitas` | `/facilities` |
| `reservio_detail_fasilitas_ruang_rapat_01` | `/facilities/[id]` |
| `reservio_dashboard_pengguna_ringkasan` | `/dashboard` |
| `reservio_reservasi_saya` | `/dashboard/reservations` |
| `reservio_buat_reservasi` | `/dashboard/reservations/new` |
| `reservio_detail_reservasi_rsv_00024_1` | `/dashboard/reservations/[id]` |
| `reservio_notifikasi` | `/dashboard/notifications` |
| `reservio_profil_saya` | `/dashboard/profile` |
| `reservio_admin_dashboard_ringkasan` | `/admin` |
| `reservio_kelola_fasilitas` | `/admin/facilities` |
| `reservio_tambah_fasilitas` | `/admin/facilities/new` |
| `reservio_edit_fasilitas` | `/admin/facilities/[id]/edit` |
| `reservio_reservasi` | `/admin/reservations` |
| `reservio_detail_reservasi_rsv_00024_admin` | `/admin/reservations/[id]` |
| `reservio_notifikasi_admin` | `/admin/notifications` |

### Keputusan pemilik proyek (disetujui 2026-11-27)

| ID | Keputusan | Alasan |
|---|---|---|
| D1 | Warna primary tunggal `#2563EB` (token PRD) untuk semua fill/teks utama. Nilai `#004ac6` dari mockup tidak dipakai. Satu-satunya tint tambahan yang diizinkan: brand-subtle `#EFF6FF` untuk permukaan bernuansa biru. Satu set nama token untuk seluruh aplikasi. | Mockup memakai dua sistem token yang tidak konsisten; PRD adalah acuan token. |
| D2 | Ikon memakai Lucide (padanan terdekat untuk setiap Material Symbol di mockup). | Stack PRD menetapkan Lucide. |
| D3 | Elemen mockup di luar scope/skema MVP **tidak** diimplementasikan: kategori/jenis ruangan, jam operasional, batas maksimum hari pemesanan, minimal 20 karakter tujuan, domain email institusi, checkbox ketentuan, "Lupa sandi"/"Ingat saya", NIM/NIP/departemen/telepon, riwayat pelanggaran, fasilitas tambahan, galeri multi-foto, klaim SSO/email/real-time, notifikasi "fasilitas baru dipublikasikan", toggle simulasi ("Mode Baru", "Simulasi Error", "Komponen Simulasi"). | Tidak ada di PRD/skema; menambahkannya berarti perubahan scope. |
| D4 | `system-design.md` dan `local-development.md` dipindah ke `docs/`; repository Git diinisialisasi. | Menyesuaikan seluruh referensi dokumen ke `docs/...`. |
| D5 | Detail reservasi user memakai varian `_1`. Status aktif sidebar (user & admin) memakai fill biru solid dengan ikon di setiap item. Navbar publik memiliki varian saat login (tombol ke dashboard menggantikan "Masuk"). Breadcrumb mengikuti route sebenarnya. | Menyatukan inkonsistensi antar mockup. |
| D6 | Konfirmasi email Supabase **dinonaktifkan** pada Supabase development project; registrasi langsung membuat session. | Tidak ada integrasi email pada MVP; demo lokal lebih sederhana. |
| D7 | Migration diterapkan dengan Supabase CLI (`supabase db push`) sebagai devDependency; SQL Editor Supabase sebagai fallback manual dengan urutan file yang sama. | Reproducible dan terdokumentasi. |

### Keputusan teknis turunan

- Kode tampilan reservasi/fasilitas (mis. `RSV-…`) diturunkan dari UUID (potongan pendek, huruf kapital) tanpa perubahan skema.
- "Riwayat Status" pada detail reservasi hanya dibangun dari `created_at`, `updated_at`, dan status saat ini (tidak ada tabel histori).
- Teks informatif statis di mockup (estimasi persetujuan, kontak pengelola) boleh dipertahankan hanya sebagai copy statis yang tidak mengklaim fitur backend.
- Status label UI: `pending` → Menunggu Persetujuan, `approved` → Disetujui, `rejected` → Ditolak, `cancelled` → Dibatalkan; facility `active` → Aktif, `inactive` → Tidak Aktif.
- Test framework: Vitest untuk unit test; RLS/RPC diuji via supabase-js terhadap Supabase development project dengan akun user dan admin terpisah.

### Referensi desain yang belum tersedia (diturunkan dari design system)

Screenshot halaman registrasi, layout mobile/tablet, dialog konfirmasi, toast, skeleton loading, halaman 404/error/unauthorized, state sukses pengajuan reservasi, dan daftar slot terpakai pada detail fasilitas. Semua dibangun dari token dan komponen yang sama.

### Blocker

- Kredensial Supabase development project belum tersedia. Pemilik proyek mengisi `.env.local` sendiri (jangan dikirim lewat chat). Memblokir Fase 2 ke atas; Fase 1 tidak terblokir.

### File dibuat/diubah pada Fase 0

- Dibuat: `.gitignore`, `.env.example`, `IMPLEMENTATION_LOG.md`.
- Dipindah: `system-design.md` → `docs/system-design.md`, `local-development.md` → `docs/local-development.md`.
- Diubah: `docs/local-development.md` (keputusan D6/D7), `project-brief.md` (checklist Fase 0).
- Tidak ada perubahan skema database. Tidak ada secret yang ditulis.

---

## Fase 1 — Project Foundation & UI Shell (selesai 2026-11-27)

### Stack terpasang

| Paket | Versi |
|---|---|
| next / eslint-config-next | 16.4.6 (App Router, Turbopack, `cacheComponents`, `partialPrefetching`) |
| react / react-dom | 19.3.0 |
| tailwindcss / @tailwindcss/turbopack | 4.3.3 (token via `@theme inline` di `app/globals.css`) |
| shadcn (CLI + `shadcn/tailwind.css`) | 4.23.1, style `radix-nova`, primitives `radix-ui` |
| lucide-react | ikon (D2) |
| sonner | toast |
| vitest | 5.1.2 (memerlukan `@types/node` ^22) |

Script: `dev`, `build`, `start`, `lint`, `typecheck` (`next typegen && tsc --noEmit`), `test` (`vitest run`), `test:watch`.

### Keputusan implementasi

- Hanya tema terang; mockup tidak mendefinisikan dark mode. `next-themes` dihapus dan `sonner.tsx` memakai `theme="light"`.
- Utility `cn` memakai paket resmi `cn` (bawaan shadcn v4), bukan clsx + tailwind-merge.
- Token PRD/DESIGN.md dipetakan ke variabel shadcn (`--primary #2563eb`, `--secondary/--accent #eff6ff`, `--border #e5e7eb`, dst.) plus token tambahan `success`, `warning`, `danger`, `neutral`, `brand-subtle`. Skala teks khusus: `text-display`, `text-headline-{lg,lg-mobile,md,sm}`, `text-body-sm`, `text-label-sm`; bayangan `shadow-card`.
- Komponen shadcn disesuaikan ke ukuran mockup (input/select `h-11`, button default `h-10`, card `rounded-xl shadow-card`).
- Komponen klien yang memakai `usePathname` (nav publik, sidebar, breadcrumb) dibungkus `<Suspense>` dengan fallback statis bernama (named export), karena Cache Components menangguhkan `usePathname` pada route dinamis dan properti statis pada komponen klien tidak terlihat melewati batas server/klien.
- Breadcrumb mobile hanya menampilkan halaman aktif; ancestor dan separator muncul mulai `sm`.
- Shell user/admin hanya menampilkan label role; tidak ada data pengguna palsu dan tidak ada tombol logout mati. Guard server-side ditambahkan pada Fase 3 (komentar di layout).
- Halaman fitur memakai `PhasePlaceholder` ("Halaman dalam pengembangan … tersedia pada Fase N") sehingga tidak ada halaman yang mengklaim backend sudah bekerja.
- `next dev` menambahkan blok `nextjs-agent-rules` ke `AGENTS.md`; blok sudah ditambahkan sebelumnya agar tree tetap bersih.
- Landing tidak memakai hero image karena gambar mockup berupa URL remote, bukan aset lokal.

### File utama

- Konfigurasi: `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `components.json`, `vitest.config.mts`, `.claude/launch.json`.
- Styling/brand: `app/globals.css`, `app/layout.tsx`, `app/icon.svg`, `public/brand/*`, `components/brand/logo.tsx`.
- UI: `components/ui/*` (alert-dialog, avatar, badge, button, card, checkbox, dialog, dropdown-menu, input, label, radio-group, select, separator, sheet, skeleton, sonner, textarea, tooltip).
- Shared: `components/shared/{status-badge,page-header,empty-state,info-callout,stat-card,phase-placeholder,page-skeleton}.tsx`.
- Layout: `components/layout/{public-navbar,public-nav-links,public-footer,app-shell,app-sidebar,app-sidebar-nav,app-mobile-nav,app-breadcrumbs}.tsx`.
- Lib + test: `lib/{utils,navigation,reservation-status}.ts`, `lib/{navigation,reservation-status}.test.ts`.
- Route: `app/(public)/…`, `app/(auth)/{login,register}`, `app/(user)/dashboard/…`, `app/admin/…`, `app/not-found.tsx`, `app/error.tsx`, `loading.tsx` (dashboard, admin).

### Hasil validasi

- `npm run lint` — lulus.
- `npm run typecheck` — lulus.
- `npm test` — 2 file, 11 test lulus.
- `npm run build` — sukses, 21 route (static; detail/edit dinamis sebagai partial prerender).
- Browser (localhost dev): landing, katalog, login, dashboard user/admin, route dinamis, 404, drawer mobile diperiksa pada desktop dan 375×812; tidak ada error konsol selain 404 yang disengaja.

### Blocker untuk Fase 2

- `.env.local` belum berisi kredensial Supabase development project (diisi pemilik proyek).
- Konfirmasi email harus dinonaktifkan di Supabase development project (D6).

---

## Fase 2 — Supabase, Database Schema & RLS (selesai 2026-11-28)

### Paket dan konfigurasi

- `@supabase/supabase-js` 2.119.2, `@supabase/ssr` 0.12.7, `server-only`; devDependency `supabase` (CLI) 3.4.0.
- `supabase init` membuat `supabase/config.jsonc` (konfigurasi stack lokal CLI; tidak dipakai, tidak ada Docker). CLI v3 default ke stack lokal, sehingga semua perintah memakai `--remote` (`npm run db:push`, `npm run db:types`).
- `.env.local`: `NEXT_PUBLIC_SUPABASE_URL` semula berisi `/rest/v1/`; dipotong menjadi base URL (nilai lain tidak diubah).
- `.env.test.local` (gitignored): `RESERVIO_TEST_PASSWORD` acak untuk akun uji RLS.

### Migration (`supabase/migrations/`)

| File | Isi |
|---|---|
| `20261127000100_core_schema.sql` | `btree_gist`; `set_updated_at()`; tabel `profiles`, `facilities`, `reservations`, `notifications` dengan PK UUID, FK, CHECK (role, status, kapasitas/peserta > 0, `start_time < end_time`, teks tidak kosong), default, trigger `updated_at`; exclusion constraint `reservations_no_overlap`; indeks PRD §8.5 + indeks `notifications(reservation_id)` |
| `20261127000200_auth_profiles.sql` | Trigger `handle_new_user` (role selalu `user`), sinkronisasi email Auth → profile, `is_admin()` |
| `20261127000300_rls_policies.sql` | RLS aktif di 4 tabel, grant default dicabut, grant minimum per kolom, policy sesuai system-design §8 |

Seed: `supabase/seed.sql` — 6 fasilitas demo (5 aktif, 1 nonaktif), idempoten. Snippet: `supabase/snippets/promote-dev-admin.sql`, `supabase/snippets/verify-constraints.sql`.

### Keputusan implementasi

- **Anti-overlap berlapis:** selain RPC `create_reservation` (Fase 5), database punya exclusion constraint GiST pada `(facility_id, tsrange(date+start, date+end, '[)'))` untuk status `pending`/`approved`. PRD §4.2 mengizinkan constraint ekuivalen; RPC tetap wajib memeriksa dan memetakan SQLSTATE `23P01` ke pesan konflik.
- **Pembatasan kolom lewat grant**, bukan hanya RLS: user hanya `UPDATE (full_name)` pada profile; reservasi/notifikasi tanpa grant tulis sama sekali.
- **FK final:** reservasi → profile/fasilitas `RESTRICT` (histori aman), notifikasi → profile `CASCADE`, notifikasi → reservasi `SET NULL`.
- **Cakupan fase:** RPC `create_reservation`, `review_reservation`, `cancel_reservation` dibuat di Fase 5 dan `mark_notification_read` di Fase 6 sesuai project brief. Karena itu uji baca lintas-user pada reservasi/notifikasi saat ini memverifikasi penolakan tulis langsung dan filter kepemilikan pada data kosong; uji dengan data nyata menyusul di Fase 5/6.
- **Storage** bucket `facility-images` ditunda ke Fase 4 (dibuat hanya jika upload foto diimplementasikan, PRD §8.6).
- **Tipe DB:** `types/database.ts` hasil `supabase gen types` dari project remote; alias aplikasi di `types/models.ts` agar regenerasi aman.
- **Akun admin** hanya lewat SQL (`promote-dev-admin.sql`). Akun uji `rls-admin@reservio.test` sudah dipromosikan melalui `npx supabase db query --remote`.

### Supabase client

- `lib/supabase/env.ts` — validasi env publik (pesan error berbahasa Indonesia).
- `lib/supabase/client.ts` — `createBrowserClient<Database>`.
- `lib/supabase/server.ts` — `createServerClient<Database>` dengan `getAll`/`setAll` atas `await cookies()`, `server-only`. Refresh session lewat `proxy.ts` dibuat di Fase 3.

### Hasil validasi

- `npx supabase migration list --remote`: 3/3 migration tercatat di remote.
- `npm run test:rls`: 21/21 lulus (profiles, `is_admin`, facilities, reservations, notifications; anon, user A, user B, admin).
- `verify-constraints.sql` via `db query --remote`: 14/14 lulus (CHECK waktu/peserta/status/role/kapasitas, FK, anti-overlap pending, bersebelahan boleh, cancelled tidak memblokir, RESTRICT fasilitas, SET NULL notifikasi). Tidak ada data uji tersisa.
- `npm run lint`, `npm run typecheck`, `npm test` (11), `npm run build` — lulus.
- Pemindaian: tidak ada service-role key di repository maupun `.next/static`.
- `supabase db advisors --remote`: (1) `is_admin()` dapat dieksekusi `authenticated` — disengaja, dibutuhkan policy; (2) leaked password protection nonaktif — pengaturan Auth Dashboard, opsional untuk dev.

### Sisa dan catatan

- Supabase CLI melabeli project sebagai environment `production` (label default branch Supabase). Project ini tetap project development khusus Reservio.
- Akun uji RLS dan profile-nya tersimpan di project dev (3 akun `@reservio.test`).

---

## Fase 3 — Authentication & Role Authorization (selesai 2026-11-28)

### File utama

- Proxy: `proxy.ts`, `lib/supabase/proxy.ts` (refresh sesi via `getClaims`, redirect optimistis termasuk cek role dari `profiles`).
- Sesi/DAL: `lib/auth/session.ts` (`getSession` per request via React `cache`, `getOptionalProfile`, `requireRole`), `lib/auth/redirects.ts` (`isAppRole`, `homeForRole`, `safeNextPath`, `postLoginPath`), `lib/auth/errors.ts` (pesan error Auth berbahasa Indonesia).
- Server Action: `lib/auth/actions.ts` (`login`, `register`, `logout`); validasi `lib/validations/auth.ts`.
- Route Handler: `app/auth/signout/route.ts` (mengakhiri sesi akun tanpa profile / role tidak dikenal).
- UI: `components/auth/{auth-card,form-field,password-input,submit-button,login-form,register-form,auth-flash-toast}.tsx`; `app/(auth)/{layout,login/page,register/page}.tsx`.
- Shell: `components/layout/{role-gate,account-menu,logout-button}.tsx`; `app-shell.tsx`, `app-sidebar.tsx`, `public-navbar.tsx` membaca sesi di balik `<Suspense>`; layout `/dashboard` dan `/admin` dibungkus `RoleGate`.
- Test: `lib/auth/redirects.test.ts`, `lib/validations/auth.test.ts`, `tests/auth/guards.test.ts` (`npm run test:auth`).

### Keputusan implementasi

- Tiga lapis proteksi (docs/system-design.md §9.1): proxy optimistis (307 sebelum HTML dikirim), `RoleGate` otoritatif di server (`auth.getUser()` + profile), dan RLS.
- Sesi dibaca hanya di dalam `<Suspense>` (aturan Cache Components); shell statis tetap diprerender.
- Registrasi langsung membuat sesi (D6) lalu ke `/dashboard?auth=registered`; field `role` dari browser tidak pernah dibaca, trigger DB selalu membuat role `user`.
- Validasi form: nama 3–100 karakter, email valid ≤150, kata sandi 8–72 karakter, konfirmasi harus sama (mengikuti mockup daftar akun). Elemen mockup di luar scope tetap tidak dibuat (D3).
- `next` hanya menerima path relatif same-origin dan area yang boleh dibuka role tersebut (cegah open redirect).
- Logout lewat Server Action (POST). `/auth/signout` (GET) hanya dipakai jalur error profile/role; risikonya terbatas pada logout paksa.
- Akun admin demo: daftar seperti user biasa, lalu `supabase/snippets/promote-dev-admin.sql` (README langkah 5).

### Hasil validasi

- `npm test` 31 lulus; `npm run test:rls` 21 lulus; `npm run test:auth` 12 lulus (anon → `/login?next=…`, cookie rusak → `reason=expired`, user ditolak dari `/admin`, admin dialihkan dari `/dashboard`, `/login` saat sudah login → dashboard, navbar varian login).
- `npm run lint`, `npm run typecheck`, `npm run build` lulus; tidak ada service-role key di `.next/static`.
- Browser: halaman login/register desktop dan mobile, validasi server pada form kosong, pesan sesi kedaluwarsa; tidak ada error konsol.
- Verifikasi manual pemilik proyek (2026-11-28): register → dashboard, logout, login salah/benar, user ditolak dari `/admin`, admin demo dipromosikan lalu login ke `/admin` — semua lancar.

---

## Fase 4 — Facility Management & Facility Catalog (selesai 2026-11-28)

### File utama

- Migration: `supabase/migrations/20261128000100_facility_images_storage.sql` (bucket `facility-images` dan policy admin-only; sudah di-push ke dev project).
- Konfigurasi: `next.config.ts` (`images.remotePatterns` untuk URL publik bucket; `experimental.serverActions.bodySizeLimit: "6mb"` untuk foto 5 MB).
- Validasi: `lib/validations/facility.ts` (nama ≤150, lokasi ≤255, kapasitas bilangan bulat 1–10.000, deskripsi ≤500, status `active|inactive`, foto ≤5 MB dengan deteksi signature PNG/JPEG/WebP, pola `ilike` aman untuk pencarian).
- Data: `lib/facilities/queries.ts` (statistik, daftar admin + filter + paginasi, katalog aktif, fasilitas pilihan, detail, hitung riwayat reservasi), `lib/facilities/storage.ts` (path objek dan URL publik).
- Server Action: `lib/facilities/actions.ts` (`createFacility`, `updateFacility`, `setFacilityStatus`, `deleteFacility`); setiap action memeriksa role admin di server, lalu RLS/Storage policy menegakkannya lagi.
- UI admin: `app/admin/facilities/page.tsx` (kartu statistik, cari, filter status, tabel desktop + kartu mobile, paginasi, menu aktif/nonaktif/hapus), `new/page.tsx`, `[id]/edit/page.tsx` (+ zona hapus dan `not-found.tsx`); komponen `components/facilities/{facility-form,facility-admin-actions,facility-thumb}.tsx`, `components/shared/pagination-nav.tsx`.
- UI publik: `app/(public)/facilities/page.tsx` (katalog aktif + cari + paginasi), `[id]/page.tsx` (detail + CTA sesuai sesi) + `not-found.tsx`, landing memakai `listFeaturedFacilities`; komponen `components/facilities/facility-card.tsx`.
- Toast: `components/auth/auth-flash-toast.tsx` kini juga menangani `?flash=created|updated|deleted`.
- Test: `lib/validations/facility.test.ts`, `lib/facilities/storage.test.ts`, `tests/rls/storage.test.ts`, `tests/auth/facilities.test.ts`.

### Keputusan implementasi

- Tidak memakai `'use cache'` untuk katalog: data dibaca dinamis di balik `<Suspense>` sehingga perubahan admin langsung terlihat tanpa invalidasi tag. Toggle/hapus dari tabel memakai `refresh()`; create/update memakai `redirect`.
- Foto diunggah lewat Server Action dengan sesi admin (bukan service-role). URL publik disimpan di `image_url`; objek lama dihapus best effort saat diganti/dihapus.
- Hapus hanya bila fasilitas tanpa riwayat reservasi (cek jumlah + FK `RESTRICT` 23503 sebagai pengaman race). Fasilitas dengan riwayat diarahkan untuk dinonaktifkan.
- Detail publik hanya untuk fasilitas `active`, termasuk saat dibuka admin; id bukan UUID langsung `notFound()`.
- CTA detail: pengunjung → `/login?next=/dashboard/reservations/new?facility=<id>`; user → formulir reservasi (Fase 5); admin → tombol edit (admin tidak mengajukan reservasi).
- Elemen mockup di luar scope tetap tidak dibuat (D3): kategori ruangan, galeri multi-foto, cek ketersediaan di halaman detail (Fase 5), sort katalog.

### Hasil validasi

- `npm test` 48 lulus; `npm run test:rls` 25 lulus (21 lama + 4 Storage: anon/user tidak dapat upload, admin upload → URL publik 200 → hapus, user tidak dapat hapus/list, SVG ditolak bucket); `npm run test:auth` 23 lulus (12 lama + 11 halaman fasilitas: katalog menyembunyikan nonaktif, empty state, detail/CTA, not found untuk id rusak/tidak ada/nonaktif, tabel+filter admin, form tambah/edit, user dialihkan dari halaman admin).
- `npm run lint`, `npm run typecheck`, `npm run build` lulus.
- Browser: katalog dan pencarian tampil benar. Browser pane tersembunyi sehingga konten streaming tidak selalu diterapkan; isi halaman diverifikasi lewat HTML server di `test:auth`.

### Belum diverifikasi / sisa gate

- Alur UI admin end-to-end (tambah dengan foto, edit, ganti/hapus foto, aktif/nonaktif, hapus) menunggu verifikasi manual pemilik proyek. Agent tidak login ke browser karena pembacaan password akun uji ditolak oleh pengaturan izin.
- Responsif desktop/mobile katalog dan detail belum dicek visual.
- "Fasilitas inactive tidak dapat dipesan" baru sebagian: disembunyikan dari katalog/detail; penolakan di RPC `create_reservation` termasuk Fase 5.

### Verifikasi manual (2026-11-28)

- Pemilik proyek menguji di localhost sebagai admin: tambah fasilitas dengan foto, edit, ganti/hapus foto, nonaktif/aktifkan (hilang/muncul di katalog), hapus, serta katalog dan detail di layar mobile — semua lancar. Gate Fase 4 ditandai lulus.
- Penolakan booking fasilitas nonaktif di `create_reservation` dibawa sebagai syarat wajib Fase 5.

---

## Fase 5 — Reservation Core & Conflict Prevention (selesai 2026-11-28)

### File utama

- Migration: `supabase/migrations/20261128000200_reservation_operations.sql` (`create_reservation`, `review_reservation`, `cancel_reservation`, `get_facility_availability`; sudah di-push ke dev project). `types/database.ts` diregenerasi.
- Helper: `lib/reservations/format.ts` (waktu Asia/Jakarta, opsi jam 30 menit, overlap `[start, end)`, format tanggal/durasi, kode `RSV-XXXXXXXX`), `lib/validations/reservation.ts` (validasi form + pemetaan kode error RPC).
- Data: `lib/reservations/queries.ts` (daftar/detail milik user, daftar/detail admin dengan pemohon, hitungan per status, fasilitas yang dapat dipesan, availability).
- Server Action: `lib/reservations/actions.ts` (`createReservation`, `cancelReservation`, `reviewReservation`, `checkAvailability`).
- UI user: `app/(user)/dashboard/reservations/{page,new/page,[id]/page,[id]/not-found}.tsx`; komponen `components/reservations/{reservation-form,status-tabs,reservation-details,reservation-actions}.tsx`.
- UI admin: `app/admin/reservations/{page,[id]/page,[id]/not-found}.tsx` (statistik, tab status, filter tanggal, panel keputusan dengan catatan dan dialog konfirmasi).
- Test: `lib/validations/reservation.test.ts`, `tests/rls/reservations.test.ts`, `tests/auth/reservations.test.ts`. Snippet `supabase/snippets/cleanup-test-data.sql`.

### Keputusan implementasi

- Semua aturan bisnis ada di RPC (`SECURITY DEFINER`, `search_path = ''`): lock `facilities ... FOR UPDATE`, validasi, cek overlap `pending`/`approved`, insert `pending` dengan `user_id = auth.uid()`, notifikasi user + setiap admin, dalam satu transaksi. Exclusion constraint tetap pengaman terakhir (`23P01` → `slot_conflict`).
- Admin tidak dapat mengajukan reservasi (matriks akses system-design §2.2); dicek di RPC dan Server Action.
- Tambahan yang konsisten dengan "tidak di masa lalu": jam mulai yang sudah lewat pada hari ini (WIB) ditolak. Tujuan wajib 10–500 karakter; catatan admin ≤500 karakter. Pilihan jam per 30 menit (00:00–23:30), tanpa jam operasional/batas hari pemesanan (D3).
- Availability di form bersifat informatif (RPC tanpa data pemesan); tombol kirim dinonaktifkan bila tampak bentrok, tetapi RPC selalu memeriksa ulang.
- Pembatalan oleh non-pemilik dijawab `reservation_not_found` agar tidak membocorkan keberadaan reservasi.
- Detail reservasi memakai kode tampilan `RSV-` + 8 karakter UUID; elemen mockup di luar data MVP (NIM, unit, kontak, perlengkapan tambahan, estimasi persetujuan) tidak dibuat (D3).

### Hasil validasi

- `npm test` 59 lulus; `npm run test:rls` 38 lulus (13 baru untuk RPC: pending + notifikasi, overlap pending/approved, batas bersebelahan, rejected/cancelled melepas slot, tanggal lampau, jam terbalik/sama, kapasitas, peserta 0, tujuan, fasilitas nonaktif/tidak ada, admin/anon tidak dapat membuat, user tidak dapat review, review status final ditolak, approve fasilitas nonaktif ditolak, pembatalan oleh user lain/admin ditolak, update status langsung ditolak, 3×3 request bersamaan → tepat satu berhasil, availability tanpa data pemesan); `npm run test:auth` 28 lulus (5 baru untuk halaman reservasi).
- `npm run lint`, `npm run typecheck`, `npm run build` lulus.

### Catatan data uji

- `npm run test:rls` membuat reservasi pada fasilitas `[Uji Otomatis] Ruang Reservasi` / `Ruang Nonaktif` (dinonaktifkan setelah test) beserta notifikasinya, termasuk notifikasi "Permintaan reservasi baru" ke setiap admin. Riwayat reservasi tidak dapat dihapus lewat API; `supabase/snippets/cleanup-test-data.sql` menghapusnya bila pemilik proyek menyetujui.

### Verifikasi manual (2026-11-28)

- Pemilik proyek menguji alur UI di localhost: user mengajukan reservasi, konflik jadwal ditolak, admin menyetujui/menolak, user melihat hasil, pembatalan pending, dan tampilan mobile — semua lancar. Gate Fase 5 ditandai lulus.

## Fase 6 — Dashboard, History & In-App Notifications (selesai 2026-11-28)

### File utama

- Migration: `supabase/migrations/20261128000300_notification_operations.sql` (`mark_notification_read`, `mark_all_notifications_read`; sudah di-push ke dev project). `types/database.ts` diregenerasi.
- Data: `lib/reservations/queries.ts` (hitungan per status lewat HEAD count, `getUserDashboard`, `getAdminDashboard`), `lib/notifications/{queries,actions,format}.ts`.
- UI: `app/(user)/dashboard/page.tsx`, `app/admin/page.tsx`, `app/(user)/dashboard/notifications/page.tsx`, `app/admin/notifications/page.tsx`, `app/(user)/dashboard/profile/page.tsx`; komponen `components/notifications/{notification-bell,notification-item,notification-inbox}.tsx`, `components/profile/profile-form.tsx`; badge belum dibaca di `components/layout/{app-shell,app-sidebar,app-sidebar-nav}.tsx`.
- Profil: `lib/profile/actions.ts`, `lib/validations/profile.ts` (hanya `full_name`, 3–100 karakter; email dan peran hanya-baca).
- Test: `lib/notifications/format.test.ts`, `lib/validations/profile.test.ts`, `lib/utils.test.ts`, `tests/rls/notifications.test.ts`, `tests/auth/dashboard.test.ts`.

### Keputusan implementasi

- Tandai dibaca hanya lewat RPC milik `auth.uid()`; tabel tetap tanpa grant `UPDATE`. Ditambah `mark_all_notifications_read` untuk tombol "Tandai semua dibaca" (ekuivalen server-side, tidak memperluas hak akses).
- Klik notifikasi menandai dibaca lalu membuka detail reservasi sesuai role. Waktu relatif ("5 menit yang lalu") s.d. 7 hari, lalu tanggal absolut WIB.
- Dashboard user: sapaan, 4 kartu status, 5 reservasi terbaru, CTA "Buat Reservasi", pintasan Jelajahi Ruangan/Notifikasi/Riwayat. Dashboard admin: Fasilitas Aktif, Total, Menunggu, Disetujui, callout antrean pending, 5 permintaan terbaru, dan distribusi status sederhana (bar CSS, tanpa library chart).
- Hitungan status diganti dari "ambil semua baris lalu hitung" menjadi HEAD count per status, sehingga angka tetap tepat di atas batas baris PostgREST (juga dipakai halaman reservasi Fase 5).
- Profil: hanya nama yang dapat diubah (sesuai grant kolom `full_name`); tanpa NIM/departemen/SSO (D3).
- Perbaikan yang ditemukan saat pengujian:
  - `cn()` (tailwind-merge) menghapus `text-display` bila digabung dengan warna teks, sehingga angka StatCard tampil tanpa ukuran display sejak Fase 4. `lib/utils.ts` kini mendaftarkan skala tipografi kustom sebagai `font-size`.
  - Dev server mencatat error "`Date.now()` while prerendering" di hampir semua route sejak Fase 3: dengan `partialPrefetching`, cookies tersedia saat menyusun App Shell, tetapi supabase-js membandingkan `Date.now()` dengan masa berlaku token. `lib/supabase/server.ts` kini memanggil `await connection()` sehingga data sesi selalu dibaca saat request. Empat halaman detail/form yang membaca data di level page mendapat `loading.tsx` sebagai batas Suspense. Log dev server bersih setelah perubahan ini.

### Hasil validasi

- `npm test` 67 lulus; `npm run test:rls` 44 lulus (6 baru: isi dan penerima notifikasi pengajuan dan penolakan, mark-read oleh user lain/admin/anon ditolak, salinan admin tidak ikut berubah, id acak ditolak, mark-all hanya milik pemanggil, hitungan HEAD = record terlihat); `npm run test:auth` 36 lulus (8 baru: angka dashboard user/admin = database, user lain tidak melihat reservasi, user dialihkan dari `/admin`, badge = jumlah belum dibaca, inbox per penerima, filter belum dibaca, profil hanya-baca untuk email/peran).
- `npm run lint`, `npm run typecheck`, `npm run build` lulus.

### Verifikasi manual (2026-11-28)

- Pemilik proyek menguji dashboard user/admin, notifikasi (klik, tandai dibaca, tandai semua, badge), edit profil, dan tampilan mobile di localhost — semua lancar. Gate Fase 6 ditandai lulus.

## Fase 7 — QA, Responsive Polish, Documentation & Local Demo Readiness (selesai 2026-11-28)

### Pekerjaan

- Traceability TC-01..TC-26 ke test otomatis: `docs/qa-report.md` §2. Tambahan test: `tests/rls/login.test.ts` (TC-03, TC-04) dan `tests/auth/links.test.ts` (tidak ada link internal rusak di halaman user/admin).
- Audit keamanan read-only ke katalog database (`supabase db query --remote --read-only`): RLS aktif di 4 tabel, grant tulis klien hanya `facilities` (policy admin) dan `profiles.full_name`, RPC `SECURITY DEFINER` dengan `search_path = ''`, RPC mutasi tidak terbuka untuk `anon`. Tidak ada service-role key di kode maupun bundle.
- `.env.example` sempat berisi URL dan anon key asli project dev (URL juga salah format dengan `/rest/v1/`); diganti placeholder karena file ini akan di-commit. `.env.local` dan `.env.test.local` terverifikasi di-ignore Git.
- UI QA halaman publik di 375 px (tanpa overflow, tanpa link mati). Halaman login-only sudah diuji manual oleh pemilik proyek di Fase 4–6.
- Komponen `PhasePlaceholder` dihapus (tidak dipakai lagi).
- Test `tests/auth/reservations.test.ts` memilih reservasi dengan urutan yang sama seperti halaman daftar; sebelumnya bisa gagal saat data uji menumpuk di luar halaman 1.
- README: fitur MVP, akun/skenario demo, keterbatasan. `docs/local-development.md` §7: persiapan demo; §8 Definition of Done dicentang.

### Hasil validasi

- `npm run lint`, `npm run typecheck`, `npm run build` lulus; `npm test` 67, `npm run test:rls` 46, `npm run test:auth` 38 lulus. Log dev server tanpa error.

### Sisa

- Gladi demo (2026-11-28): pemilik proyek menyiapkan akun User dan Admin demo (password di luar repository) dan menjalankan skenario `docs/local-development.md` §7 — semua lancar. Gate final Fase 7 ditandai lulus.
- `supabase/snippets/cleanup-test-data.sql` belum dijalankan (butuh persetujuan; operasi hapus).


## Penyempurnaan UI sebelum commit pertama (2026-11-28)

Permintaan pemilik proyek: gambar per fasilitas, animasi hover/klik yang halus, latar tidak putih polos, dan pergantian halaman dashboard yang mulus. Tidak ada perubahan scope, database, atau otorisasi.

### Perubahan

- **Gambar fasilitas.** Tujuh foto Unsplash (lisensi bebas, kredit di `public/facilities/CREDITS.md`) di `public/facilities/`. `lib/facilities/images.ts` memilih foto dari kata kunci nama fasilitas (rapat, aula, lab/komputer, diskusi, studio; selain itu foto umum). `FacilityImage` memakai `image_url` unggahan admin bila ada, lalu foto ilustrasi; placeholder ikon tidak dipakai lagi. Foto tampil di katalog, beranda, detail fasilitas, daftar fasilitas admin, dan ringkasan form reservasi (kolom `image_url` ditambahkan ke `listBookableFacilities`). Database tidak diubah.
- **Latar.** `--background` menjadi `#f3f7fd` dan utility `bg-app` menambahkan gradien radial biru tipis (dipakai App Shell, layout publik, layout auth, halaman 404). Kartu tetap putih.
- **Animasi mikro.** Tombol mengecil sedikit saat ditekan (`scale-[0.97]`); kartu fasilitas dan pintasan dashboard naik 2 px dengan bayangan biru lembut saat hover (`card-hover`); foto kartu zoom 3% saat hover; baris daftar reservasi/permintaan memakai hover `brand-subtle`; item sidebar berwarna biru saat hover dan mengecil saat diklik. Semua dimatikan bila `prefers-reduced-motion`.
- **Transisi halaman.** Konten `<main>` di App Shell dan layout publik dibungkus React `<ViewTransition default="page">` (didukung Next 16 tanpa konfigurasi). Konten lama memudar 120 ms, konten baru masuk dengan fade + geser 4 px selama 260 ms; sidebar dan header tidak ikut beranimasi. `PageSkeleton` baru muncul setelah 150 ms sehingga navigasi cepat tidak berkedip. Browser tanpa View Transitions API tetap berfungsi normal tanpa animasi.

### Hasil validasi

- `npm run lint`, `npm run typecheck`, `npm run build` lulus.
- `npm test` 70 lulus (3 baru: `lib/facilities/images.test.ts`), `npm run test:rls` 46 lulus, `npm run test:auth` 38 lulus.
- Browser (localhost:3000): kelima fasilitas aktif menampilkan foto yang sesuai; navigasi katalog ↔ detail menjalankan view transition tanpa error konsol.

### Belum diverifikasi

- Tampilan dashboard user/admin dan form reservasi setelah login (diperiksa manual oleh pemilik proyek).
