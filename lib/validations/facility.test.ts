import { describe, expect, it } from "vitest";
import { detectImageType, toIlikePattern, validateFacility } from "./facility";

const valid = {
  name: "  Ruang   Rapat Anggrek ",
  location: "Gedung A, Lantai 2",
  capacity: "12",
  description: "  Proyektor dan papan tulis.  ",
  status: "active",
};

describe("validateFacility", () => {
  it("menormalkan input valid", () => {
    expect(validateFacility(valid)).toEqual({
      ok: true,
      data: {
        name: "Ruang Rapat Anggrek",
        location: "Gedung A, Lantai 2",
        capacity: 12,
        description: "Proyektor dan papan tulis.",
        status: "active",
      },
    });
  });

  it("deskripsi kosong menjadi null", () => {
    const result = validateFacility({ ...valid, description: "   " });
    expect(result.ok && result.data.description).toBeNull();
  });

  it.each(["0", "-5", "1.5", "abc", "", "100001"])("menolak kapasitas %s", (capacity) => {
    const result = validateFacility({ ...valid, capacity });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.capacity).toBeDefined();
  });

  it("mewajibkan nama, lokasi, dan status valid", () => {
    const result = validateFacility({ ...valid, name: " ", location: "", status: "archived" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.fieldErrors).sort()).toEqual(["location", "name", "status"]);
  });

  it("membatasi panjang deskripsi", () => {
    const result = validateFacility({ ...valid, description: "x".repeat(501) });
    expect(result.ok).toBe(false);
  });
});

describe("detectImageType", () => {
  it("mengenali PNG, JPEG, WebP dari signature", () => {
    expect(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    const webp = new TextEncoder().encode("RIFF\u0000\u0000\u0000\u0000WEBPVP8 ");
    expect(detectImageType(webp)).toBe("image/webp");
  });

  it("menolak file lain walau ekstensi/tipe diklaim gambar", () => {
    expect(detectImageType(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBeNull();
    expect(detectImageType(new TextEncoder().encode("GIF89a"))).toBeNull();
  });
});

describe("toIlikePattern", () => {
  it("membungkus kata kunci dan meng-escape wildcard", () => {
    expect(toIlikePattern(" rapat ")).toBe("%rapat%");
    expect(toIlikePattern("50%_off")).toBe("%50\\%\\_off%");
  });

  it("membuang karakter yang merusak filter or()", () => {
    expect(toIlikePattern("a,b(c)")).toBe("%a b c%");
    expect(toIlikePattern("  ,() ")).toBeNull();
  });
});
