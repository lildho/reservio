-- Reservio — Fase 2: skema inti
-- Empat tabel aplikasi MVP (prd.md §8, docs/system-design.md §5).
-- Password dikelola Supabase Auth; tidak ada kolom password di tabel aplikasi.

-- btree_gist dipakai oleh exclusion constraint anti-overlap pada reservations.
create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------------
-- Helper: updated_at otomatis
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles — 1:1 dengan auth.users
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   varchar(100) not null,
  email       varchar(150) not null,
  role        varchar(20)  not null default 'user',
  created_at  timestamptz  not null default now(),
  updated_at  timestamptz  not null default now(),
  constraint profiles_email_key unique (email),
  constraint profiles_role_check check (role in ('user', 'admin')),
  constraint profiles_full_name_not_blank check (char_length(btrim(full_name)) > 0)
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- facilities
-- ---------------------------------------------------------------------------
create table public.facilities (
  id           uuid primary key default gen_random_uuid(),
  name         varchar(150) not null,
  location     varchar(255) not null,
  capacity     integer      not null,
  description  text,
  image_url    text,
  status       varchar(20)  not null default 'active',
  created_at   timestamptz  not null default now(),
  updated_at   timestamptz  not null default now(),
  constraint facilities_capacity_positive check (capacity > 0),
  constraint facilities_status_check check (status in ('active', 'inactive')),
  constraint facilities_name_not_blank check (char_length(btrim(name)) > 0),
  constraint facilities_location_not_blank check (char_length(btrim(location)) > 0)
);

create trigger facilities_set_updated_at
  before update on public.facilities
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- reservations
-- Waktu adalah waktu lokal Asia/Jakarta (system-design §12.1); tidak ada
-- reservasi lintas tengah malam (start_time < end_time pada tanggal yang sama).
-- FK memakai ON DELETE RESTRICT agar histori tidak hilang (system-design §5.1).
-- ---------------------------------------------------------------------------
create table public.reservations (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid        not null references public.profiles (id) on delete restrict,
  facility_id        uuid        not null references public.facilities (id) on delete restrict,
  reservation_date   date        not null,
  start_time         time        not null,
  end_time           time        not null,
  purpose            text        not null,
  participant_count  integer     not null,
  status             varchar(20) not null default 'pending',
  admin_note         text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint reservations_time_order check (start_time < end_time),
  constraint reservations_participant_positive check (participant_count > 0),
  constraint reservations_status_check
    check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  constraint reservations_purpose_not_blank check (char_length(btrim(purpose)) > 0),
  -- Pertahanan berlapis: dua reservasi pending/approved pada fasilitas yang sama
  -- tidak boleh beririsan. Rentang setengah terbuka [start, end) sehingga
  -- 09:00–11:00 dan 11:00–12:00 tidak dianggap bentrok (prd.md §4.1).
  -- Pemeriksaan utama tetap di RPC create_reservation (Fase 5).
  constraint reservations_no_overlap exclude using gist (
    facility_id with =,
    tsrange(reservation_date + start_time, reservation_date + end_time, '[)') with &&
  ) where (status in ('pending', 'approved'))
);

create trigger reservations_set_updated_at
  before update on public.reservations
  for each row execute function public.set_updated_at();

create index reservations_facility_date_status_idx
  on public.reservations (facility_id, reservation_date, status);
create index reservations_user_created_idx
  on public.reservations (user_id, created_at);
create index reservations_status_date_idx
  on public.reservations (status, reservation_date);

-- ---------------------------------------------------------------------------
-- notifications — in-app saja; dibuat hanya oleh operasi tepercaya.
-- ---------------------------------------------------------------------------
create table public.notifications (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid         not null references public.profiles (id) on delete cascade,
  reservation_id  uuid         references public.reservations (id) on delete set null,
  title           varchar(150) not null,
  message         text         not null,
  is_read         boolean      not null default false,
  created_at      timestamptz  not null default now()
);

create index notifications_user_read_created_idx
  on public.notifications (user_id, is_read, created_at);
create index notifications_reservation_idx
  on public.notifications (reservation_id);
