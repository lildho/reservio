import { describe, expect, it } from "vitest";
import { facilityImagePath, storagePathFromUrl } from "./storage";

const BASE = "https://abc.supabase.co/storage/v1/object/public/facility-images/";

describe("facility image storage paths", () => {
  it("membuat path dengan ekstensi sesuai tipe", () => {
    expect(facilityImagePath("image/webp", "x")).toBe("facilities/x.webp");
    expect(facilityImagePath("image/jpeg", "y")).toBe("facilities/y.jpg");
  });

  it("menurunkan path objek dari URL publik", () => {
    expect(storagePathFromUrl(`${BASE}facilities/a.png`)).toBe("facilities/a.png");
    expect(storagePathFromUrl(`${BASE}facilities/a.png?t=1`)).toBe("facilities/a.png");
  });

  it("mengabaikan URL lain atau traversal", () => {
    expect(storagePathFromUrl("https://example.com/a.png")).toBeNull();
    expect(storagePathFromUrl(`${BASE}../other/a.png`)).toBeNull();
    expect(storagePathFromUrl(null)).toBeNull();
  });
});
