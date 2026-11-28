# Product Requirements Document (PRD)

# Reservio — Room & Facility Booking Management System

> Dokumen ini adalah sumber konteks utama untuk coding agent saat merancang, membangun, menguji, dan mendokumentasikan Reservio. Jika ada keputusan yang belum ditentukan, pilih solusi paling sederhana yang memenuhi kebutuhan MVP dan dokumentasikan asumsi tersebut. Jangan menambahkan fitur di luar scope tanpa diminta.
> Dokumen pendamping: `docs/system-design.md` berisi diagram sistem, alur interaksi, kontrak operasi backend, dan matriks authorization. `project-brief.md` menentukan urutan fase kerja. `AGENTS.md` menjadi pintu masuk instruksi untuk coding agent.

## 1. Ringkasan Produk

**Nama produk:** Reservio  
**Jenis produk:** Sistem informasi reservasi ruangan dan fasilitas berbasis web  
**Target implementasi:** Simulasi pemesanan ruang kelas, ruang rapat, dan laboratorium di lingkungan kampus atau kantor  
**Bahasa antarmuka:** Bahasa Indonesia  
**Zona waktu:** Asia/Jakarta (WIB)  
**Platform:** Responsive web application

Reservio membantu pengguna mencari ruangan, memeriksa ketersediaan jadwal, dan mengajukan reservasi secara online. Admin mengelola data fasilitas dan memproses permintaan reservasi. Sistem menyimpan riwayat pemesanan dan menampilkan status serta notifikasi di dalam aplikasi.

### 1.1 Masalah yang ingin diselesaikan

Proses reservasi ruangan yang dilakukan melalui pesan pribadi atau spreadsheet dapat menyebabkan:

1. Informasi fasilitas dan ketersediaannya tersebar.
2. Pengguna sulit mengetahui jadwal ruangan yang masih kosong.
3. Terjadi bentrok jadwal pemesanan.
4. Persetujuan reservasi membutuhkan komunikasi manual.
5. Admin kesulitan melacak status dan riwayat pemesanan.

### 1.2 Solusi

Reservio menyediakan katalog fasilitas, pemeriksaan jadwal, formulir reservasi, validasi konflik jadwal, proses approval oleh admin, riwayat pemesanan, dan notifikasi in-app.

### 1.3 Tujuan produk

- Mempermudah pengguna mencari dan memesan ruangan.
- Menyediakan informasi fasilitas dan jadwal secara terpusat.
- Mencegah double booking.
- Membantu admin mengelola fasilitas dan permintaan reservasi.
- Menyediakan status dan riwayat reservasi yang mudah dipantau.

### 1.4 Indikator keberhasilan MVP

MVP dianggap berhasil ketika:

- Pengguna dapat mendaftar, login, dan logout.
- Pengguna dapat melihat fasilitas aktif dan detailnya.
- Pengguna dapat mengajukan reservasi untuk tanggal dan waktu tertentu.
- Sistem menolak jadwal yang bertabrakan dengan reservasi berstatus `pending` atau `approved`.
- Admin dapat membuat, mengubah, menonaktifkan, dan menghapus fasilitas sesuai aturan data.
- Admin dapat menyetujui atau menolak permintaan reservasi.
- Pengguna dapat melihat status dan riwayat reservasinya sendiri.
- Kedua role mendapatkan akses hanya ke halaman dan data yang diizinkan.

---

## 2. Pengguna dan Hak Akses

MVP hanya memiliki **dua role**. Jangan membuat role Facility Manager atau role lain.

### 2.1 User

Pengguna yang mencari dan memesan fasilitas.

Hak akses:

- Registrasi, login, dan logout.
- Melihat katalog fasilitas aktif.
- Melihat detail fasilitas.
- Memeriksa ketersediaan jadwal.
- Membuat reservasi.
- Melihat daftar, detail, status, dan riwayat reservasi miliknya sendiri.
- Membatalkan reservasi miliknya sendiri selama status masih `pending`.
- Melihat dan menandai notifikasi miliknya sebagai telah dibaca.
- Mengubah informasi profil dasar jika fitur profil disediakan.

Batasan:

- Tidak dapat mengakses halaman admin.
- Tidak dapat melihat reservasi atau notifikasi milik pengguna lain.
- Tidak dapat membuat atau mengubah data fasilitas.
- Tidak dapat mengubah status reservasi menjadi `approved` atau `rejected`.
- Tidak dapat menetapkan role akun sendiri.

### 2.2 Admin

Pengelola fasilitas dan permintaan reservasi.

Hak akses:

- Login dan logout.
- Melihat dashboard ringkasan.
- Melihat seluruh reservasi.
- Melihat detail reservasi.
- Menyetujui atau menolak reservasi yang masih `pending`.
- Menambahkan catatan admin saat memproses reservasi.
- Membuat, melihat, mengubah, menonaktifkan, dan menghapus fasilitas jika tidak melanggar integritas data.
- Melihat notifikasi admin terkait reservasi baru.
- Melihat statistik dasar reservasi.

Batasan:

- Admin tidak boleh mengubah pemilik reservasi.
- Keputusan approval harus dilakukan melalui backend yang memvalidasi status dan jadwal.
- Admin tidak boleh menghapus akun atau mengubah role pengguna melalui antarmuka MVP.

### 2.3 Ketentuan pembuatan akun admin

Registrasi publik selalu menghasilkan role `user`. Role `admin` tidak boleh ditentukan dari form registrasi, metadata yang dikirim browser, atau parameter URL. Akun admin awal dibuat untuk lingkungan development melalui Supabase Dashboard, SQL seed, atau mekanisme server-side yang aman.

---

