-- Reservio — seed data DEMO untuk Supabase development project.
-- Data fiktif; aman dijalankan berulang (tidak menduplikasi, tidak menghapus apa pun).
-- Jalankan: `npx supabase db push --include-seed` atau tempel di SQL Editor.

insert into public.facilities (name, location, capacity, description, status)
select v.name, v.location, v.capacity, v.description, v.status
from (
  values
    ('Ruang Rapat Anggrek', 'Gedung A, Lantai 2', 12,
     '[Data demo] Ruang rapat kecil dengan layar TV 55", papan tulis, dan konferensi video.', 'active'),
    ('Ruang Rapat Melati', 'Gedung A, Lantai 3', 20,
     '[Data demo] Ruang rapat menengah dengan proyektor dan sistem audio.', 'active'),
    ('Aula Serbaguna', 'Gedung B, Lantai 1', 150,
     '[Data demo] Aula untuk seminar, workshop, dan acara besar. Tersedia panggung dan sound system.', 'active'),
    ('Laboratorium Komputer 1', 'Gedung C, Lantai 2', 40,
     '[Data demo] Laboratorium dengan 40 unit komputer dan proyektor.', 'active'),
    ('Ruang Diskusi Kenanga', 'Perpustakaan, Lantai 2', 6,
     '[Data demo] Ruang diskusi kecil untuk kerja kelompok.', 'active'),
    ('Studio Multimedia', 'Gedung C, Lantai 4', 10,
     '[Data demo] Studio rekaman dan produksi konten. Sedang renovasi.', 'inactive')
) as v(name, location, capacity, description, status)
where not exists (
  select 1 from public.facilities f where f.name = v.name
);
