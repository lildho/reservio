import { describe, expect, it } from "vitest";
import { DEFAULT_FACILITY_IMAGE, facilityFallbackImage, facilityImageSrc } from "./images";

describe("facilityFallbackImage", () => {
  it("memilih gambar sesuai jenis fasilitas", () => {
    expect(facilityFallbackImage("Ruang Rapat Anggrek")).toBe("/facilities/rapat-kecil.jpg");
    expect(facilityFallbackImage("Ruang Rapat Melati")).toBe("/facilities/rapat.jpg");
    expect(facilityFallbackImage("Aula Serbaguna")).toBe("/facilities/aula.jpg");
    expect(facilityFallbackImage("Laboratorium Komputer 1")).toBe("/facilities/lab-komputer.jpg");
    expect(facilityFallbackImage("Ruang Diskusi Kenanga")).toBe("/facilities/ruang-diskusi.jpg");
    expect(facilityFallbackImage("Studio Multimedia")).toBe("/facilities/studio.jpg");
  });

  it("memakai gambar umum bila tidak ada kata kunci yang cocok", () => {
    expect(facilityFallbackImage("Gedung Baru")).toBe(DEFAULT_FACILITY_IMAGE);
  });
});

describe("facilityImageSrc", () => {
  it("foto unggahan admin diutamakan", () => {
    expect(facilityImageSrc("https://x.supabase.co/a.jpg", "Aula Serbaguna")).toBe("https://x.supabase.co/a.jpg");
    expect(facilityImageSrc(null, "Aula Serbaguna")).toBe("/facilities/aula.jpg");
  });
});
