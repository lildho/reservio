# Panduan Menjalankan Reservio di Windows

Panduan ini untuk menjalankan Reservio di laptop Windows dari file zip. Aplikasi berjalan lokal di `http://localhost:3000`. Database dan login memakai Supabase (layanan online), jadi laptop harus terhubung ke internet.

Ada dua cara menyiapkan database. Pilih salah satu:

- **Cara A (paling mudah):** memakai Supabase project milik pemberi proyek. Kamu cukup menerima isi file `.env.local` dari pemberi proyek. Data dan akun sama dengan miliknya.
- **Cara B (mandiri):** membuat Supabase project sendiri (gratis), lalu memasang database Reservio ke sana.

---

## 1. Install software yang dibutuhkan (sekali saja)

1. **Node.js 22 LTS**
   - Unduh dari https://nodejs.org (pilih versi **LTS**, installer `.msi` Windows).
   - Jalankan installer dengan pilihan bawaan (Next → Next → Install).
   - Cek di PowerShell:
     ```powershell
     node -v
     npm -v
     ```
     `node -v` harus menampilkan `v22.x.x` atau lebih baru (minimal `v20.9`).
2. **Visual Studio Code** (opsional, untuk membuka kode): https://code.visualstudio.com
3. Browser modern (Chrome/Edge).

Docker **tidak** dibutuhkan.

> Kalau PowerShell menolak menjalankan `npm` dengan pesan "running scripts is disabled on this system", jalankan sekali:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```
> lalu jawab `Y`.

## 2. Ekstrak proyek

1. Klik kanan `reservio.zip` → **Extract All…** → pilih lokasi, misalnya `C:\Users\<namamu>\Documents\`.
2. Hasilnya folder `C:\Users\<namamu>\Documents\reservio`.
3. Buka PowerShell di folder itu: buka folder di File Explorer, klik address bar, ketik `powershell`, tekan Enter.
   Atau:
   ```powershell
   cd "$HOME\Documents\reservio"
   ```

Hindari folder yang disinkronkan OneDrive bila bisa, karena `node_modules` berisi ribuan file.

## 3. Install dependency

Di PowerShell, dari folder `reservio`:

```powershell
npm install
```

Tunggu sampai selesai (beberapa menit, butuh internet). Warning kuning boleh diabaikan selama tidak ada `ERR!`.

## 4. Siapkan file `.env.local`

### Cara A — pakai Supabase project pemberi proyek

1. Minta pemberi proyek mengirim isi `.env.local` lewat chat pribadi (bukan grup publik).
2. Buat file `.env.local` di folder `reservio`:
   ```powershell
   Copy-Item .env.example .env.local
   notepad .env.local
   ```
3. Ganti dua baris berikut dengan nilai yang dikirim, lalu simpan:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
4. Minta juga email dan password akun **admin demo** ke pemberi proyek. Akun user bisa kamu buat sendiri lewat halaman **Daftar**.
5. Lanjut ke langkah 5. Langkah 4B dilewati.

### Cara B — buat Supabase project sendiri

1. Daftar/masuk di https://supabase.com → **New project**.
   - Isi nama (mis. `reservio-dev`), buat **Database Password** dan **simpan** (dipakai di langkah 4).
   - Region: **Southeast Asia (Singapore)**.
2. Setelah project jadi, buka **Project Settings → API** (atau **Connect**). Salin:
   - **Project URL** (contoh `https://abcdefgh.supabase.co`)
   - **anon / public key**
