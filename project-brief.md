# PROJECT BRIEF & AGENT EXECUTION PLAN

# Reservio — Room & Facility Booking Management System

> Dokumen ini adalah panduan eksekusi teknis untuk coding agent. Baca `AGENTS.md`, `prd.md`, `docs/system-design.md`, `docs/local-development.md`, dan file ini sebelum mengubah repository. `prd.md` adalah acuan kebutuhan produk; `docs/system-design.md` adalah acuan diagram dan kontrak teknis; `docs/local-development.md` adalah acuan setup lokal; dokumen ini mengatur fase pengerjaan. Kerjakan fase secara berurutan, validasi hasil setiap fase, dan jangan melompati dependency.

---

## 1. Ringkasan Proyek

**Nama:** Reservio  
**Jenis:** Sistem informasi reservasi ruangan dan fasilitas berbasis web  
**Konteks penggunaan:** Simulasi reservasi ruang kelas, ruang rapat, laboratorium, atau fasilitas di lingkungan kampus/kantor  
**Bahasa UI:** Bahasa Indonesia  
**Zona waktu:** Asia/Jakarta (WIB)  
**Gaya UI:** Minimalis, clean, premium, Apple-inspired  
**Platform:** Responsive web application

Reservio memungkinkan pengguna melihat daftar fasilitas, memeriksa ketersediaan, dan mengajukan reservasi. Admin mengelola fasilitas serta memproses permintaan reservasi. Sistem menyimpan status, riwayat, dan notifikasi in-app.

### Tujuan MVP

Membangun aplikasi yang dapat menjalankan alur berikut secara end-to-end:

1. User membuat akun dan login.
2. User melihat fasilitas aktif dan detail fasilitas.
3. User memilih tanggal, jam, jumlah peserta, dan tujuan reservasi.
4. Sistem memvalidasi fasilitas, kapasitas, tanggal/waktu, dan konflik jadwal.
5. Reservasi tersimpan dengan status `pending`.
6. Admin melihat permintaan dan melakukan approve atau reject.
7. User melihat status terbaru dan notifikasi.

**Keberhasilan utama bukan jumlah halaman atau efek visual. Keberhasilan utama adalah alur reservasi yang benar, aman, dan konsisten.**

---

## 2. Dokumen Acuan dan Prioritas Keputusan

Baca dokumen berikut berdasarkan urutan:

1. `AGENTS.md` — instruksi wajib dan peta dokumentasi.
2. `prd.md` — sumber utama kebutuhan produk, aturan bisnis, scope, dan skema data.
3. `docs/system-design.md` — diagram sistem, alur interaksi, kontrak operasi backend, matriks RLS, dan keputusan teknis yang melengkapi PRD.
4. `docs/local-development.md` — setup runtime localhost, Supabase development, environment variables, dan skenario demo.
5. `project-brief.md` — urutan kerja, pembagian fase, output, dan quality gate.
5. Kode yang sudah ada di repository — pertahankan implementasi valid dan konvensi yang sudah digunakan selama tidak bertentangan dengan dokumen sumber.

Jika menemukan konflik:

- Jangan diam-diam memilih salah satu.
- Jelaskan konflik di laporan fase.
- Utamakan `prd.md` untuk keputusan produk, scope, dan aturan bisnis.
- Gunakan `docs/system-design.md` untuk rincian diagram dan kontrak teknis yang belum ditentukan oleh PRD.
- Gunakan `project-brief.md` untuk urutan pengerjaan dan quality gate.
- Ajukan keputusan hanya jika konflik menghalangi implementasi atau berisiko merusak data/keamanan.

Jangan menambahkan fitur di luar MVP tanpa permintaan eksplisit.

---

## 3. Scope dan Batasan

### 3.1 Role MVP

Hanya dua role:

- `user`: mencari fasilitas, mengajukan reservasi, melihat dan membatalkan reservasi pending miliknya, serta membaca notifikasinya.
- `admin`: mengelola fasilitas, melihat seluruh reservasi, memproses approval/rejection, dan melihat statistik dasar.

Jangan membuat role Facility Manager, multi-tenant, atau role tambahan.

### 3.2 Fitur MVP wajib

- Registrasi, login, logout.
- Authorization berdasarkan role.
- Katalog fasilitas dan detail fasilitas.
- CRUD fasilitas untuk admin.
- Form pembuatan reservasi.
- Availability check dan pencegahan double booking.
- Approval/rejection oleh admin.
- Pembatalan reservasi pending oleh pemiliknya.
- Riwayat reservasi user.
- Dashboard user dan admin.
- Notifikasi in-app.
- Responsive layout.

### 3.3 Di luar scope

Jangan implementasikan pembayaran, QR check-in, integrasi WhatsApp/email/SMS, push notification, recurring booking, sinkronisasi kalender eksternal, approval bertingkat, export PDF/Excel, native mobile app, maintenance scheduler, atau operating hours khusus per fasilitas.

### 3.4 Teknologi utama