## 3. Scope Produk

### 3.1 Fitur MVP (wajib)

1. Authentication: registrasi, login, logout.
2. Authorization berbasis role: `user` dan `admin`.
3. Katalog dan detail fasilitas.
4. CRUD fasilitas oleh admin.
5. Form pengajuan reservasi.
6. Pemeriksaan jadwal dan pencegahan double booking.
7. Approval/rejection oleh admin.
8. Riwayat reservasi pengguna.
9. Dashboard ringkasan untuk user dan admin.
10. Notifikasi sederhana di dalam aplikasi.
11. Responsive layout untuk desktop dan mobile.

### 3.2 Di luar scope MVP

Jangan implementasikan hal berikut kecuali diminta secara eksplisit:

- Pembayaran online, invoice, atau refund.
- QR ticket atau QR check-in.
- Integrasi WhatsApp, email, SMS, atau push notification.
- Role Facility Manager atau multi-tenant organization.
- Reservasi berulang/recurring booking.
- Kalender sinkronisasi Google Calendar/Outlook.
- Persetujuan bertingkat.
- Sistem denda atau deposit.
- Export PDF/Excel.
- Pengelolaan maintenance dan jam operasional khusus per ruangan.
- Aplikasi mobile native.

### 3.3 Fitur tahap lanjutan (opsional, bukan MVP)

- Jadwal maintenance fasilitas.
- Pengaturan jam operasional per fasilitas.
- Export laporan.
- Filter dan analitik lanjutan.

Tabel `facility_maintenance` dan `operating_hours` tidak perlu dibuat pada implementasi MVP. Jangan menambahkannya hanya karena pernah disebut sebagai kemungkinan dalam rancangan awal.

---

## 4. Alur Bisnis Utama

### 4.1 Alur reservasi oleh User

1. User membuka Reservio.
2. User login atau membuat akun.
3. User membuka katalog fasilitas.
4. User memilih fasilitas dan melihat detailnya.
5. User memilih tanggal, jam mulai, dan jam selesai.
6. Sistem memeriksa bahwa fasilitas aktif, tanggal/jam valid, jumlah peserta sesuai kapasitas, dan tidak ada jadwal bentrok.
7. User mengisi tujuan reservasi dan jumlah peserta.
8. User mengirim permintaan.
9. Sistem membuat reservasi berstatus `pending`.
10. Sistem membuat notifikasi untuk user dan admin.
11. Admin memeriksa detail permintaan.
12. Admin menyetujui atau menolak reservasi.
13. Sistem memperbarui status dan membuat notifikasi untuk user.
14. User melihat keputusan pada dashboard atau halaman detail reservasi.

### 4.2 Alur Admin

1. Admin login.
2. Admin membuka dashboard admin.
3. Admin dapat mengelola fasilitas atau membuka daftar reservasi.
4. Admin membuka detail reservasi berstatus `pending`.
5. Admin memilih approve atau reject dan dapat menambahkan catatan.
6. Sistem memvalidasi keputusan, menyimpan status baru, dan mengirim notifikasi in-app.

### 4.3 Status reservasi

Gunakan nilai status berikut secara konsisten:

| Status | Makna | Memblokir jadwal? |
|---|---|---:|
| `pending` | Menunggu keputusan admin | Ya |
| `approved` | Disetujui admin | Ya |
| `rejected` | Ditolak admin | Tidak |
| `cancelled` | Dibatalkan user | Tidak |

Status awal ketika user membuat reservasi adalah `pending`. User hanya boleh membatalkan reservasi miliknya sendiri yang masih `pending`. Untuk MVP, status `approved`, `rejected`, dan `cancelled` tidak dapat diubah kembali melalui UI.

---

## 5. Aturan Bisnis dan Validasi

Aturan ini wajib diterapkan di server/database. Validasi frontend hanya untuk membantu pengalaman pengguna dan tidak boleh menjadi satu-satunya pengaman.

### 5.1 Aturan reservasi

1. User harus terautentikasi untuk membuat reservasi.
2. `reservation_date` tidak boleh berada sebelum tanggal hari ini berdasarkan zona waktu Asia/Jakarta.
3. `start_time` harus lebih awal daripada `end_time`.
4. `participant_count` harus lebih besar dari 0.
5. `participant_count` tidak boleh melebihi `facilities.capacity`.
6. Fasilitas harus berstatus `active`.
7. Satu reservasi hanya terkait dengan satu user dan satu fasilitas.
8. User hanya dapat membaca dan membatalkan reservasi miliknya sendiri.
9. Reservasi baru berstatus `pending`.
10. Admin hanya boleh approve/reject reservasi yang masih `pending`.
11. Saat admin memproses reservasi, status harus diperiksa ulang di server agar perubahan status tidak dilakukan dua kali secara tidak sengaja.

### 5.2 Aturan bentrok jadwal

Reservasi pada fasilitas dan tanggal yang sama dianggap bentrok ketika:

`new_start < existing_end AND new_end > existing_start`

Pemeriksaan hanya membandingkan reservasi yang berstatus `pending` atau `approved`.

Contoh:

- Reservasi 09:00–11:00 dan 10:00–12:00: bentrok.
- Reservasi 09:00–11:00 dan 11:00–12:00: tidak bentrok.
- Reservasi 09:00–11:00 dan 08:00–09:00: tidak bentrok.

**Penting:** pencegahan konflik harus dilakukan secara server-side dan aman terhadap dua request bersamaan. Gunakan database transaction/RPC PostgreSQL yang mengunci baris fasilitas saat memeriksa konflik lalu membuat reservasi, atau mekanisme constraint database yang ekuivalen. Jangan hanya melakukan query availability di browser lalu menganggap jadwal aman.