3. Buat `.env.local`:
   ```powershell
   Copy-Item .env.example .env.local
   notepad .env.local
   ```
   Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`, lalu simpan.
   Jangan pernah mengisi atau membagikan `service_role` key.
4. Pasang database (tabel, aturan keamanan, fungsi reservasi, bucket foto, dan 6 fasilitas demo):
   ```powershell
   npx supabase login
   ```
   (browser terbuka untuk login Supabase, lalu kembali ke PowerShell)
   ```powershell
   npx supabase link --project-ref abcdefgh
   ```
   Ganti `abcdefgh` dengan bagian depan Project URL kamu. Masukkan Database Password saat diminta.
   ```powershell
   npm run db:push
   ```
   Jawab `Y` bila ditanya. Perintah ini menjalankan semua file di `supabase/migrations/` lalu `supabase/seed.sql`.

   *Alternatif tanpa CLI:* buka **SQL Editor** di dashboard Supabase, lalu tempel dan jalankan isi setiap file `supabase/migrations/*.sql` **berurutan sesuai nama file**, kemudian isi `supabase/seed.sql`.
5. Matikan konfirmasi email: **Authentication → Sign In / Providers → Email** → matikan **Confirm email** → **Save**. Tanpa ini, akun baru tidak bisa langsung login.
6. Buat akun admin (lakukan setelah langkah 5 di bawah, saat aplikasi sudah jalan):
   1. Buka `http://localhost:3000/register`, daftar dengan email admin pilihanmu (mis. `admin@contoh.ac.id`).
   2. Di dashboard Supabase → **SQL Editor**, jalankan (ganti email):
      ```sql
      update public.profiles set role = 'admin'
      where email = 'admin@contoh.ac.id'
      returning id, email, role;
      ```
   3. Logout lalu login lagi dengan akun itu; kamu akan masuk ke `/admin`.

   Pendaftaran biasa selalu membuat akun `user`. Admin hanya bisa dibuat lewat langkah SQL ini.

## 5. Jalankan aplikasi

```powershell
npm run dev
```

Tunggu sampai muncul `✓ Ready`, lalu buka **http://localhost:3000** di browser.

- Kalau port 3000 sudah dipakai, terminal menampilkan alamat lain (mis. `http://localhost:3001`). Buka alamat itu.
- Untuk menghentikan aplikasi: klik jendela PowerShell lalu tekan `Ctrl + C`.
- Menjalankan lagi lain kali cukup: buka PowerShell di folder `reservio`, lalu `npm run dev`. `npm install` tidak perlu diulang.

## 6. Coba alur demo

1. **Daftar** akun user di `/register`, lalu login.
2. Buka **Jelajahi Ruangan**, pilih fasilitas, klik **Ajukan Reservasi**.
3. Pilih tanggal (belum lewat) dan jam, isi keperluan, kirim. Status: **Menunggu Persetujuan**.
4. Coba ajukan reservasi lain di fasilitas, tanggal, dan jam yang bertabrakan: aplikasi menolak karena jadwal bentrok.
5. Logout, login sebagai **admin** → **Reservasi** → buka permintaan → **Setujui** atau **Tolak**.
6. Logout, login lagi sebagai user → lihat status baru dan **Notifikasi**.

## 7. Masalah umum

| Masalah | Solusi |
|---|---|
| `'npm' is not recognized` | Node.js belum terpasang atau PowerShell dibuka sebelum install. Tutup lalu buka lagi PowerShell. |
| `running scripts is disabled on this system` | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| Halaman error "Konfigurasi Supabase belum lengkap" / gagal memuat data | Cek `.env.local`: nama file tepat (bukan `.env.local.txt`), nilai URL dan anon key benar, tanpa spasi atau tanda kutip. Hentikan (`Ctrl + C`) lalu `npm run dev` lagi. |
| Notepad menyimpan sebagai `.env.local.txt` | Saat **Save As**, pilih **Save as type: All Files** dan ketik nama `.env.local`. Cek dengan `Get-ChildItem -Force`. |
| Daftar berhasil tapi tidak bisa login ("Email belum dikonfirmasi.") | Matikan **Confirm email** (Cara B langkah 5). Pada Cara A, minta pemberi proyek mengeceknya. |
| Login admin tetap masuk ke dashboard user | Role belum diubah ke `admin` (Cara B langkah 6), atau belum logout-login ulang. |
| Katalog fasilitas kosong | Seed belum dijalankan: `npm run db:push` atau jalankan `supabase/seed.sql` di SQL Editor. |
| `npm install` gagal karena jaringan | Ulangi `npm install`; pastikan internet stabil. |

## 8. Catatan keamanan

- Jangan membagikan `.env.local` di tempat publik dan jangan mengunggahnya ke GitHub (sudah diabaikan oleh `.gitignore`).
- Jangan memakai `service_role` key di aplikasi ini.
- Supabase project yang dipakai adalah project **development**, bukan produksi.

Dokumentasi lengkap: `README.md`, `docs/local-development.md`, `prd.md`.