Gunakan stack ini kecuali repository sudah memiliki setup sepadan yang valid atau ada alasan teknis yang jelas:

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui untuk komponen bila sesuai
- Lucide icons
- Supabase Auth
- Supabase PostgreSQL
- Supabase Storage untuk foto fasilitas bila upload diimplementasikan
- Local runtime melalui Next.js development server (`npm run dev`)

Jangan meng-upgrade major dependency atau mengganti stack tanpa alasan dan laporan.

---

## 4. Aturan Bisnis Kritis

Semua aturan berikut wajib ditegakkan di server/database. Validasi browser hanya untuk UX.

1. Registrasi publik selalu menghasilkan role `user`.
2. User harus terautentikasi untuk membuat reservasi.
3. User hanya dapat membaca reservasi dan notifikasi miliknya sendiri.
4. Tanggal reservasi tidak boleh berada di masa lalu berdasarkan `Asia/Jakarta`.
5. Jam mulai harus lebih awal daripada jam selesai.
6. Jumlah peserta harus lebih dari 0 dan tidak melebihi kapasitas fasilitas.
7. Hanya fasilitas berstatus `active` yang dapat dipesan.
8. Status awal reservasi adalah `pending`.
9. `pending` dan `approved` memblokir slot jadwal.
10. `rejected` dan `cancelled` tidak memblokir slot jadwal.
11. User hanya dapat membatalkan reservasi miliknya yang masih `pending`.
12. Admin hanya dapat approve/reject reservasi yang masih `pending`.
13. Notifikasi hanya dapat dibaca penerimanya dan dibuat melalui proses tepercaya.
14. `SUPABASE_SERVICE_ROLE_KEY` tidak boleh masuk ke browser/client bundle atau repository.

### 4.1 Rumus konflik jadwal

Dua reservasi pada fasilitas dan tanggal yang sama bertabrakan jika:

```text
new_start < existing_end AND new_end > existing_start
```

Bandingkan hanya reservasi berstatus `pending` atau `approved`.

Contoh:

- 09:00–11:00 vs 10:00–12:00: bentrok.
- 09:00–11:00 vs 11:00–12:00: tidak bentrok.
- 09:00–11:00 vs 08:00–09:00: tidak bentrok.

### 4.2 Pencegahan race condition

Jangan hanya mengecek availability di frontend lalu membuat insert biasa. Dua request bersamaan dapat lolos pada waktu yang sama.

Gunakan mekanisme atomik di PostgreSQL, misalnya RPC/transaction yang:

1. Memverifikasi identitas user dari `auth.uid()`.
2. Memverifikasi role dan input.
3. Mengunci baris fasilitas untuk serialisasi request pada fasilitas tersebut (`SELECT ... FOR UPDATE`).
4. Memastikan fasilitas aktif dan jumlah peserta sesuai kapasitas.
5. Memeriksa overlap dengan status `pending` dan `approved`.
6. Membuat reservasi `pending` hanya bila tidak ada konflik.

Jika menggunakan `SECURITY DEFINER`, tetapkan `search_path` secara eksplisit, batasi grant `EXECUTE`, validasi `auth.uid()` di dalam function, dan jangan mengandalkan parameter `user_id` dari client. Alternatif database constraint yang ekuivalen boleh digunakan jika benar-benar aman dan sudah diuji.

Saat memproses status reservasi, validasi status sebelumnya agar permintaan yang sudah diproses tidak dapat diproses ulang secara tidak sengaja.

---

## 5. Model Data MVP

Gunakan UUID untuk primary key tabel aplikasi. Supabase Auth mengelola kredensial. Jangan menyimpan password di tabel aplikasi.

Empat tabel aplikasi inti:

### 5.1 `profiles`

- `id`: UUID, PK sekaligus FK ke `auth.users.id`, on delete cascade.
- `full_name`: VARCHAR(100), NOT NULL.
- `email`: VARCHAR(150), NOT NULL, unique.
- `role`: VARCHAR(20), NOT NULL, default `user`, hanya `user` atau `admin`.
- `created_at`: TIMESTAMPTZ, default now().
- `updated_at`: TIMESTAMPTZ, default now().

Profile dibuat melalui trigger yang aman atau proses server-side. Jangan menerima role admin dari payload registrasi browser.

### 5.2 `facilities`

- `id`: UUID, PK, default `gen_random_uuid()`.
- `name`: VARCHAR(150), NOT NULL.
- `location`: VARCHAR(255), NOT NULL.
- `capacity`: INTEGER, NOT NULL, lebih besar dari 0.
- `description`: TEXT, nullable.
- `image_url`: TEXT, nullable.
- `status`: VARCHAR(20), default `active`, nilai `active` atau `inactive`.
- `created_at`, `updated_at`: TIMESTAMPTZ.

### 5.3 `reservations`

- `id`: UUID, PK.
- `user_id`: UUID, FK ke `profiles.id`, NOT NULL.
- `facility_id`: UUID, FK ke `facilities.id`, NOT NULL.
- `reservation_date`: DATE, NOT NULL.
- `start_time`, `end_time`: TIME, NOT NULL.
- `purpose`: TEXT, NOT NULL.
- `participant_count`: INTEGER, NOT NULL, lebih besar dari 0.
- `status`: VARCHAR(20), default `pending`; nilai `pending`, `approved`, `rejected`, `cancelled`.
- `admin_note`: TEXT, nullable.
- `created_at`, `updated_at`: TIMESTAMPTZ.