Karena `pending` memblokir jadwal, dua user tidak boleh mengajukan permintaan pada slot yang sama sambil menunggu admin. Jika permintaan pertama ditolak atau dibatalkan, slot tersebut kembali tersedia.

### 5.3 Aturan fasilitas

- Hanya fasilitas `active` yang tampil di katalog publik dan dapat dipesan.
- Fasilitas `inactive` tetap dapat dilihat admin.
- Fasilitas yang sudah memiliki histori reservasi sebaiknya dinonaktifkan (`inactive`) daripada dihapus permanen.
- Penghapusan permanen hanya boleh dilakukan jika tidak ada data reservasi terkait atau jika kebijakan database mengizinkan tanpa merusak histori.

### 5.4 Aturan notifikasi

Buat notifikasi in-app untuk peristiwa berikut:

- User membuat reservasi: konfirmasi kepada user dan pemberitahuan permintaan baru kepada admin.
- Admin menyetujui reservasi: pemberitahuan kepada user.
- Admin menolak reservasi: pemberitahuan kepada user, sertakan catatan admin jika tersedia.
- User membatalkan reservasi: pemberitahuan kepada admin.

Notifikasi hanya terlihat oleh penerimanya. Jika terdapat beberapa akun admin, setiap admin dapat menerima pemberitahuan reservasi baru.

---

## 6. Kebutuhan Fungsional

| ID | Fitur | Aktor | Kriteria ringkas |
|---|---|---|---|
| FR-01 | Registrasi | User | User dapat membuat akun dengan nama, email, dan password valid. |
| FR-02 | Login/logout | User, Admin | Pengguna dapat masuk dan keluar dengan aman. |
| FR-03 | Role access | Sistem | Halaman dan aksi dibatasi berdasarkan role. |
| FR-04 | Katalog fasilitas | User, Admin | User melihat fasilitas aktif; admin dapat melihat semua fasilitas. |
| FR-05 | Detail fasilitas | User, Admin | Menampilkan nama, lokasi, kapasitas, deskripsi, foto, dan status sesuai hak akses. |
| FR-06 | Kelola fasilitas | Admin | Admin dapat menambah, mengubah, menonaktifkan, dan menghapus fasilitas sesuai aturan integritas. |
| FR-07 | Cek ketersediaan | User | Sistem menampilkan slot yang bertabrakan/tidak tersedia untuk tanggal yang dipilih. |
| FR-08 | Buat reservasi | User | User dapat mengirim reservasi valid dan memperoleh status pending. |
| FR-09 | Validasi bentrok | Sistem | Sistem menolak reservasi dengan waktu yang overlap pada fasilitas yang sama. |
| FR-10 | Kelola reservasi | Admin | Admin dapat melihat daftar dan detail semua reservasi. |
| FR-11 | Approval/rejection | Admin | Admin dapat memproses reservasi pending. |
| FR-12 | Batalkan reservasi | User | User dapat membatalkan reservasi miliknya yang masih pending. |
| FR-13 | Riwayat reservasi | User | User hanya dapat melihat reservasinya sendiri. |
| FR-14 | Dashboard | User, Admin | Dashboard menampilkan ringkasan sesuai role. |
| FR-15 | Notifikasi | User, Admin | Penerima dapat melihat dan menandai notifikasi sebagai dibaca. |

---

## 7. Kebutuhan Nonfungsional

### 7.1 Usability

- Antarmuka mudah dipahami pengguna baru.
- Label, tombol, status, dan pesan validasi menggunakan Bahasa Indonesia.
- Form menampilkan pesan kesalahan yang spesifik dan mudah dipahami.
- Aksi penting seperti approve, reject, cancel, dan delete menggunakan konfirmasi.

### 7.2 Responsive design

- Layout harus dapat digunakan pada desktop, tablet, dan smartphone.
- Tabel data harus memiliki solusi tampilan mobile, seperti horizontal scroll atau tampilan card.
- Form reservasi tetap nyaman digunakan pada layar kecil.

### 7.3 Security

- Password dikelola oleh Supabase Auth, bukan disimpan sebagai plaintext atau disalin ke tabel profil.
- Gunakan Row Level Security (RLS) pada semua tabel yang dapat diakses melalui Supabase client.
- User hanya dapat membaca/mengubah profil, reservasi, dan notifikasinya sendiri sesuai kebijakan.
- Role admin tidak boleh dapat diubah melalui client oleh user.
- Route protection di Next.js harus dilengkapi pemeriksaan authorization pada server/database.
- Jangan pernah mengekspos `SUPABASE_SERVICE_ROLE_KEY` ke browser.
- Validasi input dilakukan kembali di server.

### 7.4 Performance dan reliability

- Query daftar fasilitas dan reservasi menggunakan filter serta pagination ketika diperlukan.
- Gunakan indeks pada foreign key dan kolom yang sering dipakai untuk pencarian jadwal.
- Perubahan status dan pembuatan notifikasi harus konsisten; gunakan transaction/RPC bila diperlukan.
- Tampilkan loading, empty, success, dan error states pada halaman yang melakukan request.

### 7.5 Maintainability

- Pisahkan UI components, business logic, dan akses data.
- Gunakan TypeScript.
- Gunakan tipe data dan validasi yang konsisten.
- Jangan menaruh seluruh logic aplikasi dalam satu file atau satu komponen besar.

---

## 8. Rancangan Database

### 8.1 Teknologi dan prinsip

Database menggunakan PostgreSQL melalui Supabase. Supabase Auth menangani autentikasi. Karena itu, tabel profil aplikasi **tidak menyimpan password**.

