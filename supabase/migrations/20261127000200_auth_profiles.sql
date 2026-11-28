-- Reservio — Fase 2: pembuatan profile otomatis dan helper admin
-- prd.md §5 (registrasi selalu role user), docs/system-design.md §7.2, §8.1.

-- ---------------------------------------------------------------------------
-- Profile dibuat oleh trigger setelah akun Supabase Auth dibuat.
-- Role SELALU 'user'. Metadata dari browser (raw_user_meta_data) hanya dipakai
-- untuk full_name; kunci 'role' di metadata diabaikan.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
begin
  v_full_name := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if v_full_name is null then
    v_full_name := split_part(new.email, '@', 1);
  end if;

  insert into public.profiles (id, full_name, email, role)
  values (new.id, left(v_full_name, 100), new.email, 'user');

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Jaga profiles.email tetap sama dengan email akun Auth bila email diganti.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

revoke all on function public.handle_user_email_change() from public, anon, authenticated;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email and new.email is not null)
  execute function public.handle_user_email_change();

-- ---------------------------------------------------------------------------
-- is_admin(): identitas hanya dari auth.uid(); SECURITY DEFINER agar membaca
-- profiles tanpa memicu RLS rekursif dari policy yang memanggilnya.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