Tambahkan CHECK constraint untuk waktu, jumlah peserta, dan status valid.

### 5.4 `notifications`

- `id`: UUID, PK.
- `user_id`: UUID, FK ke `profiles.id`, NOT NULL.
- `reservation_id`: UUID, FK ke `reservations.id`, nullable.
- `title`: VARCHAR(150), NOT NULL.
- `message`: TEXT, NOT NULL.
- `is_read`: BOOLEAN, default false.
- `created_at`: TIMESTAMPTZ.

### 5.5 Indeks minimum

- `reservations(facility_id, reservation_date, status)`.
- `reservations(user_id, created_at)`.
- `reservations(status, reservation_date)`.
- `notifications(user_id, is_read, created_at)`.

Buat migration yang dapat dijalankan ulang secara terkontrol. Jangan mengandalkan perubahan manual yang tidak terdokumentasi di Supabase Dashboard.

---

## 6. Pola UI/UX

### 6.1 Arah desain

Minimalis, clean, premium, Apple-inspired. Prioritaskan hierarchy, whitespace, readability, dan interaksi yang jelas.

### 6.2 Token visual

| Token | Nilai |
|---|---|
| Primary | `#2563EB` |
| Background | `#F8FAFC` |
| Surface | `#FFFFFF` |
| Primary text | `#111827` |
| Secondary text | `#64748B` |
| Border | `#E5E7EB` |
| Success | `#16A34A` |
| Warning | `#D97706` |
| Danger | `#DC2626` |

Font: Inter atau Geist. Pilih satu dan gunakan konsisten.

### 6.3 Komponen

- Sidebar dashboard, menjadi drawer pada mobile.
- Header halaman dengan judul dan konteks.
- Summary cards.
- Facility cards.
- Data table dengan filter seperlunya.
- Status badges.
- Form dengan label, helper text, dan error state.
- Confirmation dialog untuk aksi penting.
- Toast/inline feedback.
- Loading skeleton, empty state, dan error state.

Hindari gradient berlebihan, glassmorphism berat, animasi dekoratif, dan card bersarang berlebihan.

---

## 7. Peta Route

### Public

- `/` — landing page.
- `/login` — login.
- `/register` — registrasi.
- `/facilities` — katalog fasilitas aktif.
- `/facilities/[id]` — detail fasilitas.

### User

- `/dashboard` — dashboard user.
- `/dashboard/reservations` — reservasi milik user.
- `/dashboard/reservations/new` — form reservasi.
- `/dashboard/reservations/[id]` — detail reservasi milik user.
- `/dashboard/notifications` — notifikasi user.
- `/dashboard/profile` — profil.

### Admin

- `/admin` — dashboard admin.
- `/admin/facilities` — kelola fasilitas.
- `/admin/facilities/new` — tambah fasilitas.
- `/admin/facilities/[id]/edit` — edit fasilitas.
- `/admin/reservations` — semua reservasi.
- `/admin/reservations/[id]` — detail dan approval.
- `/admin/notifications` — notifikasi admin.

Route boleh disusun menggunakan route group Next.js, tetapi URL dan batas akses harus tetap konsisten atau perubahan didokumentasikan.

---

# 8. Agent Execution Protocol

Agent harus mengikuti protokol ini di semua fase.

## 8.1 Sebelum mulai

1. Baca seluruh `prd.md`.
2. Baca seluruh `docs/system-design.md`.
3. Baca seluruh `docs/local-development.md`.
4. Baca seluruh `project-brief.md`.
5. Periksa repository, `package.json`, lockfile, struktur folder, konfigurasi, dan status Git.
6. Identifikasi apakah repository kosong, starter project, atau sudah memiliki implementasi.
7. Pertahankan pekerjaan valid yang sudah ada. Jangan overwrite atau menghapus file secara massal tanpa memahami dampaknya.
8. Buat daftar asumsi atau blocker yang benar-benar memengaruhi implementasi.

## 8.2 Aturan pengerjaan

- Kerjakan fase dalam urutan yang tercantum di bawah.
- Selesaikan semua task dan quality gate pada fase aktif sebelum pindah ke fase berikutnya.
- Jangan membuat UI statis sebagai pengganti fitur backend yang diwajibkan.
- Gunakan data database untuk fitur inti; mock data hanya untuk seed/demo awal yang diberi label.
- Validasi input di server, bukan hanya di form.
- Terapkan RLS dan authorization server-side.
- Gunakan migration untuk perubahan database.
- Jalankan lint, type-check, dan test relevan setelah setiap fase.
- Jika test gagal, perbaiki penyebabnya sebelum melanjutkan.
- Jangan mengklaim fitur selesai jika belum diuji.
- Jangan meminta atau mencetak secret di chat, source code, log, atau README.
- Jika kredensial eksternal belum tersedia, siapkan `.env.example`, dokumentasikan langkah yang dibutuhkan, dan lanjutkan task lain yang tidak terblokir.
- Jangan mengatur hosting atau melakukan deployment apa pun. Proyek hanya berjalan di localhost. Jangan menjalankan operasi database destruktif tanpa izin eksplisit.

