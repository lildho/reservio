-- Reservio — Fase 5: operasi reservasi tepercaya (docs/system-design.md §7)
--
-- Semua perubahan reservasi dan pembuatan notifikasi hanya lewat function di
-- bawah ini. Tabel reservations/notifications tidak punya grant INSERT/UPDATE/
-- DELETE untuk anon/authenticated (migration 20261127000300).
--
-- Error bisnis dilempar sebagai SQLSTATE P0001 dengan message berupa kode
-- stabil (mis. 'slot_conflict'); aplikasi memetakan kode ke pesan Indonesia.

-- ---------------------------------------------------------------------------
-- create_reservation
-- ---------------------------------------------------------------------------
create or replace function public.create_reservation(
  p_facility_id uuid,
  p_reservation_date date,
  p_start_time time,
  p_end_time time,
  p_purpose text,
  p_participant_count integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_facility public.facilities%rowtype;
  v_now timestamp := (now() at time zone 'Asia/Jakarta');
  v_purpose text := btrim(coalesce(p_purpose, ''));
  v_reservation_id uuid;
  v_requester text;
  v_when text;
begin
  if v_user_id is null then
    raise exception using errcode = 'P0001', message = 'not_authenticated';
  end if;
  if not exists (select 1 from public.profiles where id = v_user_id and role = 'user') then
    -- Admin mengelola reservasi, tidak mengajukannya (prd.md §2).
    raise exception using errcode = 'P0001', message = 'forbidden';
  end if;

  if p_facility_id is null or p_reservation_date is null or p_start_time is null
     or p_end_time is null or p_participant_count is null then
    raise exception using errcode = 'P0001', message = 'invalid_input';
  end if;

  -- Menyerialkan semua booking untuk fasilitas yang sama (system-design §7.1).
  select * into v_facility
  from public.facilities
  where id = p_facility_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'facility_not_found';
  end if;
  if v_facility.status <> 'active' then
    raise exception using errcode = 'P0001', message = 'facility_inactive';
  end if;
  if p_reservation_date < v_now::date then
    raise exception using errcode = 'P0001', message = 'past_date';
  end if;
  if p_start_time >= p_end_time then
    raise exception using errcode = 'P0001', message = 'invalid_time_range';
  end if;
  if p_reservation_date = v_now::date and p_start_time <= v_now::time then
    raise exception using errcode = 'P0001', message = 'past_time';
  end if;
  if p_participant_count < 1 then
    raise exception using errcode = 'P0001', message = 'invalid_participants';
  end if;
  if p_participant_count > v_facility.capacity then
    raise exception using errcode = 'P0001', message = 'capacity_exceeded';
  end if;
  if char_length(v_purpose) < 10 or char_length(v_purpose) > 500 then
    raise exception using errcode = 'P0001', message = 'invalid_purpose';
  end if;

  if exists (
    select 1
    from public.reservations r
    where r.facility_id = p_facility_id
      and r.reservation_date = p_reservation_date
      and r.status in ('pending', 'approved')
      and p_start_time < r.end_time
      and p_end_time > r.start_time
  ) then
    raise exception using errcode = 'P0001', message = 'slot_conflict';
  end if;

  begin
    insert into public.reservations (
      user_id, facility_id, reservation_date, start_time, end_time,
      purpose, participant_count, status
    )
    values (
      v_user_id, p_facility_id, p_reservation_date, p_start_time, p_end_time,
      v_purpose, p_participant_count, 'pending'
    )
    returning id into v_reservation_id;
  exception when exclusion_violation then
    -- Pengaman terakhir: constraint reservations_no_overlap.
    raise exception using errcode = 'P0001', message = 'slot_conflict';
  end;

  select full_name into v_requester from public.profiles where id = v_user_id;
  v_when := to_char(p_reservation_date, 'DD-MM-YYYY') || ', '
    || to_char(p_start_time, 'HH24:MI') || '–' || to_char(p_end_time, 'HH24:MI') || ' WIB';

  insert into public.notifications (user_id, reservation_id, title, message)
  values (
    v_user_id,
    v_reservation_id,
    'Reservasi diajukan',
    'Permintaan reservasi ' || v_facility.name || ' pada ' || v_when
      || ' berhasil dikirim dan menunggu persetujuan admin.'
  );

  insert into public.notifications (user_id, reservation_id, title, message)
  select
    p.id,
    v_reservation_id,
    'Permintaan reservasi baru',
    v_requester || ' mengajukan reservasi ' || v_facility.name || ' pada ' || v_when || '.'
  from public.profiles p
  where p.role = 'admin';

  return v_reservation_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- review_reservation (admin)
-- ---------------------------------------------------------------------------
create or replace function public.review_reservation(
  p_reservation_id uuid,
  p_decision text,
  p_admin_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reservation public.reservations%rowtype;
  v_facility public.facilities%rowtype;
  v_note text := nullif(btrim(coalesce(p_admin_note, '')), '');
  v_when text;
  v_message text;
begin
  if (select auth.uid()) is null then
    raise exception using errcode = 'P0001', message = 'not_authenticated';
  end if;
  if not public.is_admin() then
    raise exception using errcode = 'P0001', message = 'forbidden';
  end if;
  if p_decision is null or p_decision not in ('approved', 'rejected') then
    raise exception using errcode = 'P0001', message = 'invalid_decision';
  end if;
  if v_note is not null and char_length(v_note) > 500 then
    raise exception using errcode = 'P0001', message = 'invalid_note';
  end if;

  select * into v_reservation
  from public.reservations
  where id = p_reservation_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'reservation_not_found';
  end if;
  if v_reservation.status <> 'pending' then
    raise exception using errcode = 'P0001', message = 'not_pending';
  end if;

  select * into v_facility from public.facilities where id = v_reservation.facility_id;
  if p_decision = 'approved' and v_facility.status <> 'active' then
    raise exception using errcode = 'P0001', message = 'facility_inactive';
  end if;

  update public.reservations
  set status = p_decision,
      admin_note = v_note
  where id = p_reservation_id;

  v_when := to_char(v_reservation.reservation_date, 'DD-MM-YYYY') || ', '
    || to_char(v_reservation.start_time, 'HH24:MI') || '–'
    || to_char(v_reservation.end_time, 'HH24:MI') || ' WIB';
  v_message := 'Reservasi ' || v_facility.name || ' pada ' || v_when
    || case when p_decision = 'approved' then ' telah disetujui admin.' else ' ditolak admin.' end
    || case when v_note is not null then ' Catatan admin: ' || v_note else '' end;

  insert into public.notifications (user_id, reservation_id, title, message)
  values (
    v_reservation.user_id,
    v_reservation.id,
    case when p_decision = 'approved' then 'Reservasi disetujui' else 'Reservasi ditolak' end,
    v_message
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- cancel_reservation (pemilik, hanya pending)
-- ---------------------------------------------------------------------------
create or replace function public.cancel_reservation(p_reservation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_reservation public.reservations%rowtype;
  v_facility_name text;
  v_requester text;
begin
  if v_user_id is null then
    raise exception using errcode = 'P0001', message = 'not_authenticated';
  end if;

  select * into v_reservation
  from public.reservations
  where id = p_reservation_id
  for update;

  -- Reservasi milik orang lain diperlakukan sama dengan tidak ada, agar
  -- keberadaannya tidak bocor.
  if not found or v_reservation.user_id <> v_user_id then
    raise exception using errcode = 'P0001', message = 'reservation_not_found';
  end if;
  if v_reservation.status <> 'pending' then
    raise exception using errcode = 'P0001', message = 'not_pending';
  end if;

  update public.reservations
  set status = 'cancelled'
  where id = p_reservation_id;

  select name into v_facility_name from public.facilities where id = v_reservation.facility_id;
  select full_name into v_requester from public.profiles where id = v_user_id;

  insert into public.notifications (user_id, reservation_id, title, message)
  select
    p.id,
    v_reservation.id,
    'Reservasi dibatalkan',
    v_requester || ' membatalkan reservasi ' || v_facility_name || ' pada '
      || to_char(v_reservation.reservation_date, 'DD-MM-YYYY') || ', '
      || to_char(v_reservation.start_time, 'HH24:MI') || '–'
      || to_char(v_reservation.end_time, 'HH24:MI') || ' WIB.'
  from public.profiles p
  where p.role = 'admin';
end;
$$;

-- ---------------------------------------------------------------------------
-- get_facility_availability (informatif)
-- Mengembalikan rentang waktu yang terpakai (pending/approved) pada satu
-- fasilitas aktif dan tanggal, tanpa data pemesan. Hasilnya tidak menjamin
-- slot saat submit; create_reservation tetap memeriksa ulang.
-- ---------------------------------------------------------------------------
create or replace function public.get_facility_availability(
  p_facility_id uuid,
  p_date date
)
returns table (start_time time, end_time time, status text)
language sql
stable
security definer
set search_path = ''
as $$
  select r.start_time, r.end_time, r.status::text
  from public.reservations r
  join public.facilities f on f.id = r.facility_id
  where r.facility_id = p_facility_id
    and r.reservation_date = p_date
    and r.status in ('pending', 'approved')
    and f.status = 'active'
  order by r.start_time;
$$;

revoke all on function public.create_reservation(uuid, date, time, time, text, integer) from public, anon;
revoke all on function public.review_reservation(uuid, text, text) from public, anon;
revoke all on function public.cancel_reservation(uuid) from public, anon;
revoke all on function public.get_facility_availability(uuid, date) from public;

grant execute on function public.create_reservation(uuid, date, time, time, text, integer) to authenticated;
grant execute on function public.review_reservation(uuid, text, text) to authenticated;
grant execute on function public.cancel_reservation(uuid) to authenticated;
grant execute on function public.get_facility_availability(uuid, date) to anon, authenticated;
