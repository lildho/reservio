# Reservio — System Design & Diagrams

> Dokumen teknis pendamping `prd.md`. Dokumen ini menjelaskan diagram sistem, alur interaksi, kontrak operasi backend, dan model authorization. Dokumen ini tidak memperluas scope MVP.
>
> **Sumber kebenaran:** `prd.md` tetap menjadi acuan utama kebutuhan dan aturan bisnis. Dokumen ini adalah acuan diagram dan rincian desain teknis yang belum cukup detail di PRD. `project-brief.md` mengatur urutan pengerjaan.

## 1. Konteks dan prinsip desain

### 1.1 Scope MVP

- Produk: sistem reservasi ruangan/fasilitas berbasis web untuk simulasi lingkungan kampus/kantor.
- Role aplikasi: `user` dan `admin` saja.
- Tabel aplikasi inti: `profiles`, `facilities`, `reservations`, `notifications`.
- Auth: Supabase Auth. Password tidak disimpan di tabel aplikasi.
- Database: PostgreSQL melalui satu Supabase development project khusus (bukan project produksi).
- Runtime aplikasi: Next.js development server pada `http://localhost:3000`; tidak ada hosting atau deployment dalam scope tugas.
- Waktu operasional aplikasi: `Asia/Jakarta` (WIB).
- Tanggal reservasi disimpan sebagai `DATE`; jam mulai/selesai sebagai `TIME`. Nilai tersebut ditafsirkan sebagai waktu lokal WIB. Timestamp audit (`created_at`, `updated_at`) disimpan sebagai `TIMESTAMPTZ`.
- Reservasi `pending` dan `approved` memblokir slot. `rejected` dan `cancelled` tidak memblokir slot.
- Tidak ada pembayaran, integrasi eksternal, recurring booking, maintenance scheduler, atau role tambahan pada MVP.

### 1.2 Diagram konteks sistem

```mermaid
flowchart LR
    U[User] -->|Cari fasilitas, cek jadwal, ajukan reservasi| R[Reservio Web App]
    A[Admin] -->|Kelola fasilitas, proses reservasi| R
    R <-->|Session dan identitas| AUTH[Supabase Auth]
    R <-->|Query aman, RPC, RLS| DB[(Supabase PostgreSQL)]
    R <-->|Foto fasilitas opsional| STORAGE[Supabase Storage]
    DB -->|Status dan notifikasi| R
```

### 1.3 System architecture diagram

```mermaid
flowchart TB
    subgraph CLIENT[Browser]
        UI[Next.js UI\nPublic, User Dashboard, Admin Dashboard]
    end

    subgraph APP[Next.js Application]
        PAGES[App Router Pages / Layouts]
        ACTIONS[Server Actions / Route Handlers]
        SERVICES[Domain Services\nAuth, Facilities, Reservations, Notifications]
        VALIDATION[Input Validation\nTypeScript + Schema Validation]
    end

    subgraph SUPABASE[Supabase Platform]
        AUTH[Supabase Auth]
        DB[(PostgreSQL)]
        RLS[RLS Policies]
        RPC[Database RPC / Transactions]
        STORAGE[Storage Bucket\nfacility-images - optional]
    end

    UI --> PAGES
    PAGES --> ACTIONS
    ACTIONS --> SERVICES
    SERVICES --> VALIDATION
    SERVICES <--> AUTH
    SERVICES <--> DB
    DB --- RLS
    SERVICES --> RPC
    RPC <--> DB
    SERVICES <--> STORAGE
```

### 1.4 Local development runtime diagram

```mermaid
flowchart LR
    DEV[Developer] -->|npm run dev| NEXT["Next.js Dev Server<br/>http://localhost:3000"]
    B[Browser] -->|localhost:3000| NEXT
    ENV[".env.local<br/>local machine only"] -.-> NEXT
    NEXT -->|user-scoped session and requests| SUPA[Dedicated Supabase Development Project]
    SUPA --> AUTH[Supabase Auth]
    SUPA --> DB[(PostgreSQL Database)]
    SUPA --> STORAGE["Storage Bucket<br/>optional facility-images"]
```

- Aplikasi Next.js hanya dijalankan di komputer developer melalui `npm run dev` pada `http://localhost:3000`.
- Supabase digunakan sebagai layanan backend development khusus untuk Auth, PostgreSQL, dan Storage. Jangan gunakan project Supabase produksi atau data produksi.
- Konfigurasi koneksi disimpan pada `.env.local` di mesin developer. Commit hanya `.env.example` dengan placeholder.
- Tidak ada Vercel, hosting aplikasi, domain publik, CI/CD, atau deployment dalam scope UAS.
- `SUPABASE_SERVICE_ROLE_KEY` tidak boleh ditempatkan pada variable `NEXT_PUBLIC_` atau dikirim ke browser.

**Catatan batas lokal:** istilah *local development* pada proyek ini berarti aplikasi web dan proses demo berjalan pada localhost. Supabase development project merupakan layanan backend development tersendiri. Menjalankan seluruh stack Supabase secara offline melalui CLI/Docker bukan kebutuhan MVP dan hanya boleh ditambahkan jika pemilik proyek memintanya.