## 8.3 Laporan setiap fase

Setelah tiap fase, laporkan:

1. Status: selesai / sebagian / terblokir.
2. Fitur dan pekerjaan yang dibuat.
3. File penting yang dibuat/diubah.
4. Migration atau perubahan konfigurasi.
5. Perintah validasi yang dijalankan dan hasilnya.
6. Known issues atau asumsi.
7. Konfirmasi bahwa quality gate fase lulus atau alasan belum lulus.

Setelah laporan, lanjutkan ke fase berikutnya secara berurutan jika tidak ada blocker yang memerlukan keputusan user. Jangan berhenti hanya untuk meminta persetujuan atas keputusan implementasi kecil yang aman dan reversibel.

---

# 9. Fase Implementasi

## FASE 0 — Repository Audit & Implementation Plan

**Tujuan:** Memahami kondisi project sebelum mengubah file.

### Task

- [x] Baca `AGENTS.md`, `prd.md`, `docs/system-design.md`, `docs/local-development.md`, dan `project-brief.md` sampai memahami scope, diagram, kontrak backend, setup lokal, dan quality gate.
- [x] Periksa struktur repository dan file konfigurasi.
- [x] Periksa versi Node.js yang dibutuhkan, package manager, Next.js, TypeScript, dan dependency yang sudah terpasang.
- [x] Periksa apakah Supabase development project dan `.env.local` sudah dikonfigurasi. Jangan menghubungkan aplikasi ke Supabase project produksi.
- [x] Periksa status Git dan perubahan yang belum di-commit.
- [x] Identifikasi file yang dapat dipertahankan dan file yang perlu ditambahkan.
- [x] Buat rencana implementasi singkat berdasarkan kondisi repository dan petakan setiap fase terhadap diagram serta requirement yang relevan.
- [x] Catat blocker, asumsi, dan environment variable yang dibutuhkan.

### Output

- Ringkasan kondisi repository.
- Rencana file/folder yang akan digunakan.
- Daftar environment variables dalam `.env.example` jika belum ada.
- Tidak ada perubahan destruktif.

### Quality gate

- [x] Agent memahami struktur project dan tidak mengasumsikan repository kosong tanpa memeriksanya.
- [x] Agent dapat menjelaskan hubungan ERD, use case, activity flow, sequence diagram, state diagram, dan route map sebelum implementasi.
- [x] Tidak ada secret yang ditulis ke file.
- [x] Rencana sesuai PRD dan scope MVP.

**Jangan mulai implementasi fitur sebelum audit selesai.**

---

## FASE 1 — Project Foundation & UI Shell

**Dependency:** Fase 0 lulus.

**Tujuan:** Menyiapkan fondasi Next.js dan kerangka UI yang konsisten.

### Task

- [x] Pastikan Next.js App Router dan TypeScript berjalan.
- [x] Konfigurasikan Tailwind CSS sesuai versi dependency yang terpasang.
- [x] Pasang/konfigurasikan shadcn/ui dan Lucide jika belum tersedia dan diperlukan.
- [x] Siapkan global font Inter atau Geist.
- [x] Terapkan design tokens Reservio.
- [x] Buat reusable button, input, card, badge, dialog, toast/feedback, dan loading/empty state sesuai kebutuhan.
- [x] Buat public layout dasar.
- [x] Buat dashboard shell dengan sidebar dan header.
- [x] Pastikan shell responsif untuk desktop dan mobile.
- [x] Tambahkan halaman placeholder/kerangka route utama tanpa membuat business logic palsu.
- [x] Tambahkan error boundary/not-found yang layak bila sesuai struktur Next.js.

### Output

- Project dapat dijalankan secara lokal.
- Global styling dan komponen UI dasar tersedia.
- Kerangka halaman public dan dashboard tersedia.

### Quality gate

- [x] `npm run lint` atau script lint yang tersedia lulus.
- [x] `npm run typecheck` atau `tsc --noEmit` lulus jika script tersedia.
- [x] Build berjalan atau blocker build didokumentasikan.
- [x] Layout tidak rusak pada ukuran desktop dan mobile.
- [x] Tidak ada halaman yang mengklaim fitur backend sudah bekerja padahal masih placeholder.

---

## FASE 2 — Supabase, Database Schema & RLS

**Dependency:** Fase 1 lulus.

**Tujuan:** Menyiapkan database sebagai fondasi seluruh fitur bisnis.

### Task

