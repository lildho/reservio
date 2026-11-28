-- Reservio — Fase 4: Supabase Storage untuk foto fasilitas (prd.md §8.6)
-- Bucket publik-baca `facility-images`; hanya admin yang dapat upload,
-- mengganti, atau menghapus objek. Batas 5 MB, hanya PNG/JPEG/WebP.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'facility-images',
  'facility-images',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Bucket publik melayani file lewat URL publik tanpa policy SELECT. SELECT
-- lewat API hanya untuk admin (dibutuhkan Storage API saat remove/upsert),
-- sehingga pengguna lain tidak dapat me-list isi bucket.
create policy facility_images_select_admin
  on storage.objects for select
  to authenticated
  using (bucket_id = 'facility-images' and (select public.is_admin()));

create policy facility_images_insert_admin
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'facility-images' and (select public.is_admin()));

create policy facility_images_update_admin
  on storage.objects for update
  to authenticated
  using (bucket_id = 'facility-images' and (select public.is_admin()))
  with check (bucket_id = 'facility-images' and (select public.is_admin()));

create policy facility_images_delete_admin
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'facility-images' and (select public.is_admin()));