**Batas tanggung jawab:**

- Browser menangani presentasi, interaksi, dan validasi awal untuk UX.
- Next.js server menangani session, authorization untuk route/action, validasi input, dan pemanggilan operasi backend.
- PostgreSQL/RLS menjadi batas keamanan data. Jangan mengandalkan penyembunyian tombol atau route guard frontend.
- Operasi yang memengaruhi status reservasi dan konflik jadwal harus atomik di database.
- Service-role key tidak boleh dikirim ke browser atau disimpan di repository.

## 2. Aktor dan Use Case

### 2.1 Use Case Diagram

```mermaid
flowchart LR
    USER[User]
    ADMIN[Admin]

    subgraph SYSTEM[Reservio]
        UC1((Registrasi))
        UC2((Login / Logout))
        UC3((Lihat katalog fasilitas))
        UC4((Lihat detail fasilitas))
        UC5((Cek ketersediaan))
        UC6((Ajukan reservasi))
        UC7((Lihat reservasi sendiri))
        UC8((Batalkan reservasi pending))
        UC9((Lihat / tandai notifikasi))
        UC10((Kelola fasilitas))
        UC11((Lihat semua reservasi))
        UC12((Approve / Reject reservasi))
        UC13((Lihat dashboard dan statistik))
    end

    USER --> UC1
    USER --> UC2
    USER --> UC3
    USER --> UC4
    USER --> UC5
    USER --> UC6
    USER --> UC7
    USER --> UC8
    USER --> UC9

    ADMIN --> UC2
    ADMIN --> UC9
    ADMIN --> UC10
    ADMIN --> UC11
    ADMIN --> UC12
    ADMIN --> UC13
```

### 2.2 Matriks aktor dan hak akses

| Kapabilitas | Public | User | Admin |
|---|:---:|:---:|:---:|
| Melihat fasilitas aktif | Ya | Ya | Ya |
| Melihat fasilitas nonaktif | Tidak | Tidak | Ya |
| Registrasi akun | Ya | - | Tidak melalui registrasi publik |
| Login/logout | - | Ya | Ya |
| Membuat reservasi | Tidak | Ya | Tidak sebagai admin pada MVP |
| Melihat reservasi sendiri | Tidak | Ya | Ya, jika admin juga memiliki akun user biasa tidak diperlukan untuk MVP |
| Melihat seluruh reservasi | Tidak | Tidak | Ya |
| Membatalkan reservasi pending milik sendiri | Tidak | Ya | Tidak |
| Approve/reject reservasi pending | Tidak | Tidak | Ya |
| CRUD fasilitas | Tidak | Tidak | Ya |
| Melihat notifikasi sendiri | Tidak | Ya | Ya |
| Menandai notifikasi sendiri sebagai dibaca | Tidak | Ya | Ya |

Catatan: Admin adalah role pengelola sistem, bukan role pemesan pada MVP. Jika implementasi kelak mengizinkan admin juga memesan sebagai user, keputusan itu harus dicatat sebagai perubahan scope.

## 3. Activity / User Flow Diagrams

### 3.1 Alur user mengajukan reservasi

```mermaid
flowchart TD
    START([Mulai]) --> AUTH{Sudah login?}
    AUTH -->|Belum| LOGIN[Login / Registrasi]
    LOGIN --> CATALOG
    AUTH -->|Sudah| CATALOG[Katalog fasilitas]
    CATALOG --> DETAIL[Pilih dan lihat detail fasilitas]
    DETAIL --> FORM[Isi tanggal, jam, peserta, tujuan]
    FORM --> CLIENTCHECK{Validasi awal lolos?}
    CLIENTCHECK -->|Tidak| FIX[Tampilkan pesan validasi]
    FIX --> FORM
    CLIENTCHECK -->|Ya| SUBMIT[Kirim permintaan ke server]
    SUBMIT --> SERVERCHECK{Validasi server dan slot lolos?}
    SERVERCHECK -->|Tidak| CONFLICT[Tampilkan konflik / kesalahan]
    CONFLICT --> FORM
    SERVERCHECK -->|Ya| CREATE[Buat reservasi pending]
    CREATE --> NOTIF[Buat notifikasi user dan admin]
    NOTIF --> RESULT[Tampilkan konfirmasi dan detail reservasi]
    RESULT --> END([Selesai])
```

### 3.2 Alur admin memproses reservasi

```mermaid
flowchart TD
    START([Mulai]) --> LOGIN[Admin login]
    LOGIN --> LIST[Buka daftar reservasi]
    LIST --> DETAIL[Buka detail reservasi pending]
    DETAIL --> DECISION{Keputusan admin}
    DECISION -->|Approve| ACTIVE{Fasilitas masih aktif?}
    ACTIVE -->|Tidak| ERROR[Tampilkan bahwa reservasi tidak dapat disetujui]
    ERROR --> DETAIL
    ACTIVE -->|Ya| APPROVE[Set status approved]
    DECISION -->|Reject| REJECT[Set status rejected]
    APPROVE --> NOTIF[Buat notifikasi untuk user]
    REJECT --> NOTIF
    NOTIF --> UPDATE[Perbarui daftar dan dashboard]
    UPDATE --> END([Selesai])
```