Gunakan UUID sebagai primary key untuk tabel aplikasi agar terintegrasi dengan Supabase Auth. Nama tabel profil fisik adalah `profiles` (bukan `users`) dan `profiles.id` mereferensikan `auth.users.id`.

### 8.2 Tabel MVP

#### A. `profiles`

Menyimpan informasi profil dan role aplikasi untuk setiap akun Supabase Auth.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | UUID | PK, FK ke `auth.users.id`, on delete cascade |
| `full_name` | VARCHAR(100) | NOT NULL |
| `email` | VARCHAR(150) | NOT NULL, unique; sinkronkan dengan auth user |
| `role` | VARCHAR(20) | NOT NULL, default `user`, hanya `user` atau `admin` |
| `created_at` | TIMESTAMPTZ | NOT NULL, default now() |
| `updated_at` | TIMESTAMPTZ | NOT NULL, default now() |

Catatan:
- Buat profile saat akun berhasil dibuat, misalnya melalui trigger `auth.users` yang aman atau proses server-side.
- Registrasi publik selalu menetapkan `role = 'user'`.
- Perubahan role admin hanya melalui proses server/admin yang terpercaya atau SQL seed.

#### B. `facilities`

Menyimpan data ruangan/fasilitas yang dapat dipesan.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | UUID | PK, default gen_random_uuid() |
| `name` | VARCHAR(150) | NOT NULL |
| `location` | VARCHAR(255) | NOT NULL |
| `capacity` | INTEGER | NOT NULL, lebih besar dari 0 |
| `description` | TEXT | NULLABLE |
| `image_url` | TEXT | NULLABLE |
| `status` | VARCHAR(20) | NOT NULL, default `active`, nilai `active`/`inactive` |
| `created_at` | TIMESTAMPTZ | NOT NULL, default now() |
| `updated_at` | TIMESTAMPTZ | NOT NULL, default now() |

#### C. `reservations`

Menyimpan permintaan dan transaksi reservasi.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | UUID | PK, default gen_random_uuid() |
| `user_id` | UUID | NOT NULL, FK ke `profiles.id` |
| `facility_id` | UUID | NOT NULL, FK ke `facilities.id` |
| `reservation_date` | DATE | NOT NULL |
| `start_time` | TIME | NOT NULL |
| `end_time` | TIME | NOT NULL |
| `purpose` | TEXT | NOT NULL |
| `participant_count` | INTEGER | NOT NULL, lebih besar dari 0 |
| `status` | VARCHAR(20) | NOT NULL, default `pending`; nilai `pending`/`approved`/`rejected`/`cancelled` |
| `admin_note` | TEXT | NULLABLE |
| `created_at` | TIMESTAMPTZ | NOT NULL, default now() |
| `updated_at` | TIMESTAMPTZ | NOT NULL, default now() |

Tambahkan database check constraint untuk `end_time > start_time`, `participant_count > 0`, dan nilai status yang valid. Pastikan foreign key dan aturan penghapusan tidak menghilangkan histori reservasi secara tidak sengaja.

#### D. `notifications`

Menyimpan notifikasi in-app.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | UUID | PK, default gen_random_uuid() |
| `user_id` | UUID | NOT NULL, FK ke `profiles.id` |
| `reservation_id` | UUID | NULLABLE, FK ke `reservations.id` |
| `title` | VARCHAR(150) | NOT NULL |
| `message` | TEXT | NOT NULL |
| `is_read` | BOOLEAN | NOT NULL, default false |
| `created_at` | TIMESTAMPTZ | NOT NULL, default now() |