- [x] Siapkan Supabase client untuk browser dan server dengan pola SSR yang sesuai versi package.
- [x] Buat `.env.example` dengan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- [x] Gunakan satu Supabase development project khusus (bukan project produksi) untuk Auth, PostgreSQL, dan Storage. Aplikasi Next.js tetap berjalan lokal.
- [x] Jangan menyiapkan Vercel, hosting, domain, atau CI/CD.
- [x] Buat migration `profiles`, `facilities`, `reservations`, dan `notifications`.
- [x] Buat foreign key, unique constraint, check constraint, default, dan timestamp sesuai PRD.
- [x] Buat indeks yang disarankan pada tabel reservasi dan notifikasi.
- [x] Buat mekanisme pembuatan profile yang aman setelah akun Supabase Auth dibuat.
- [x] Pastikan registrasi publik tidak dapat membuat role `admin`.
- [x] Aktifkan RLS di semua tabel aplikasi.
- [x] Implementasikan policy sesuai matriks authorization pada `docs/system-design.md` bagian 8 dan ketentuan PRD.
- [x] Implementasikan helper pemeriksaan admin seperti `is_admin()` dengan `auth.uid()` dan pola aman agar tidak memicu recursive RLS.
- [x] Pastikan user tidak dapat membaca profil sensitif, reservasi, atau notifikasi milik user lain.
- [x] Pastikan admin hanya memperoleh hak yang diperlukan.
- [x] Tambahkan seed data fasilitas untuk development/demo jika sesuai.
- [x] Buat dokumentasi migration dan seed.

### Output

- Migration SQL yang dapat direproduksi.
- Empat tabel inti tersedia.
- RLS aktif dan diuji.
- Supabase client server/browser tersedia.
- Seed fasilitas development tersedia bila diperlukan.

### Quality gate

- [x] Migration dapat dijalankan tanpa error.
- [x] Constraint dan foreign key berjalan.
- [x] RLS diuji untuk user dan admin, bukan hanya diaktifkan.
- [x] Registrasi tidak dapat menetapkan role admin.
- [x] Tidak ada service-role key di browser atau repository.
- [x] Lint, type-check, dan build lulus.

**Catatan:** Jangan mulai fitur reservasi sebelum database schema dan kebijakan akses dasar lolos pengujian.

---

## FASE 3 — Authentication & Role Authorization

**Dependency:** Fase 2 lulus.

**Tujuan:** Membuat alur registrasi/login yang aman dan memisahkan akses user/admin.

### Task

- [x] Implementasikan halaman register dengan nama, email, dan password.
- [x] Implementasikan halaman login.
- [x] Implementasikan logout.
- [x] Implementasikan pengelolaan session Supabase di server dan browser dengan pola SSR yang benar.
- [x] Pastikan profile dibuat dan tersinkron dengan akun Auth.
- [x] Pastikan registrasi selalu menghasilkan role `user`.
- [x] Siapkan cara aman membuat akun admin pertama melalui Supabase Dashboard/SQL/manual server-side, bukan public registration.
- [x] Buat helper untuk mendapatkan user dan profile aktif di server.
- [x] Buat route protection untuk user dan admin.
- [x] Redirect user dan admin ke dashboard yang sesuai setelah login.
- [x] Tangani session expired, user belum login, profile belum tersedia, dan role tidak valid.
- [x] Buat UI error, loading, dan success untuk auth.
- [x] Tambahkan petunjuk pembuatan akun admin demo ke dokumentasi, tanpa password/secret tetap.

### Output

- Register, login, logout berfungsi.
- Role `user` dan `admin` terdeteksi dengan benar.
- Halaman dilindungi di server dan database.

### Quality gate

- [x] User dapat register dan login.
- [x] Admin dapat login melalui akun yang dibuat secara aman.
- [x] User tidak dapat membuka route admin.
- [x] Manipulasi role dari browser tidak berhasil.
- [x] Logout mengakhiri session.
- [x] RLS tetap melindungi data meskipun request tidak melalui UI.
- [x] Lint, type-check, dan build lulus.

---

## FASE 4 — Facility Management & Facility Catalog

**Dependency:** Fase 3 lulus.

**Tujuan:** Membuat admin dapat mengelola fasilitas dan user dapat melihat katalog.

### Task Admin

- [x] Buat daftar fasilitas di `/admin/facilities`.
- [x] Buat form tambah fasilitas.
- [x] Buat form edit fasilitas.
- [x] Implementasikan validasi nama, lokasi, kapasitas, deskripsi, dan status.
- [x] Implementasikan aktivasi/nonaktifkan fasilitas.
- [x] Implementasikan penghapusan hanya jika tidak merusak histori reservasi.
- [x] Implementasikan upload foto ke Supabase Storage jika konfigurasi storage sudah siap.
- [x] ~~Jika upload belum dapat dilakukan, dukung field image URL dan dokumentasikan keterbatasan.~~ Tidak diperlukan: upload Storage berjalan.

### Task User/Public

- [x] Buat katalog fasilitas aktif pada `/facilities`.
- [x] Buat card fasilitas yang menampilkan foto, nama, lokasi, dan kapasitas.
- [x] Buat halaman detail `/facilities/[id]`.
- [x] Sembunyikan fasilitas inactive dari katalog user.
- [x] Tambahkan search/filter sederhana jika tidak menghambat fitur inti.
- [x] Buat loading, empty, not-found, dan error state.
- [x] Arahkan user yang belum login ke login sebelum membuat reservasi.

### Output

- Admin dapat mengelola fasilitas.
- User dapat melihat katalog dan detail fasilitas aktif.
- Data diambil dari Supabase, bukan hardcoded.