### 3.3 Alur pembatalan oleh user

```mermaid
flowchart TD
    START([Mulai]) --> OPEN[User membuka detail reservasi miliknya]
    OPEN --> CHECK{Status masih pending?}
    CHECK -->|Tidak| DENY[Tombol batal tidak tersedia / operasi ditolak]
    CHECK -->|Ya| CONFIRM[User mengonfirmasi pembatalan]
    CONFIRM --> SERVER[Server memvalidasi pemilik dan status]
    SERVER --> UPDATE[Ubah status menjadi cancelled]
    UPDATE --> NOTIF[Buat notifikasi untuk admin]
    NOTIF --> RELEASE[Slot kembali tersedia]
    RELEASE --> END([Selesai])
```

## 4. Sequence Diagrams

### 4.1 Sequence: pembuatan reservasi

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Browser
    participant Next as Next.js Server
    participant Auth as Supabase Auth
    participant DB as PostgreSQL / RPC

    User->>Browser: Isi form reservasi dan submit
    Browser->>Next: Kirim data reservasi
    Next->>Auth: Validasi session
    Auth-->>Next: Identitas user terautentikasi
    Next->>Next: Validasi format input
    Next->>DB: Panggil create_reservation(...)
    DB->>DB: Ambil auth.uid() dan lock fasilitas
    DB->>DB: Validasi status, kapasitas, tanggal, jam
    DB->>DB: Cek overlap pending/approved
    alt Slot tersedia
        DB->>DB: Insert reservation status pending
        DB->>DB: Insert notifikasi user dan admin
        DB-->>Next: Reservation created
        Next-->>Browser: Success + data reservasi
        Browser-->>User: Tampilkan konfirmasi pending
    else Slot bentrok atau input tidak valid
        DB-->>Next: Error terstruktur
        Next-->>Browser: Conflict / validation error
        Browser-->>User: Tampilkan pesan dan minta pilih jadwal lain
    end
```

### 4.2 Sequence: approval atau rejection admin

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant Browser
    participant Next as Next.js Server
    participant Auth as Supabase Auth
    participant DB as PostgreSQL / RPC

    Admin->>Browser: Pilih approve/reject dan catatan
    Browser->>Next: Kirim keputusan
    Next->>Auth: Validasi session
    Auth-->>Next: Identitas admin
    Next->>DB: Panggil review_reservation(id, decision, note)
    DB->>DB: Validasi auth.uid() memiliki role admin
    DB->>DB: Lock reservasi dan cek status masih pending
    alt Approve dan fasilitas masih aktif
        DB->>DB: Ubah status menjadi approved
        DB->>DB: Buat notifikasi untuk pemesan
        DB-->>Next: Updated approved
    else Reject
        DB->>DB: Ubah status menjadi rejected
        DB->>DB: Buat notifikasi untuk pemesan
        DB-->>Next: Updated rejected
    else Tidak valid / sudah diproses / fasilitas nonaktif untuk approval
        DB-->>Next: Error terstruktur
    end
    Next-->>Browser: Hasil operasi
    Browser-->>Admin: Perbarui status dan tampilkan feedback
```

### 4.3 Sequence: pembatalan reservasi

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Browser
    participant Next as Next.js Server
    participant DB as PostgreSQL / RPC

    User->>Browser: Konfirmasi pembatalan
    Browser->>Next: Kirim reservation_id
    Next->>DB: Panggil cancel_reservation(id)
    DB->>DB: Validasi auth.uid() = reservation.user_id
    DB->>DB: Pastikan status masih pending
    alt Pemilik cocok dan status pending
        DB->>DB: Update status menjadi cancelled
        DB->>DB: Buat notifikasi untuk admin
        DB-->>Next: Cancelled
        Next-->>Browser: Success
    else Bukan pemilik atau status bukan pending
        DB-->>Next: Operation rejected
        Next-->>Browser: Error
    end
```

## 5. Entity Relationship Diagram (ERD)

Skema kolom dan constraint normatif tetap didefinisikan pada bagian Database di `prd.md`. Diagram di bawah harus selalu konsisten dengan empat tabel MVP tersebut.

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
        timestamptz created_at
        timestamptz updated_at
    }
    FACILITIES {
        uuid id PK
        varchar name
        varchar location
        integer capacity
        text description
        text image_url
        varchar status
        timestamptz created_at
        timestamptz updated_at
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
        timestamptz created_at
        timestamptz updated_at
    }
    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        uuid reservation_id FK
        varchar title
        text message
        boolean is_read
        timestamptz created_at
    }
```

### 5.1 Relasi dan aturan referensial

