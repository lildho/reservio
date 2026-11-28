-- Reservio — Fase 6: tandai notifikasi dibaca (docs/system-design.md §7)
-- Notifikasi dibuat hanya oleh RPC reservasi (migration 20261128000200).
-- Penerima hanya dapat mengubah is_read miliknya sendiri; tabel tetap tanpa
-- grant UPDATE untuk anon/authenticated.

create or replace function public.mark_notification_read(p_notification_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception using errcode = 'P0001', message = 'not_authenticated';
  end if;

  update public.notifications
  set is_read = true
  where id = p_notification_id
    and user_id = v_user_id;

  -- Notifikasi milik orang lain diperlakukan sama dengan tidak ada.
  if not found then
    raise exception using errcode = 'P0001', message = 'notification_not_found';
  end if;
  return true;
end;
$$;

create or replace function public.mark_all_notifications_read()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_count integer;
begin
  if v_user_id is null then
    raise exception using errcode = 'P0001', message = 'not_authenticated';
  end if;

  update public.notifications
  set is_read = true
  where user_id = v_user_id
    and is_read = false;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.mark_notification_read(uuid) from public, anon;
revoke all on function public.mark_all_notifications_read() from public, anon;
grant execute on function public.mark_notification_read(uuid) to authenticated;
grant execute on function public.mark_all_notifications_read() to authenticated;