### Quality gate

- [x] CRUD fasilitas diuji sebagai admin. (RLS/Storage test + verifikasi manual UI 2026-11-28.)
- [x] User tidak dapat melakukan CRUD fasilitas.
- [x] Fasilitas inactive tidak dapat dipesan. (Fase 4: tersembunyi dari katalog/detail dan belum ada jalur booking. Penolakan di `create_reservation` wajib di Fase 5, task "Pastikan fasilitas harus aktif".)
- [x] Kapasitas tidak boleh 0 atau negatif.
- [x] Penghapusan tidak menghilangkan histori reservasi. (FK `ON DELETE RESTRICT` diuji `verify-constraints.sql`; action menolak hapus bila ada riwayat.)
- [x] Katalog dan detail responsif. (Verifikasi manual desktop/mobile 2026-11-28.)
- [x] Lint, type-check, dan build lulus.

---

## FASE 5 — Reservation Core & Conflict Prevention

**Dependency:** Fase 4 lulus.

**Tujuan:** Mengimplementasikan business logic utama Reservio. Ini fase paling kritis.

### Task

- [x] Buat form reservasi dengan facility, tanggal, jam mulai, jam selesai, jumlah peserta, dan tujuan.
- [x] Buat availability check berdasarkan fasilitas dan tanggal.
- [x] Tampilkan indikasi slot/jam yang sudah terpakai berdasarkan reservasi `pending` dan `approved`.
- [x] Implementasikan validasi tanggal masa lalu berdasarkan `Asia/Jakarta`.
- [x] Implementasikan validasi `start_time < end_time`.
- [x] Implementasikan validasi jumlah peserta lebih dari 0 dan tidak melebihi kapasitas.
- [x] Pastikan fasilitas harus aktif.
- [x] Implementasikan kontrak `create_reservation` sesuai `docs/system-design.md` bagian 7 (atau operasi ekuivalen yang terdokumentasi) sebagai transaksi atomik dan aman terhadap race condition.
- [x] Implementasikan kontrak `review_reservation` dan `cancel_reservation` sesuai `docs/system-design.md` bagian 7 (atau operasi ekuivalen yang terdokumentasi).
- [x] Pastikan identitas user diambil dari session/`auth.uid()`, bukan dipercaya dari payload client.
- [x] Pastikan reservasi baru berstatus `pending`.
- [x] Buat halaman daftar reservasi milik user.
- [x] Buat halaman detail reservasi milik user.
- [x] Implementasikan pembatalan hanya untuk reservasi pending milik user.
- [x] Tampilkan pesan konflik yang jelas dan sarankan user memilih waktu lain.
- [x] Tangani double submit dan loading state.

### Task Admin

- [x] Buat daftar seluruh reservasi.
- [x] Buat detail reservasi yang menampilkan pemesan, fasilitas, tanggal, waktu, jumlah peserta, tujuan, dan status.
- [x] Implementasikan approve hanya untuk status pending.
- [x] Implementasikan reject hanya untuk status pending.
- [x] Sediakan catatan admin opsional.
- [x] Validasi perubahan status secara server-side.
- [x] Cegah perubahan status berulang atau perubahan dari status final melalui UI.

### Output

- Alur user mengajukan reservasi berjalan.
- Admin dapat approve/reject.
- User dapat membatalkan reservasi pending miliknya.
- Konflik jadwal dicegah di database/server.

### Quality gate wajib

Uji sekurang-kurangnya skenario berikut:

- [x] Slot kosong berhasil dibuat sebagai pending.
- [x] Overlap dengan pending ditolak.
- [x] Overlap dengan approved ditolak.
- [x] Waktu yang mulai tepat saat reservasi sebelumnya selesai diperbolehkan.
- [x] Waktu yang selesai tepat saat reservasi berikutnya mulai diperbolehkan.
- [x] Rejected tidak lagi memblokir slot.
- [x] Cancelled tidak lagi memblokir slot.
- [x] Tanggal masa lalu ditolak.
- [x] Jam selesai sama atau lebih awal ditolak.
- [x] Peserta melebihi kapasitas ditolak.
- [x] Fasilitas inactive ditolak.
- [x] User tidak dapat membuat reservasi atas nama user lain.
- [x] User tidak dapat approve/reject reservasi.
- [x] User tidak dapat membatalkan reservasi milik orang lain.
- [x] Dua request bersamaan untuk slot yang sama tidak dapat sama-sama berhasil.
- [x] Admin tidak dapat memproses reservasi yang bukan pending.

Jangan lanjut ke fase berikutnya sebelum skenario kritis konflik jadwal dan authorization lolos.

---

## FASE 6 — Dashboard, History & In-App Notifications

**Dependency:** Fase 5 lulus.

**Tujuan:** Menyediakan ringkasan aktivitas dan umpan balik bagi user/admin.

### Task Dashboard User

- [x] Buat dashboard user.
- [x] Tampilkan jumlah reservasi berdasarkan status.
- [x] Tampilkan reservasi terbaru.
- [x] Tambahkan CTA untuk membuat reservasi.
- [x] Pastikan seluruh data hanya milik user aktif.