| Relasi | Kardinalitas | Aturan |
|---|---|---|
| `auth.users` → `profiles` | 1:1 | `profiles.id` adalah PK sekaligus FK ke `auth.users.id`; profile dihapus jika akun Auth dihapus |
| `profiles` → `reservations` | 1:N | `reservations.user_id` mengacu ke pemilik; jangan menghapus histori secara tidak sengaja |
| `facilities` → `reservations` | 1:N | Fasilitas yang punya histori reservasi dinonaktifkan, bukan dihapus permanen |
| `profiles` → `notifications` | 1:N | `notifications.user_id` adalah penerima |
| `reservations` → `notifications` | 0..1 : 0..N | `notifications.reservation_id` boleh null untuk notifikasi umum |

Rekomendasi foreign key: gunakan `ON DELETE RESTRICT` untuk `reservations.facility_id` dan `reservations.user_id` agar histori tidak hilang. Gunakan `ON DELETE SET NULL` untuk `notifications.reservation_id` jika reservasi dapat dihapus secara sah. Penetapan final harus ada pada migration dan konsisten dengan PRD.

**Penetapan final (migration `20261127000100_core_schema.sql`):** `profiles.id → auth.users.id` ON DELETE CASCADE; `reservations.user_id → profiles.id` dan `reservations.facility_id → facilities.id` ON DELETE RESTRICT; `notifications.user_id → profiles.id` ON DELETE CASCADE; `notifications.reservation_id → reservations.id` ON DELETE SET NULL. Akibatnya akun yang memiliki histori reservasi tidak dapat dihapus tanpa menangani histori tersebut terlebih dahulu.

## 6. Reservation State Diagram

```mermaid
stateDiagram-v2
    [*] --> Pending: User mengajukan reservasi
    Pending --> Approved: Admin approve
    Pending --> Rejected: Admin reject
    Pending --> Cancelled: Pemilik membatalkan
    Approved --> [*]
    Rejected --> [*]
    Cancelled --> [*]

    note right of Pending
      Memblokir jadwal
      Menunggu keputusan admin
    end note
    note right of Approved
      Memblokir jadwal
      Status final pada MVP
    end note
    note right of Rejected
      Tidak memblokir jadwal
      Status final pada MVP
    end note
    note right of Cancelled
      Tidak memblokir jadwal
      Status final pada MVP
    end note
```

**Transisi yang dilarang pada MVP:** `approved → cancelled`, `rejected → pending`, `cancelled → pending`, `approved → rejected`, dan perubahan status final lainnya. Perubahan status hanya melalui operasi server/database yang diotorisasi.

## 7. Backend Operation Contracts

Nama operasi berikut adalah kontrak logis yang disarankan. Coding agent boleh menyesuaikan nama atau membungkusnya dengan server action/API route, tetapi otorisasi, atomisitas, validasi, dan hasilnya harus sama.

| Operasi | Pemanggil | Input utama | Perilaku wajib |
|---|---|---|---|
| `create_reservation` | User terautentikasi | `facility_id`, `reservation_date`, `start_time`, `end_time`, `purpose`, `participant_count` | Mengambil pemilik dari `auth.uid()`, lock fasilitas, validasi semua aturan, cek overlap, insert `pending`, buat notifikasi dalam satu transaksi |
| `review_reservation` | Admin | `reservation_id`, `decision` (`approved`/`rejected`), `admin_note` opsional | Validasi role admin, lock reservasi, pastikan status `pending`, validasi fasilitas aktif jika approve, update status dan buat notifikasi pemilik dalam satu transaksi |
| `cancel_reservation` | User terautentikasi | `reservation_id` | Validasi pemilik dan status `pending`, ubah menjadi `cancelled`, buat notifikasi admin dalam satu transaksi |
| `mark_notification_read` | Penerima notifikasi | `notification_id` | Hanya mengubah `is_read` untuk notifikasi milik `auth.uid()` |
| `is_admin` | Internal database helper | Tidak ada input user | Mengembalikan true hanya jika profile milik `auth.uid()` memiliki role `admin` |

Contoh signature SQL yang disarankan (nama boleh disesuaikan selama kontraknya dipertahankan):

```sql
create_reservation(
  p_facility_id uuid,
  p_reservation_date date,
  p_start_time time,
  p_end_time time,
  p_purpose text,
  p_participant_count integer
)

review_reservation(
  p_reservation_id uuid,
  p_decision text, -- approved | rejected
  p_admin_note text default null
)

cancel_reservation(p_reservation_id uuid)
mark_notification_read(p_notification_id uuid) returns boolean
mark_all_notifications_read() returns integer
is_admin() returns boolean
```

Panggil RPC menggunakan Supabase client yang membawa session user terautentikasi (user-scoped SSR/client), sehingga `auth.uid()` tetap merepresentasikan pemanggil. Jangan memakai service-role client untuk menggantikan identitas user pada operasi ini.

### 7.1 Syarat implementasi transaksi reservasi

Untuk `create_reservation`, lakukan langkah ini dalam satu transaksi PostgreSQL:

1. Pastikan `auth.uid()` tersedia; jangan menerima `user_id` dari browser sebagai sumber identitas.
2. Lock baris fasilitas dengan `SELECT ... FOR UPDATE` berdasarkan `facility_id`. Ini menyerialkan booking untuk fasilitas yang sama.
3. Pastikan fasilitas ditemukan dan `status = 'active'`.
4. Pastikan tanggal tidak di masa lalu menurut `Asia/Jakarta`.
5. Pastikan `start_time < end_time`.
6. Pastikan jumlah peserta berada pada rentang `1..facilities.capacity`.
7. Periksa overlap untuk fasilitas dan tanggal yang sama pada status `pending` atau `approved` menggunakan `new_start < existing_end AND new_end > existing_start`.
8. Jika tidak ada konflik, insert reservasi dengan `status = 'pending'` dan `user_id = auth.uid()`.
9. Insert notifikasi untuk user dan setiap akun admin.
10. Commit; jika salah satu langkah gagal, rollback seluruh operasi.

Panggilan availability di UI hanya bersifat informatif. Hasilnya tidak menjamin slot masih tersedia ketika submit. Pemeriksaan final harus selalu diulang di operasi atomik.

### 7.1.1 Implementasi (Fase 5)

Migration `20261128000200_reservation_operations.sql` mengimplementasikan `create_reservation`, `review_reservation`, `cancel_reservation`, dan `get_facility_availability` sebagai `SECURITY DEFINER` dengan `search_path = ''`. `mark_notification_read` diimplementasikan di Fase 6 (§7.1.2).

- Error bisnis dilempar sebagai SQLSTATE `P0001` dengan message berupa kode stabil: `not_authenticated`, `forbidden`, `invalid_input`, `facility_not_found`, `facility_inactive`, `past_date`, `past_time`, `invalid_time_range`, `invalid_participants`, `capacity_exceeded`, `invalid_purpose`, `slot_conflict`, `reservation_not_found`, `not_pending`, `invalid_decision`, `invalid_note`. `lib/validations/reservation.ts` memetakannya ke pesan Bahasa Indonesia.
- `create_reservation` hanya untuk profile ber-role `user` (matriks §2.2: admin bukan pemesan). Selain tanggal masa lalu, jam mulai yang sudah lewat pada hari ini (WIB) juga ditolak (`past_time`). Tujuan 10–500 karakter. Pelanggaran exclusion constraint (`23P01`) dipetakan ke `slot_conflict`.
- `cancel_reservation` memperlakukan reservasi milik orang lain sama dengan tidak ada (`reservation_not_found`) agar keberadaannya tidak bocor.
- `review_reservation` mengunci baris reservasi, menolak status selain `pending` (`not_pending`), menolak approve bila fasilitas nonaktif, dan menyertakan catatan admin (≤500 karakter) di notifikasi pemohon.
- `get_facility_availability(facility_id, date)` mengembalikan hanya `start_time`, `end_time`, `status` reservasi `pending`/`approved` pada fasilitas aktif, tanpa data pemesan. `EXECUTE` diberikan ke `anon` dan `authenticated`; hasilnya informatif.
- Server Action (`lib/reservations/actions.ts`) memanggil RPC dengan client sesi pengguna, bukan service-role.
- Pengujian: `tests/rls/reservations.test.ts` (13 skenario termasuk tiga request bersamaan untuk slot yang sama).

### 7.1.2 Implementasi notifikasi (Fase 6)

Migration `20261128000300_notification_operations.sql` menambahkan dua RPC `SECURITY DEFINER` dengan `search_path = ''`; `EXECUTE` hanya untuk `authenticated` (dicabut dari `public`/`anon`). Tabel `notifications` tetap tanpa grant `UPDATE` untuk klien.

- `mark_notification_read(p_notification_id)` mengubah `is_read = true` hanya bila `user_id = auth.uid()`. Notifikasi milik orang lain atau id yang tidak ada dijawab `notification_not_found` (P0001) agar keberadaannya tidak bocor. Mengembalikan `true`.
- `mark_all_notifications_read()` menandai semua notifikasi belum dibaca milik `auth.uid()` dan mengembalikan jumlah baris yang berubah.
- Pembuatan notifikasi tetap hanya di RPC reservasi (§7.1.1); judul yang dipakai: "Reservasi diajukan", "Permintaan reservasi baru" (setiap admin), "Reservasi disetujui", "Reservasi ditolak", "Reservasi dibatalkan" (setiap admin).
- UI (`lib/notifications/actions.ts`): klik item memanggil `mark_notification_read` lalu membuka `/dashboard/reservations/{id}` (user) atau `/admin/reservations/{id}` (admin); badge belum dibaca di header dan sidebar dihitung dari database.
- Angka dashboard memakai `count: exact, head: true` per status (tanpa batas baris PostgREST) dengan RLS sesi pengguna.
- Pengujian: `tests/rls/notifications.test.ts` (isi/penerima per event, mark-read hanya pemilik, mark-all tidak menyentuh penerima lain, akurasi hitungan) dan `tests/auth/dashboard.test.ts` (angka dashboard = record database, badge, inbox, profil).