### 8.3 Relasi ERD

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : has
    PROFILES ||--o{ RESERVATIONS : creates
    FACILITIES ||--o{ RESERVATIONS : receives
    PROFILES ||--o{ NOTIFICATIONS : receives
    RESERVATIONS o|--o{ NOTIFICATIONS : triggers

    AUTH_USERS {
        uuid id PK
    }
    PROFILES {
        uuid id PK,FK
        varchar full_name
        varchar email
        varchar role
    }
    FACILITIES {
        uuid id PK
        varchar name
        varchar location
        integer capacity
        text description
        text image_url
        varchar status
    }
    RESERVATIONS {
        uuid id PK
        uuid user_id FK
        uuid facility_id FK
        date reservation_date
        time start_time
        time end_time
        text purpose
        integer participant_count
        varchar status
        text admin_note
    }
    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        uuid reservation_id FK
        varchar title
        text message
        boolean is_read
    }
```

### 8.4 Ringkasan kardinalitas

- `auth.users` ke `profiles`: one-to-one.
- `profiles` ke `reservations`: one-to-many.
- `facilities` ke `reservations`: one-to-many.
- `profiles` ke `notifications`: one-to-many.
- `reservations` ke `notifications`: one-to-many, relasi opsional dari sisi notifikasi.

### 8.5 Indeks yang disarankan

- `reservations(facility_id, reservation_date, status)` untuk pencarian konflik jadwal.
- `reservations(user_id, created_at)` untuk riwayat user.
- `reservations(status, reservation_date)` untuk daftar admin.
- `notifications(user_id, is_read, created_at)` untuk inbox notifikasi.

### 8.6 Storage foto fasilitas

Gunakan Supabase Storage bucket bernama `facility-images` jika upload foto diimplementasikan. Hanya admin yang boleh upload, mengganti, atau menghapus foto fasilitas. User hanya boleh membaca gambar fasilitas yang ditampilkan. Simpan path atau URL gambar pada `facilities.image_url`.

---

## 9. Row Level Security dan Authorization

Aktifkan RLS pada `profiles`, `facilities`, `reservations`, dan `notifications`. Untuk matriks hak akses terperinci, helper admin, serta kontrak operasi backend yang harus melewati validasi aman, ikuti `docs/system-design.md` bagian 7–8.

Kebijakan minimum:

### `profiles`
- User dapat membaca profilnya sendiri.
- User boleh mengubah field profil yang diizinkan, seperti `full_name`, tetapi tidak `role` atau `id`.
- Admin dapat membaca profil yang diperlukan untuk pengelolaan reservasi.
- Pembuatan profile dilakukan oleh trigger/server-side yang aman.

### `facilities`
- Pengunjung/user dapat membaca fasilitas berstatus `active`.
- Admin dapat membaca seluruh fasilitas.
- Hanya admin yang dapat insert/update/delete.

### `reservations`
- User dapat membuat reservasi dengan `user_id` sama dengan identitas terautentikasi dan status awal `pending`.
- User hanya dapat membaca reservasi miliknya.
- User hanya dapat membatalkan reservasi miliknya yang masih `pending`.
- User tidak boleh mengganti `user_id`, `facility_id`, jadwal, atau status menjadi `approved`/`rejected` melalui update bebas.
- Admin dapat membaca seluruh reservasi dan memproses status melalui operasi server-side yang tervalidasi.

### `notifications`
- User hanya dapat membaca dan menandai notifikasi miliknya sebagai dibaca.
- Pembuatan notifikasi harus dilakukan oleh proses server-side tepercaya.
- User tidak dapat membuat notifikasi untuk pengguna lain atau mengubah `user_id`.

**Catatan:** RLS adalah lapisan keamanan data, sedangkan middleware/route guard Next.js adalah lapisan pengalaman navigasi. Keduanya dibutuhkan. Jangan hanya mengandalkan penyembunyian tombol atau proteksi halaman frontend.

---

## 10. Struktur Halaman dan Navigasi

### 10.1 Halaman publik

| Route | Halaman | Akses |
|---|---|---|
| `/` | Landing page | Publik |
| `/login` | Login | Publik |
| `/register` | Registrasi | Publik |
| `/facilities` | Katalog fasilitas aktif | Publik |
| `/facilities/[id]` | Detail fasilitas | Publik |

### 10.2 Halaman User

| Route | Halaman | Akses |
|---|---|---|
| `/dashboard` | Ringkasan user | User |
| `/dashboard/reservations` | Daftar reservasi sendiri | User |
| `/dashboard/reservations/new` | Form reservasi | User |
| `/dashboard/reservations/[id]` | Detail reservasi sendiri | User |
| `/dashboard/notifications` | Notifikasi user | User |
| `/dashboard/profile` | Profil user | User |

### 10.3 Halaman Admin

| Route | Halaman | Akses |
|---|---|---|
| `/admin` | Dashboard admin | Admin |
| `/admin/facilities` | Daftar fasilitas | Admin |
| `/admin/facilities/new` | Tambah fasilitas | Admin |
| `/admin/facilities/[id]/edit` | Edit fasilitas | Admin |
| `/admin/reservations` | Semua reservasi | Admin |
| `/admin/reservations/[id]` | Detail dan approval | Admin |
| `/admin/notifications` | Notifikasi admin | Admin |

Jika memakai route group Next.js, struktur URL akhir harus tetap konsisten dengan daftar ini atau didokumentasikan bila ada perubahan.

---

## 11. Persyaratan Halaman dan Komponen

### 11.1 Landing page

- Navbar dengan logo Reservio, link fasilitas, login, dan CTA.
- Hero section dengan value proposition singkat.
- Bagian cara kerja dalam tiga langkah.
- Preview atau daftar beberapa fasilitas unggulan.
- Footer sederhana.

### 11.2 Katalog fasilitas

- Menampilkan card fasilitas aktif.
- Card menampilkan foto, nama, lokasi, kapasitas, dan CTA detail.
- Search berdasarkan nama/lokasi jika mudah diterapkan.
- Empty state bila tidak ada fasilitas.

### 11.3 Detail fasilitas

- Foto fasilitas.
- Nama, lokasi, kapasitas, deskripsi.
- Form atau CTA untuk memilih tanggal dan jam.
- Ringkasan ketersediaan berdasarkan reservasi aktif (`pending` dan `approved`).
- Tombol reservasi mengarahkan user login jika belum terautentikasi.

### 11.4 Form reservasi

Field minimum:

- Fasilitas (terisi dari halaman detail atau dapat dipilih).
- Tanggal reservasi.
- Jam mulai.
- Jam selesai.
- Jumlah peserta.
- Tujuan reservasi.

Tampilkan validasi field dan ringkasan sebelum submit. Setelah berhasil, tampilkan konfirmasi bahwa permintaan berstatus pending.

### 11.5 Dashboard User

Tampilkan:

- Sapaan dan nama user.
- Jumlah reservasi berdasarkan status.
- Reservasi terbaru.
- CTA untuk membuat reservasi baru.
- Shortcut ke notifikasi dan riwayat.

### 11.6 Dashboard Admin

Tampilkan statistik sederhana:

- Total fasilitas aktif.
- Total reservasi.
- Reservasi pending.
- Reservasi approved.
- Daftar permintaan reservasi terbaru.

Statistik harus berasal dari data database, bukan angka hardcoded.

### 11.7 Manajemen fasilitas

- Tabel atau daftar fasilitas.
- Tambah fasilitas.
- Edit fasilitas.
- Aktifkan/nonaktifkan fasilitas.
- Hapus fasilitas hanya jika aman terhadap histori reservasi.
- Validasi nama, lokasi, dan kapasitas.

### 11.8 Manajemen reservasi Admin

- Daftar semua reservasi.
- Filter berdasarkan status dan tanggal jika mudah diterapkan.
- Detail user, fasilitas, tanggal, jam, jumlah peserta, dan tujuan.
- Tombol approve/reject hanya muncul untuk status pending.
- Catatan admin opsional saat memproses.
- Dialog konfirmasi sebelum perubahan status.

### 11.9 Notifikasi

- Ikon/badge jumlah notifikasi belum dibaca.
- Daftar notifikasi dengan waktu, judul, dan pesan.
- Aksi tandai dibaca.
- Klik notifikasi dapat membuka detail reservasi terkait.

---

## 12. UI/UX dan Design System

### 12.1 Arah visual

Gunakan gaya **minimalis, Apple-inspired, clean, dan premium**. Prioritaskan keterbacaan dan hierarki visual, bukan efek dekoratif.

Prinsip:

- Banyak whitespace dan layout yang rapi.
- Tipografi jelas dan konsisten.
- Komponen sederhana dengan radius moderat.
- Bayangan tipis jika dibutuhkan.
- Hindari gradient berlebihan, glassmorphism berat, animasi yang tidak perlu, dan card bersarang berlebihan.
- UI harus terasa seperti produk SaaS modern dan tetap fungsional.

### 12.2 Design tokens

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

Font: Inter atau Geist. Gunakan satu keluarga font secara konsisten.

### 12.3 Komponen visual

- Sidebar minimalis untuk dashboard.
- Header halaman dengan judul dan konteks.
- Summary cards.
- Tabel sederhana dengan filter.
- Status badges: pending, approved, rejected, cancelled.
- Form dengan label dan helper text.
- Modal/dialog konfirmasi.
- Toast atau inline feedback untuk sukses/error.
- Skeleton/loading state dan empty state.

### 12.4 Responsive behavior

- Sidebar dapat menjadi drawer pada layar mobile.
- Grid card fasilitas menyesuaikan ukuran layar.
- Tabel admin dapat digulir horizontal atau berubah menjadi card list.
- Form menggunakan satu kolom pada mobile.

---

## 13. Teknologi yang Digunakan

Gunakan stack berikut kecuali ada kendala teknis yang jelas:

| Area | Teknologi |
|---|---|
| Framework | Next.js (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Icons | Lucide |
| Backend/database | Supabase + PostgreSQL |
| Authentication | Supabase Auth |
| File storage | Supabase Storage |
| Charts | Recharts (hanya untuk grafik dashboard bila diperlukan) |
| Runtime aplikasi | Local development (`npm run dev`, `http://localhost:3000`) |

### 13.1 Target runtime dan batas deployment

Proyek ini merupakan tugas kuliah dan target akhirnya adalah aplikasi yang berjalan pada komputer developer melalui `http://localhost:3000`. Hosting dan deployment bukan bagian dari scope maupun acceptance criteria. Jangan menambahkan konfigurasi Vercel, domain, CI/CD, atau layanan monitoring produksi.

Untuk menjaga Auth, PostgreSQL, dan RLS tetap sesuai stack yang dipilih, gunakan satu **Supabase development project khusus** yang tidak berisi data produksi. Supabase menjadi layanan development untuk database/auth/storage, sedangkan aplikasi Next.js tetap berjalan lokal. Jangan menghubungkan aplikasi ke project Supabase produksi. Jika owner meminta seluruh service berjalan offline di komputer, itu merupakan perubahan setup tersendiri dan harus disepakati sebelum menambahkan Supabase CLI/Docker.

### 13.2 Prinsip implementasi

- Gunakan Next.js App Router dan TypeScript.
- Gunakan server components secara default; gunakan client components hanya untuk interaksi yang memerlukannya.
- Pisahkan komponen presentasi, validasi, business logic, dan akses database.
- Gunakan Supabase SSR pattern yang sesuai untuk autentikasi pada Next.js.
- Jalankan aplikasi hanya pada local development. Tidak ada hosting atau deployment dalam scope tugas ini.
- Simpan konfigurasi lokal pada `.env.local`; sediakan `.env.example` tanpa nilai secret.
- Jangan commit file `.env`, `.env.local`, atau secret ke repository.
- Jangan mengekspos service-role key di client bundle.
- Gunakan reusable components untuk button, input, modal, status badge, table, dan layout.
- Hindari mock data untuk fitur yang sudah terhubung ke database. Mock/seed data boleh digunakan hanya untuk demo awal dan harus diberi label jelas.

### 13.3 Environment variables

Buat `.env.example` dan gunakan `.env.local` untuk konfigurasi mesin developer. Variabel minimal:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Tambahkan secret server-side hanya jika benar-benar diperlukan. Jangan menuliskan nilai secret dalam source code atau dokumentasi. File `.env.local` dipakai hanya pada mesin developer; commit `.env.example` dengan placeholder.

---

## 14. Struktur Proyek yang Disarankan

Struktur ini adalah pedoman, bukan alasan untuk membuat abstraksi berlebihan.

```text
reservio/
├── app/
│   ├── (public)/
│   │   ├── page.tsx
│   │   ├── facilities/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (user)/
│   │   └── dashboard/
│   │       ├── page.tsx
│   │       ├── reservations/
│   │       ├── notifications/
│   │       └── profile/
│   ├── admin/
│   │   ├── page.tsx
│   │   ├── facilities/
│   │   └── reservations/
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── ui/
│   ├── layout/
│   ├── facilities/
│   ├── reservations/
│   └── dashboard/
├── lib/
│   ├── supabase/
│   ├── auth/
│   ├── validations/
│   └── utils/
├── services/
│   ├── facilities.ts
│   ├── reservations.ts
│   └── notifications.ts
├── types/
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── public/
└── README.md
```

Coding agent boleh menyesuaikan struktur berdasarkan konvensi Next.js yang dipakai, tetapi tanggung jawab kode harus tetap terpisah dan mudah ditelusuri.

---

## 15. Testing dan Acceptance Criteria

Fitur tidak dianggap selesai hanya karena tampilannya muncul. Pastikan aksi benar-benar tersimpan dan hasilnya sesuai role.

| ID | Skenario uji | Hasil yang diharapkan |
|---|---|---|
| TC-01 | User registrasi dengan data valid | Akun dibuat dan role otomatis `user` |
| TC-02 | User mencoba mengirim role `admin` saat registrasi | Role tetap `user` atau request ditolak |
| TC-03 | Login dengan kredensial valid | User diarahkan ke dashboard sesuai role |
| TC-04 | Login dengan password salah | Pesan error ditampilkan, tidak login |
| TC-05 | User membuka route admin | Akses ditolak/dialihkan |
| TC-06 | User mencoba membaca reservasi orang lain | Data tidak tersedia/akses ditolak |
| TC-07 | Admin menambah fasilitas valid | Fasilitas tersimpan dan tampil sesuai status |
| TC-08 | Admin mengubah kapasitas fasilitas | Data fasilitas diperbarui |
| TC-09 | User mengajukan reservasi valid | Reservasi tersimpan dengan status pending |
| TC-10 | User memilih waktu yang overlap dengan pending | Sistem menolak reservasi |
| TC-11 | User memilih waktu yang overlap dengan approved | Sistem menolak reservasi |
| TC-12 | User memilih waktu tepat setelah reservasi selesai | Sistem mengizinkan jika tidak ada konflik lain |
| TC-13 | Jumlah peserta melebihi kapasitas | Sistem menolak reservasi |
| TC-14 | Jam selesai sama/lebih awal dari jam mulai | Sistem menolak reservasi |
| TC-15 | Tanggal reservasi di masa lalu | Sistem menolak reservasi |
| TC-16 | Admin approve reservasi pending | Status menjadi approved dan user mendapat notifikasi |
| TC-17 | Admin reject reservasi pending | Status menjadi rejected dan user mendapat notifikasi |
| TC-18 | User membatalkan reservasi pending miliknya | Status menjadi cancelled |
| TC-19 | User membatalkan reservasi milik orang lain | Akses ditolak |
| TC-20 | User membuka riwayat reservasi | Hanya reservasi miliknya yang tampil |
| TC-21 | Fasilitas inactive dibuka dari katalog | Tidak tampil/ tidak dapat dipesan oleh user |
| TC-22 | Notifikasi user dibuka user lain | Akses ditolak |
| TC-23 | User mencoba mengubah `profiles.role` menjadi `admin` lewat API langsung | Ditolak oleh database/authorization |
| TC-24 | User mencoba insert reservasi langsung dengan status `approved` atau `user_id` orang lain | Ditolak; pembuatan reservasi hanya melalui operasi tepercaya |
| TC-25 | User mencoba mengubah `reservations.status` langsung lewat API | Ditolak; perubahan status hanya melalui operasi khusus |
| TC-26 | User mencoba menandai notifikasi milik user lain sebagai dibaca | Ditolak oleh database/authorization |

### 15.1 Acceptance criteria produk

MVP siap dipresentasikan apabila:

- Semua skenario penting di atas lulus, terutama autentikasi, pembatasan role, dan double booking.
- Tidak ada secret di frontend atau repository.
- Tidak ada akses lintas user pada data pribadi.
- Semua halaman utama memiliki loading, error, dan empty state yang layak.
- Aplikasi berjalan pada desktop dan mobile.
- Proses demo dapat dijalankan dari login User, membuat reservasi, login Admin, memproses reservasi, lalu kembali ke User untuk melihat hasilnya.

---

## 16. Roadmap Implementasi

**Batas delivery:** proyek ini hanya perlu berjalan pada local development. Tidak ada requirement hosting, domain publik, Vercel, atau deployment.

Roadmap di bawah adalah ringkasan tingkat tinggi. Penomoran fase eksekusi yang normatif adalah Fase 0–7 di `project-brief.md`; jangan membuat fase paralel atau menganggap tabel ringkasan ini sebagai penomoran fase lain. Detail dependency dan quality gate ada di Project Brief.

Estimasi awal: 10–14 hari dengan asumsi sekitar 3–5 jam pengerjaan per hari. Ini perkiraan perencanaan, bukan deadline teknis yang dijamin.

| Fase | Estimasi | Pekerjaan | Output |
|---|---:|---|---|
| 1. Setup & database | Hari 1–2 | Setup Next.js, TypeScript, Tailwind, Supabase, schema, RLS awal | Project berjalan dan database siap |
| 2. Auth & roles | Hari 3–4 | Register, login, logout, profile, role guard | Autentikasi dan authorization |
| 3. Facility management | Hari 5–6 | CRUD fasilitas, upload foto, katalog, detail | Fasilitas dapat dikelola |
| 4. Reservation core | Hari 7–9 | Form, availability check, anti-overlap, approval/rejection, cancellation | Alur reservasi end-to-end |
| 5. Dashboard & notifications | Hari 10–11 | Dashboard role, history, statistik ringkas, in-app notifications | Dashboard lengkap |
| 6. QA & local demo | Hari 12–14 | Testing, bug fixing, responsive polish, dokumentasi setup lokal, dan persiapan demo localhost | Aplikasi siap didemonstrasikan secara lokal |

### Prioritas pengerjaan

Urutan yang disarankan:

1. Database schema dan RLS.
2. Authentication dan role authorization.
3. CRUD fasilitas.
4. Reservation creation dan validasi konflik.
5. Admin approval/rejection.
6. Riwayat dan notifikasi.
7. Dashboard dan visual polish.
8. Testing dan persiapan demo lokal.

Jangan menghabiskan waktu mempercantik dashboard sebelum proses reservasi dan validasi konflik bekerja dengan benar.

---

## 17. Data Demo yang Disarankan

Gunakan data fiktif yang konsisten untuk demonstrasi.

Contoh fasilitas:

| Nama | Lokasi | Kapasitas | Status |
|---|---|---:|---|
| Meeting Room A | Gedung A, Lantai 1 | 10 | active |
| Meeting Room B | Gedung A, Lantai 2 | 15 | active |
| Classroom 101 | Gedung B, Lantai 1 | 40 | active |
| Computer Lab 01 | Gedung C, Lantai 2 | 30 | active |
| Studio Kreatif | Gedung D, Lantai 1 | 12 | inactive |

Gunakan akun demo User dan Admin hanya pada lingkungan development/demo. Jangan memasukkan password demo atau secret ke repository.

---

## 18. Panduan untuk Coding Agent

Ikuti panduan ini saat mengerjakan repository:

1. **Baca PRD sampai selesai sebelum mengubah atau membuat file.** Gunakan dokumen ini sebagai source of truth kebutuhan produk.
2. Periksa kondisi repository terlebih dahulu. Jangan menimpa implementasi yang sudah ada tanpa memahami struktur dan tujuannya.
3. Implementasikan MVP sesuai urutan roadmap. Jangan membangun fitur out-of-scope.
4. Jika ada detail kecil yang belum ditentukan, pilih pendekatan paling sederhana, aman, dan konsisten dengan PRD. Catat asumsi penting di README.
5. Jangan mengarang integrasi eksternal atau mengklaim fitur selesai bila belum berjalan.
6. Jangan menggunakan data hardcoded untuk menggantikan operasi database pada fitur inti.
7. Terapkan authorization di server dan RLS di database. Jangan menganggap route guard frontend cukup untuk keamanan.
8. Pastikan validasi konflik jadwal aman terhadap request bersamaan.
9. Setelah setiap fase, jalankan lint, type-check, dan test yang tersedia. Perbaiki error sebelum lanjut.
10. Buat atau perbarui migration SQL untuk perubahan schema. Untuk database development, semua perubahan schema harus direpresentasikan melalui migration yang dapat direproduksi.
11. Sediakan seed data untuk development jika membantu proses demo.
12. Perbarui README dengan cara setup lokal, environment variables, migration, seed, pembuatan akun admin development, dan cara menjalankan demo di localhost.
13. Jika ada konflik antara keinginan visual dan kebutuhan fungsional, prioritaskan keamanan, konsistensi data, dan fungsionalitas.
14. Jangan menyimpan password, service-role key, token, atau secret dalam source code.

### Definition of Done

Sebuah fitur dinyatakan selesai hanya jika:

- UI tersedia dan sesuai design direction.
- Data tersimpan/diambil dari backend yang benar.
- Validasi client dan server tersedia sesuai kebutuhan.
- Hak akses telah diuji.
- Loading, empty, success, dan error state ditangani.
- Tidak ada error lint/type-check terkait perubahan tersebut.
- Kriteria penerimaan fitur terpenuhi.

---

## 19. Keputusan Produk yang Tidak Boleh Diubah Tanpa Alasan

- Nama produk adalah **Reservio**.
- Produk adalah sistem reservasi ruangan/fasilitas berbasis web.
- Target contoh penggunaan adalah lingkungan kampus/kantor.
- Hanya ada dua role MVP: `user` dan `admin`.
- Approval dilakukan manual oleh admin.
- Status `pending` dan `approved` memblokir jadwal.
- Status `rejected` dan `cancelled` tidak memblokir jadwal.
- Pembayaran online tidak termasuk MVP.
- Notifikasi hanya in-app pada MVP.
- Arah desain adalah minimalis, clean, Apple-inspired.
- Stack utama: Next.js, TypeScript, Tailwind CSS, Supabase, PostgreSQL.
- Fitur opsional tidak boleh menggeser penyelesaian alur reservasi inti.

## 20. Dokumen Pendukung dan Diagram Sistem

PRD ini memuat kebutuhan produk, aturan bisnis, dan spesifikasi skema database. Coding agent wajib membaca dokumen pendukung berikut sebelum implementasi:

- `AGENTS.md` — instruksi pintu masuk, urutan baca, dan aturan kerja agent.
- `project-brief.md` — fase pengerjaan, dependency, checklist, dan quality gate.
- `docs/system-design.md` — diagram konteks, arsitektur sistem, use case, activity/user flow, sequence diagram, ERD pendamping, state diagram reservasi, routing map, kontrak operasi backend, matriks RLS, dan keputusan teknis.

Diagram ERD pada dokumen ini dan `docs/system-design.md` harus selalu konsisten dengan skema empat tabel MVP: `profiles`, `facilities`, `reservations`, dan `notifications`, serta referensi ke `auth.users` milik Supabase Auth. Jika skema berubah, perbarui PRD, diagram, dan migration dalam perubahan yang sama.

Dokumen pendukung tidak boleh memperluas scope MVP yang ditetapkan di PRD. Jika terjadi konflik kebutuhan, aturan bisnis dalam PRD menjadi acuan; rincian teknis yang belum dijelaskan PRD mengikuti `docs/system-design.md`. Laporkan konflik yang berdampak pada keamanan, integritas data, atau scope sebelum melakukan perubahan.

**Akhir PRD.**
