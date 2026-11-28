-- Reservio — jadikan akun yang SUDAH terdaftar sebagai admin (development saja).
-- Jalankan di SQL Editor Supabase development project (role postgres).
-- Ganti email sesuai akun yang ingin dipromosikan. Registrasi publik tidak
-- pernah bisa membuat admin; ini satu-satunya jalur yang didukung pada MVP.

update public.profiles
set role = 'admin'
where email in (
  'rls-admin@reservio.test'   -- akun uji RLS (npm run test:rls)
  -- , 'admin@contoh.ac.id'    -- tambahkan akun admin demo Anda di sini
)
returning id, email, role;