### 7.2 Syarat implementasi `SECURITY DEFINER`

Jika RPC memakai `SECURITY DEFINER`:

- Tetapkan `search_path` secara eksplisit ke schema yang diperlukan; jangan membiarkan caller mengontrol search path.
- Validasi `auth.uid()` dan role di dalam function.
- Jangan percaya parameter pemilik atau role dari client.
- Cabut `EXECUTE` dari `PUBLIC` dan berikan hanya kepada role database yang relevan (`authenticated` untuk operasi user/admin yang sesuai).
- Gunakan owner function yang memang diperlukan untuk melewati RLS; batasi isi function hanya pada operasi yang dimaksud.
- Jangan mengembalikan data sensitif atau data user lain.
- Uji operasi lewat API Supabase dengan akun user dan admin yang berbeda.

Jika tidak memakai `SECURITY DEFINER`, alternatif server-side harus tetap memberi transaksi atomik tanpa mengekspos service-role key kepada browser.

## 8. RLS / Authorization Matrix

RLS wajib aktif pada semua tabel aplikasi. Matriks ini adalah perilaku minimum yang harus diuji.

| Tabel | Public/anon | User terautentikasi | Admin |
|---|---|---|---|
| `profiles` SELECT | Tidak | Hanya row sendiri | Row yang diperlukan untuk pengelolaan reservasi; pada MVP boleh seluruh profile |
| `profiles` INSERT | Tidak langsung | Tidak langsung; dibuat trigger/server-side | Tidak melalui UI |
| `profiles` UPDATE | Tidak | Hanya `full_name` milik sendiri; tidak boleh mengubah `id`, `email` sistem, atau `role` | Tidak melalui UI MVP |
| `profiles` DELETE | Tidak | Tidak | Tidak melalui UI MVP |
| `facilities` SELECT | Hanya `active` | Hanya `active` | Semua status |
| `facilities` INSERT/UPDATE/DELETE | Tidak | Tidak | Ya; delete dibatasi integritas referensial |
| `reservations` SELECT | Tidak | Hanya row milik sendiri | Semua reservasi |
| `reservations` INSERT | Tidak | Hanya lewat `create_reservation` | Tidak sebagai admin pada MVP |
| `reservations` UPDATE | Tidak | Hanya lewat `cancel_reservation` | Hanya lewat `review_reservation` |
| `reservations` DELETE | Tidak | Tidak | Tidak melalui UI MVP |
| `notifications` SELECT | Tidak | Hanya penerima | Hanya notifikasi yang ditujukan kepada admin tersebut |
| `notifications` INSERT | Tidak | Tidak langsung; dibuat operasi tepercaya | Tidak langsung; dibuat operasi tepercaya |
| `notifications` UPDATE | Tidak | Hanya lewat `mark_notification_read` untuk miliknya | Hanya lewat `mark_notification_read` untuk miliknya |
| `notifications` DELETE | Tidak | Tidak | Tidak melalui UI MVP |

**Penting untuk implementasi:** RLS tidak menggantikan pembatasan kolom. Jangan memberikan update bebas ke `profiles.role`, `reservations.status`, `reservations.user_id`, atau `notifications.user_id`. Gunakan RPC terbatas atau grant kolom yang sempit.

### 8.1 Helper admin

Jika policy perlu memeriksa role admin, gunakan helper database yang aman seperti `is_admin()` yang:

- Mengambil identitas langsung dari `auth.uid()`.
- Memeriksa `profiles.role = 'admin'`.
- Tidak menerima `user_id` arbitrer dari caller.
- Dirancang agar tidak menimbulkan recursive RLS ketika membaca `profiles` (misalnya helper `SECURITY DEFINER` dengan owner dan `search_path` yang dikontrol).

### 8.2 Implementasi RLS dan grant (Fase 2)

Migration `20261127000200_auth_profiles.sql` dan `20261127000300_rls_policies.sql` menerapkan matriks di atas dengan aturan berikut:

- Seluruh grant default Supabase untuk `anon` dan `authenticated` pada empat tabel dicabut, lalu diberikan kembali seminimal mungkin.
- `profiles`: `authenticated` hanya mendapat `SELECT` dan `UPDATE (full_name)`. Kolom `role`, `email`, dan `id` tidak dapat diubah lewat API. Profile dibuat oleh trigger `on_auth_user_created` (`handle_new_user`, `SECURITY DEFINER`) dengan role tetap `user`; `full_name` diambil dari metadata registrasi, kunci `role` di metadata diabaikan. Trigger `on_auth_user_email_changed` menjaga `profiles.email` sama dengan email Auth.
- `facilities`: `anon` dan `authenticated` mendapat `SELECT`; `INSERT`/`UPDATE` dibatasi ke kolom data fasilitas dan `DELETE` diberikan ke `authenticated`, lalu RLS membatasi ketiganya ke `is_admin()`.
- `reservations` dan `notifications`: `authenticated` hanya mendapat `SELECT`. Tidak ada grant `INSERT`/`UPDATE`/`DELETE`; perubahan hanya melalui RPC `SECURITY DEFINER` (Fase 5 dan 6).
- `is_admin()` adalah `SECURITY DEFINER` dengan `search_path = ''`. `EXECUTE` dicabut dari `PUBLIC`/`anon` dan diberikan ke `authenticated` karena policy RLS dievaluasi dengan hak pemanggil. Fungsi hanya mengungkap status admin milik pemanggil sendiri (peringatan advisor Supabase 0029 untuk fungsi ini disengaja).
- Pertahanan berlapis anti-overlap: exclusion constraint `reservations_no_overlap` (GiST, `btree_gist`) melarang dua reservasi `pending`/`approved` pada fasilitas yang sama dengan rentang `[start, end)` beririsan. `create_reservation` tetap melakukan lock dan pengecekan eksplisit; jika constraint tetap terpicu (SQLSTATE `23P01`), RPC harus memetakannya ke error konflik jadwal.
- Pengujian: `npm run test:rls` (21 skenario via API dengan sesi anon, dua user, dan admin) dan `supabase/snippets/verify-constraints.sql` (14 pemeriksaan constraint/FK yang di-rollback).

### 8.3 Storage foto fasilitas (Fase 4)

Migration `20261128000100_facility_images_storage.sql` membuat bucket `facility-images`:

- Bucket publik-baca: file dilayani lewat URL publik `/storage/v1/object/public/facility-images/...` tanpa policy `SELECT`. Batas 5 MB, MIME hanya `image/png`, `image/jpeg`, `image/webp`.
- Policy `storage.objects` untuk `SELECT`/`INSERT`/`UPDATE`/`DELETE` hanya untuk `authenticated` dengan `is_admin()`. User dan anon tidak dapat mengunggah, menghapus, atau me-list isi bucket lewat API.
- Upload dilakukan Server Action admin (`lib/facilities/actions.ts`) memakai client Supabase milik sesi admin (bukan service-role). Server memvalidasi ukuran dan signature file (PNG/JPEG/WebP), bukan hanya `file.type`.
- `facilities.image_url` menyimpan URL publik; path objek diturunkan kembali dari URL saat foto diganti/dihapus. Penghapusan objek lama bersifat best effort dan tidak membatalkan perubahan data.
- Hapus fasilitas: Server Action mengecek jumlah reservasi lebih dulu; FK `ON DELETE RESTRICT` (SQLSTATE `23503`) tetap menjadi pengaman terakhir dan dipetakan ke pesan "nonaktifkan saja".
- Pengujian: `tests/rls/storage.test.ts` (bagian dari `npm run test:rls`).

## 9. Routing dan Navigation Map

```mermaid
flowchart TD
    ROOT[/ / Landing Page] --> FAC[/facilities / Katalog]
    FAC --> DETAIL[/facilities/:id / Detail]
    ROOT --> LOGIN[/login]
    ROOT --> REGISTER[/register]
    DETAIL -->|Booking, perlu auth| LOGIN

    LOGIN -->|role user| UD[/dashboard / User Dashboard]
    REGISTER --> LOGIN
    UD --> UR[/dashboard/reservations]
    UD --> NEW[/dashboard/reservations/new]
    UR --> URD[/dashboard/reservations/:id]
    UD --> UN[/dashboard/notifications]
    UD --> UP[/dashboard/profile]

    LOGIN -->|role admin| AD[/admin / Admin Dashboard]
    AD --> AF[/admin/facilities]
    AF --> AFN[/admin/facilities/new]
    AF --> AFE[/admin/facilities/:id/edit]
    AD --> AR[/admin/reservations]
    AR --> ARD[/admin/reservations/:id]
    AD --> AN[/admin/notifications]
```

Route protection harus dilakukan di server. Rute yang tidak terdaftar tidak otomatis boleh diakses hanya karena link tidak ditampilkan.

### 9.1 Implementasi proteksi route (Fase 3)

| Lapisan | Lokasi | Perilaku |
|---|---|---|
| Proxy (optimistis) | `proxy.ts` → `lib/supabase/proxy.ts` | Menyegarkan cookie sesi Supabase (`getClaims`). Tanpa sesi: `/dashboard/*` dan `/admin/*` → `307 /login?next=…` (ditambah `reason=expired` bila cookie sesi ada tetapi tidak valid). Dengan sesi: role dibaca dari `profiles`; user ke `/admin/*` → `/dashboard`, admin ke `/dashboard/*` → `/admin`; `/login` dan `/register` → dashboard. |
| Guard server (otoritatif) | `components/layout/role-gate.tsx` → `requireRole()` di `lib/auth/session.ts` | Dipasang di layout `/dashboard` dan `/admin` di dalam `<Suspense>`. Memverifikasi user lewat `auth.getUser()` dan membaca profile; tanpa sesi → `/login`, profile hilang/role tidak dikenal → `/auth/signout?reason=profile|role` (sesi diakhiri), role salah → dashboard role tersebut. Halaman tidak dirender sebelum guard lulus. |
| Database | RLS + grant (§8.2) | Tetap melindungi data walau request tidak melalui UI. |

