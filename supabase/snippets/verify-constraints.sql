-- Reservio — verifikasi constraint & foreign key (development saja).
-- Jalankan di SQL Editor Supabase development project setelah migration dan
-- minimal satu akun terdaftar (mis. setelah `npm run test:rls`).
-- Semua data uji dibuat di dalam sub-transaksi lalu di-rollback; database
-- tidak berubah. Hasil: satu baris per pemeriksaan dengan kolom `lulus`.

create temp table if not exists reservio_constraint_results (
  no int, pemeriksaan text, diharapkan text, didapat text, lulus boolean
) on commit preserve rows;
truncate reservio_constraint_results;

do $$
declare
  v_user uuid;
  v_facility uuid;
  v_reservation uuid;
  v_notification uuid;
  v_results text[][] := '{}';
begin
  select id into v_user from public.profiles order by created_at limit 1;
  if v_user is null then
    raise exception 'Belum ada profile. Registrasi satu akun dulu (npm run test:rls).';
  end if;

  begin
    insert into public.facilities (name, location, capacity)
    values ('[VERIFIKASI] Ruang Constraint', 'Gedung Uji', 10)
    returning id into v_facility;

    -- Setiap blok BEGIN/EXCEPTION adalah sub-transaksi; dicatat SQLSTATE-nya
    -- ('ok' bila statement berhasil).
    -- 1. start_time >= end_time
    begin
      insert into public.reservations (user_id, facility_id, reservation_date, start_time, end_time, purpose, participant_count)
      values (v_user, v_facility, '2099-12-31', '11:00', '10:00', 'cek', 1);
      v_results := v_results || array[['jam selesai sebelum jam mulai', '23514', 'ok']];
    exception when others then
      v_results := v_results || array[['jam selesai sebelum jam mulai', '23514', sqlstate]];
    end;

    -- 2. start_time = end_time
    begin
      insert into public.reservations (user_id, facility_id, reservation_date, start_time, end_time, purpose, participant_count)
      values (v_user, v_facility, '2099-12-31', '10:00', '10:00', 'cek', 1);
      v_results := v_results || array[['jam selesai sama dengan jam mulai', '23514', 'ok']];
    exception when others then
      v_results := v_results || array[['jam selesai sama dengan jam mulai', '23514', sqlstate]];
    end;

    -- 3. participant_count = 0
    begin
      insert into public.reservations (user_id, facility_id, reservation_date, start_time, end_time, purpose, participant_count)
      values (v_user, v_facility, '2099-12-31', '08:00', '09:00', 'cek', 0);
      v_results := v_results || array[['jumlah peserta 0', '23514', 'ok']];
    exception when others then
      v_results := v_results || array[['jumlah peserta 0', '23514', sqlstate]];
    end;

    -- 4. status tidak valid
    begin
      insert into public.reservations (user_id, facility_id, reservation_date, start_time, end_time, purpose, participant_count, status)
      values (v_user, v_facility, '2099-12-31', '08:00', '09:00', 'cek', 1, 'done');
      v_results := v_results || array[['status reservasi tidak valid', '23514', 'ok']];
    exception when others then
      v_results := v_results || array[['status reservasi tidak valid', '23514', sqlstate]];
    end;

    -- 5. FK fasilitas tidak ada
    begin
      insert into public.reservations (user_id, facility_id, reservation_date, start_time, end_time, purpose, participant_count)
      values (v_user, gen_random_uuid(), '2099-12-31', '08:00', '09:00', 'cek', 1);
      v_results := v_results || array[['FK fasilitas tidak ada', '23503', 'ok']];
    exception when others then
      v_results := v_results || array[['FK fasilitas tidak ada', '23503', sqlstate]];
    end;

    -- 6. FK user tidak ada
    begin
      insert into public.reservations (user_id, facility_id, reservation_date, start_time, end_time, purpose, participant_count)
      values (gen_random_uuid(), v_facility, '2099-12-31', '08:00', '09:00', 'cek', 1);
      v_results := v_results || array[['FK user tidak ada', '23503', 'ok']];
    exception when others then
      v_results := v_results || array[['FK user tidak ada', '23503', sqlstate]];
    end;

    -- 7. Reservasi valid 09:00–11:00 (pending)
    begin
      insert into public.reservations (user_id, facility_id, reservation_date, start_time, end_time, purpose, participant_count)
      values (v_user, v_facility, '2099-12-31', '09:00', '11:00', 'cek', 2)
      returning id into v_reservation;
      v_results := v_results || array[['reservasi valid 09:00-11:00 (default pending)', 'ok', 'ok']];
    exception when others then
      v_results := v_results || array[['reservasi valid 09:00-11:00 (default pending)', 'ok', sqlstate]];
    end;

    -- 8. Overlap 10:00–12:00 dengan pending
    begin
      insert into public.reservations (user_id, facility_id, reservation_date, start_time, end_time, purpose, participant_count)
      values (v_user, v_facility, '2099-12-31', '10:00', '12:00', 'cek', 1);
      v_results := v_results || array[['overlap dengan pending ditolak', '23P01', 'ok']];
    exception when others then
      v_results := v_results || array[['overlap dengan pending ditolak', '23P01', sqlstate]];
    end;

    -- 9. Bersebelahan 11:00–12:00 boleh
    begin
      insert into public.reservations (user_id, facility_id, reservation_date, start_time, end_time, purpose, participant_count)
      values (v_user, v_facility, '2099-12-31', '11:00', '12:00', 'cek', 1);
      v_results := v_results || array[['mulai tepat saat yang lain selesai', 'ok', 'ok']];
    exception when others then
      v_results := v_results || array[['mulai tepat saat yang lain selesai', 'ok', sqlstate]];
    end;

    -- 10. Overlap dengan status cancelled boleh (tidak memblokir)
    begin
      insert into public.reservations (user_id, facility_id, reservation_date, start_time, end_time, purpose, participant_count, status)
      values (v_user, v_facility, '2099-12-31', '09:30', '10:30', 'cek', 1, 'cancelled');
      v_results := v_results || array[['baris cancelled tidak terkena anti-overlap', 'ok', 'ok']];
    exception when others then
      v_results := v_results || array[['baris cancelled tidak terkena anti-overlap', 'ok', sqlstate]];
    end;

    -- 11. Fasilitas dengan histori reservasi tidak dapat dihapus
    begin
      delete from public.facilities where id = v_facility;
      v_results := v_results || array[['hapus fasilitas yang punya reservasi', '23503', 'ok']];
    exception when others then
      v_results := v_results || array[['hapus fasilitas yang punya reservasi', '23503', sqlstate]];
    end;

    -- 12. notifications.reservation_id menjadi NULL bila reservasi dihapus
    begin
      insert into public.notifications (user_id, reservation_id, title, message)
      values (v_user, v_reservation, 'cek', 'cek')
      returning id into v_notification;
      delete from public.reservations where id = v_reservation;
      if exists (select 1 from public.notifications where id = v_notification and reservation_id is null) then
        v_results := v_results || array[['notifikasi: reservation_id SET NULL', 'ok', 'ok']];
      else
        v_results := v_results || array[['notifikasi: reservation_id SET NULL', 'ok', 'tidak null']];
      end if;
    exception when others then
      v_results := v_results || array[['notifikasi: reservation_id SET NULL', 'ok', sqlstate]];
    end;

    -- 13. Role profile tidak valid
    begin
      update public.profiles set role = 'superadmin' where id = v_user;
      v_results := v_results || array[['role profile tidak valid', '23514', 'ok']];
    exception when others then
      v_results := v_results || array[['role profile tidak valid', '23514', sqlstate]];
    end;

    -- 14. Kapasitas fasilitas 0
    begin
      insert into public.facilities (name, location, capacity) values ('[VERIFIKASI] Nol', '-', 0);
      v_results := v_results || array[['kapasitas fasilitas 0', '23514', 'ok']];
    exception when others then
      v_results := v_results || array[['kapasitas fasilitas 0', '23514', sqlstate]];
    end;

    -- Batalkan semua data uji.
    raise exception using errcode = 'RV999', message = 'rollback data verifikasi';
  exception when sqlstate 'RV999' then
    null;
  end;

  for i in 1 .. coalesce(array_length(v_results, 1), 0) loop
    insert into reservio_constraint_results
    values (i, v_results[i][1], v_results[i][2], v_results[i][3], v_results[i][2] = v_results[i][3]);
  end loop;
end;
$$;

select * from reservio_constraint_results order by no;