### Task Dashboard Admin

- [x] Buat dashboard admin.
- [x] Tampilkan jumlah fasilitas aktif.
- [x] Tampilkan total reservasi.
- [x] Tampilkan reservasi pending dan approved.
- [x] Tampilkan daftar reservasi terbaru.
- [x] Tambahkan chart sederhana hanya jika data dan waktu memungkinkan.
- [x] Semua angka harus berasal dari database, bukan hardcoded.

### Task Notifications

- [x] Buat notifikasi untuk user saat membuat reservasi.
- [x] Buat notifikasi kepada admin saat ada reservasi baru.
- [x] Jika ada beberapa admin, kirim notifikasi kepada semua admin yang relevan.
- [x] Buat notifikasi user saat reservasi di-approve atau di-reject.
- [x] Buat notifikasi admin saat user membatalkan reservasi pending.
- [x] Buat daftar notifikasi per pengguna.
- [x] Implementasikan kontrak `mark_notification_read` atau operasi server-side ekuivalen yang hanya mengubah notifikasi milik penerima.
- [x] Tampilkan unread count/badge.
- [x] Klik notifikasi dapat membuka detail reservasi terkait.
- [x] Pastikan user tidak dapat membaca atau mengubah notifikasi orang lain.
- [x] Pastikan notifikasi dibuat melalui server-side/RPC tepercaya.

### Output

- Dashboard user/admin memakai data real.
- Riwayat reservasi dapat digunakan.
- Notifikasi in-app berjalan sesuai event.

### Quality gate

- [x] Dashboard menampilkan data sesuai role.
- [x] Angka dashboard cocok dengan record database.
- [x] User hanya melihat riwayat dan notifikasinya sendiri.
- [x] Setiap event notifikasi menghasilkan penerima dan isi yang benar.
- [x] Tandai dibaca hanya memengaruhi notifikasi milik penerima.
- [x] Lint, type-check, dan build lulus.

---

## FASE 7 — QA, Responsive Polish, Documentation & Local Demo Readiness

**Dependency:** Fase 6 lulus.

**Tujuan:** Memastikan MVP stabil dan siap didemonstrasikan.

### Task Functional QA

- [x] Jalankan semua test yang tersedia.
- [x] Jalankan skenario dalam tabel testing pada `prd.md`.
- [x] Uji seluruh alur user dari register sampai melihat status reservasi.
- [x] Uji seluruh alur admin dari login sampai approval/rejection.
- [x] Uji pembatalan reservasi pending.
- [x] Uji error, loading, empty, dan success state.
- [x] Perbaiki bug fungsional sebelum visual polish akhir.

### Task Security QA

- [x] Audit semua tabel yang dapat diakses client: RLS aktif.
- [x] Uji direct API access untuk memastikan RLS bekerja.
- [x] Pastikan role tidak dapat diubah oleh user, termasuk melalui direct API/database request.
- [x] Pastikan user tidak dapat insert reservasi dengan status atau pemilik yang dimanipulasi.
- [x] Pastikan user tidak dapat mengubah status reservasi secara langsung.
- [x] Pastikan user tidak dapat menandai notifikasi milik orang lain sebagai dibaca.
- [x] Pastikan route admin dilindungi server-side.
- [x] Pastikan user tidak dapat mengakses data user lain.
- [x] Pastikan service-role key dan secret tidak terekspos.
- [x] Pastikan input utama divalidasi di server/database.

### Task UI QA

- [x] Periksa desktop, tablet, dan mobile.
- [x] Perbaiki overflow, alignment, spacing, dan form usability.
- [x] Pastikan status badge konsisten.
- [x] Pastikan aksi penting menggunakan confirmation dialog.
- [x] Pastikan tidak ada placeholder, tombol mati, link rusak, atau data palsu pada fitur yang dinyatakan selesai.

### Task Documentation

- [x] Buat/perbarui `README.md`.
- [x] Dokumentasikan requirement lokal dan cara menjalankan project.
- [x] Dokumentasikan environment variables melalui `.env.example`.
- [x] Dokumentasikan cara menjalankan migration dan seed.
- [x] Dokumentasikan cara membuat akun admin awal secara aman.
- [x] Dokumentasikan cara menjalankan lint, type-check, test, dan build.
- [x] Dokumentasikan keterbatasan atau fitur yang belum selesai.
- [x] Pastikan `prd.md` dan `project-brief.md` berada di root repository.

### Task Local Demo Readiness

- [x] Pastikan aplikasi dapat dijalankan dengan `npm run dev` dan diakses pada `http://localhost:3000`.
- [x] Pastikan `.env.example` tersedia dan `.env.local` tidak di-commit.
- [x] Pastikan aplikasi terhubung ke Supabase development project, bukan project produksi.
- [x] Dokumentasikan setup awal, migration, seed, dan pembuatan akun admin development.
- [x] Siapkan akun demo User dan Admin secara aman di environment development.
- [x] Siapkan skenario demonstrasi end-to-end yang dapat dijalankan pada satu komputer.
- [x] Jangan menyiapkan hosting, domain, Vercel, CI/CD, atau deployment.

### Output

