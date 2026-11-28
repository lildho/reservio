-- Reservio — Fase 2: RLS dan grant tabel
-- Mengikuti matriks docs/system-design.md §8.
-- Prinsip: cabut seluruh grant default Supabase untuk anon/authenticated,
-- lalu beri kembali hanya hak minimum (termasuk grant per kolom).
-- Perubahan status reservasi dan pembuatan notifikasi hanya lewat RPC
-- SECURITY DEFINER (Fase 5/6), sehingga tidak ada grant INSERT/UPDATE di sini.

alter table public.profiles      enable row level security;
alter table public.facilities    enable row level security;
alter table public.reservations  enable row level security;
alter table public.notifications enable row level security;

revoke all on table
  public.profiles,
  public.facilities,
  public.reservations,
  public.notifications
from anon, authenticated;

-- ---------------------------------------------------------------------------
-- profiles
--   SELECT : row sendiri; admin boleh semua (kebutuhan pengelolaan reservasi)
--   UPDATE : hanya kolom full_name milik sendiri (role/email/id tidak bisa diubah)
--   INSERT : hanya trigger handle_new_user; DELETE: tidak ada
-- ---------------------------------------------------------------------------
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

create policy profiles_select_own_or_admin
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- facilities
--   SELECT : publik & user hanya 'active'; admin semua status
--   INSERT/UPDATE/DELETE : admin saja; DELETE tetap dibatasi FK RESTRICT
-- ---------------------------------------------------------------------------
grant select on public.facilities to anon, authenticated;
grant insert (name, location, capacity, description, image_url, status)
  on public.facilities to authenticated;
grant update (name, location, capacity, description, image_url, status)
  on public.facilities to authenticated;
grant delete on public.facilities to authenticated;

create policy facilities_select_active_public
  on public.facilities for select
  to anon
  using (status = 'active');

create policy facilities_select_active_or_admin
  on public.facilities for select
  to authenticated
  using (status = 'active' or (select public.is_admin()));

create policy facilities_insert_admin
  on public.facilities for insert
  to authenticated
  with check ((select public.is_admin()));

create policy facilities_update_admin
  on public.facilities for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy facilities_delete_admin
  on public.facilities for delete
  to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- reservations
--   SELECT : pemilik; admin semua
--   INSERT/UPDATE : hanya via create_reservation / review_reservation /
--                   cancel_reservation (Fase 5); DELETE: tidak ada
-- ---------------------------------------------------------------------------
grant select on public.reservations to authenticated;

create policy reservations_select_own_or_admin
  on public.reservations for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- notifications
--   SELECT : hanya penerima (admin juga hanya miliknya sendiri)
--   INSERT : hanya operasi tepercaya; UPDATE is_read via mark_notification_read
--            (Fase 6); DELETE: tidak ada
-- ---------------------------------------------------------------------------
grant select on public.notifications to authenticated;

create policy notifications_select_recipient
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));