Alur auth: `login`, `register`, dan `logout` adalah Server Action di `lib/auth/actions.ts` dengan validasi server (`lib/validations/auth.ts`). Setelah login, tujuan ditentukan oleh `postLoginPath(role, next)`; parameter `next` hanya menerima path relatif same-origin dan hanya area yang boleh dibuka role tersebut. Registrasi (konfirmasi email nonaktif, D6) langsung membuat sesi lalu mengarah ke `/dashboard`; route map di atas (`REGISTER → LOGIN`) berlaku bila konfirmasi email diaktifkan.

## 10. UI State dan Error Handling Minimum

Setiap halaman yang mengambil atau mengubah data harus menangani:

- `loading`: data sedang dimuat atau aksi sedang diproses.
- `success`: aksi berhasil dengan feedback yang jelas.
- `empty`: belum ada fasilitas, reservasi, atau notifikasi.
- `error`: kegagalan jaringan/server dengan pesan yang tidak membocorkan detail internal.
- `unauthorized`: pengguna tidak memiliki session atau role yang sesuai.
- `not_found`: fasilitas/reservasi tidak ditemukan atau tidak boleh diakses.
- `conflict`: slot yang dipilih bertabrakan pada saat submit.

Pesan yang ditampilkan kepada pengguna menggunakan Bahasa Indonesia. Detail error SQL, stack trace, token, dan informasi rahasia tidak boleh ditampilkan.

## 11. Traceability: Requirement ke Fase dan Pengujian

| Requirement | Fase Project Brief | Pengujian utama |
|---|---|---|
| Registrasi, login, role | Fase 2–3 | TC-01 sampai TC-06 |
| Katalog dan detail fasilitas | Fase 4 | TC-07, TC-21 |
| CRUD fasilitas | Fase 4 | TC-07, TC-08 |
| Booking dan validasi input | Fase 5 | TC-09, TC-13 sampai TC-15 |
| Anti-overlap dan race condition | Fase 5 | TC-10 sampai TC-12 dan concurrency test |
| Approval/rejection | Fase 5 | TC-16, TC-17 |
| Pembatalan | Fase 5 | TC-18, TC-19 |
| Riwayat reservasi | Fase 5–6 | TC-20 |
| Notifikasi | Fase 6 | TC-16, TC-17, TC-22 dan test penerima |
| Dashboard | Fase 6 | Verifikasi angka dengan database |
| Security/RLS | Fase 2–3 dan 7 | TC-02, TC-05, TC-06, TC-19, TC-22 sampai TC-26 serta direct API tests |

## 12. Decisions and Assumptions Register

Keputusan berikut ditetapkan agar agent tidak perlu menebak perilaku inti:

1. **Booking time interpretation:** `reservation_date`, `start_time`, dan `end_time` adalah waktu lokal Asia/Jakarta. Tidak ada konversi timezone per fasilitas pada MVP.
2. **Operating hours:** Tidak ada batas jam operasional khusus pada MVP. Jam hanya divalidasi `start_time < end_time`.
3. **Booking window:** Tidak ada batas maksimum berapa hari ke depan pada MVP.
4. **Minimum duration:** Tidak ditentukan pada MVP selain jam selesai harus lebih besar dari jam mulai.
5. **Pending expiration:** Reservasi pending tidak kedaluwarsa otomatis pada MVP; slot tetap diblokir sampai admin memproses atau user membatalkan.
6. **Overnight booking:** Reservasi lintas tengah malam tidak didukung pada MVP; waktu mulai dan selesai harus berada pada tanggal yang sama dengan `start_time < end_time`.
7. **Approval after deactivation:** Admin tidak dapat approve permintaan jika fasilitas sudah berstatus inactive. Admin dapat reject permintaan tersebut.
8. **Admin booking:** Admin tidak membuat reservasi sebagai admin pada MVP.
9. **Reservation editing:** User tidak dapat mengedit reservasi setelah submit. Jika ada kesalahan, user membatalkan pending dan membuat permintaan baru.
10. **History retention:** Reservasi rejected/cancelled tetap disimpan sebagai histori.
11. **Notifications:** Semua notifikasi in-app disimpan di database; tidak ada email/push/WhatsApp.
12. **Facility deletion:** Fasilitas yang sudah direferensikan oleh reservasi tidak dihapus permanen; gunakan status inactive.
13. **Availability disclosure:** User boleh melihat apakah slot tersedia atau tidak, tetapi tidak boleh melihat nama, tujuan, atau data pribadi pemesan lain.

Jika pemilik proyek mengubah keputusan di atas, perbarui dokumen ini dan `prd.md` sebelum coding agent mengimplementasikan perubahan.

---

**Akhir System Design & Diagrams.**
