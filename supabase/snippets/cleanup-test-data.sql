-- Reservio (development only): hapus data buatan test otomatis.
-- Menghapus reservasi & notifikasi pada fasilitas "[Uji Otomatis] ..." serta
-- fasilitas itu sendiri. Tidak menyentuh data demo atau akun.
-- Jalankan HANYA di Supabase development project, misalnya:
--   npx supabase db query --remote -f supabase/snippets/cleanup-test-data.sql
begin;

delete from public.notifications
where reservation_id in (
  select r.id from public.reservations r
  join public.facilities f on f.id = r.facility_id
  where f.name like '[Uji Otomatis]%'
);

delete from public.reservations
where facility_id in (select id from public.facilities where name like '[Uji Otomatis]%');

delete from public.facilities where name like '[Uji Otomatis]%';

commit;