- Aplikasi lolos QA inti.
- Dokumentasi setup lokal tersedia.
- Aplikasi dapat dijalankan dari localhost.
- Skenario demo UAS dapat dijalankan secara end-to-end.

### Quality gate final

- [x] Alur utama user dan admin berfungsi end-to-end.
- [x] Konflik jadwal ditangani dengan benar termasuk request bersamaan.
- [x] RLS dan authorization sudah diuji.
- [x] Tidak ada bug blocker yang diketahui.
- [x] Lint lulus.
- [x] Type-check lulus.
- [x] Test lulus atau keterbatasannya didokumentasikan secara eksplisit.
- [x] Aplikasi dapat dijalankan dengan `npm run dev` tanpa error blocker.
- [x] README dan `.env.example` tersedia.

---

# 10. Ringkasan Urutan dan Dependency

| Urutan | Fase | Fokus | Harus selesai sebelum |
|---:|---|---|---|
| 0 | Repository Audit | Pahami repository dan rencana | Fase 1 |
| 1 | Project Foundation | Setup Next.js dan UI shell | Fase 2 |
| 2 | Database & RLS | Schema, migration, keamanan data | Fase 3 |
| 3 | Auth & Roles | Register, login, authorization | Fase 4 |
| 4 | Facility Management | CRUD dan katalog fasilitas | Fase 5 |
| 5 | Reservation Core | Booking, conflict prevention, approval | Fase 6 |
| 6 | Dashboard & Notifications | Ringkasan dan notifikasi | Fase 7 |
| 7 | QA & Local Demo | Testing, docs, localhost demo readiness | Selesai |

**Jangan membangun fase secara paralel jika ada dependency database atau business logic yang belum stabil.**

---

# 11. Checklist Status Proyek

Agent harus memperbarui bagian ini setelah setiap fase selesai.

- [x] Fase 0 — Repository Audit (lihat `IMPLEMENTATION_LOG.md`)
- [x] Fase 1 — Project Foundation & UI Shell (lihat IMPLEMENTATION_LOG.md)
- [x] Fase 2 — Supabase, Database Schema & RLS (lihat IMPLEMENTATION_LOG.md)
- [x] Fase 3 — Authentication & Role Authorization (lihat IMPLEMENTATION_LOG.md)
- [x] Fase 4 — Facility Management & Facility Catalog (lihat IMPLEMENTATION_LOG.md)
- [x] Fase 5 — Reservation Core & Conflict Prevention (lihat IMPLEMENTATION_LOG.md)
- [x] Fase 6 — Dashboard, History & Notifications (lihat IMPLEMENTATION_LOG.md)
- [x] Fase 7 — QA, Documentation & Local Demo Readiness (lihat IMPLEMENTATION_LOG.md, docs/qa-report.md)

Catat blocker dan keputusan penting di bagian akhir dokumen atau `IMPLEMENTATION_LOG.md`. Jangan menandai fase selesai sebelum quality gate-nya lulus.

---

# 12. Prompt Awal untuk Coding Agent

Gunakan instruksi berikut ketika memberikan repository kepada coding agent:

```text
Baca dan pahami AGENTS.md, prd.md, docs/system-design.md, docs/local-development.md, dan project-brief.md sebelum melakukan perubahan.

prd.md adalah sumber utama kebutuhan produk, scope, aturan bisnis, dan skema database. docs/system-design.md melengkapi PRD dengan diagram sistem, kontrak operasi backend, dan matriks authorization. project-brief.md adalah urutan eksekusi teknis dan quality gate yang wajib diikuti.

Kerjakan Reservio secara bertahap dari Fase 0 sampai Fase 7. Target delivery hanya local development; jalankan aplikasi di localhost dan jangan menyiapkan hosting/deployment. Mulai dengan audit repository, jangan langsung menulis kode sebelum memahami struktur dan kondisi project. Ikuti dependency dan quality gate pada setiap fase. Selesaikan dan validasi satu fase sebelum masuk ke fase berikutnya.

Jangan menambahkan fitur di luar MVP. Jangan mengganti stack atau menghapus implementasi yang sudah ada tanpa alasan teknis. Jangan membuat UI statis sebagai pengganti backend. Terapkan authorization server-side dan RLS Supabase. Pencegahan double booking harus aman terhadap request bersamaan.

Setelah setiap fase, laporkan status, pekerjaan yang selesai, file yang dibuat/diubah, migration/configuration, perintah test yang dijalankan, hasil test, dan blocker. Jika tidak ada blocker yang membutuhkan keputusan saya, lanjutkan ke fase berikutnya. Jangan mengklaim fitur selesai sebelum acceptance criteria-nya terpenuhi.

Jangan menyiapkan hosting atau melakukan deployment. Aplikasi harus berjalan di localhost saja. Jangan melakukan operasi database destruktif atau menggunakan secret yang belum diberikan. Jika kredensial Supabase development belum tersedia, buat `.env.example` dan dokumentasikan langkah manual yang harus dilakukan pemilik proyek.

Mulai dari Fase 0 sekarang.
```

---

**Akhir Project Brief & Agent Execution Plan.**
