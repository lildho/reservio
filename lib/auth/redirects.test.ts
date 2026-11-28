import { describe, expect, it } from "vitest";
import { homeForRole, isAppRole, postLoginPath, safeNextPath } from "./redirects";

describe("safeNextPath", () => {
  it("menerima path relatif same-origin", () => {
    expect(safeNextPath("/dashboard/reservations?status=pending")).toBe("/dashboard/reservations?status=pending");
  });

  it.each(["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "", "dashboard", null, 42])(
    "menolak %s",
    (value) => {
      expect(safeNextPath(value)).toBeNull();
    },
  );
});

describe("postLoginPath", () => {
  it("mengarahkan ke dashboard sesuai role", () => {
    expect(postLoginPath("user", null)).toBe("/dashboard");
    expect(postLoginPath("admin", null)).toBe("/admin");
  });

  it("menghormati next yang boleh dibuka role tersebut", () => {
    expect(postLoginPath("user", "/dashboard/notifications")).toBe("/dashboard/notifications");
    expect(postLoginPath("admin", "/admin/reservations")).toBe("/admin/reservations");
    expect(postLoginPath("user", "/facilities/abc")).toBe("/facilities/abc");
  });

  it("tidak mengarahkan user ke area admin atau admin ke area user", () => {
    expect(postLoginPath("user", "/admin")).toBe("/dashboard");
    expect(postLoginPath("admin", "/dashboard/reservations")).toBe("/admin");
    expect(postLoginPath("user", "/administrator")).toBe("/dashboard");
  });

  it("mengabaikan next berbahaya", () => {
    expect(postLoginPath("user", "//evil.com/dashboard")).toBe("/dashboard");
  });
});

describe("role helpers", () => {
  it("hanya mengenali user dan admin", () => {
    expect(isAppRole("user")).toBe(true);
    expect(isAppRole("admin")).toBe(true);
    expect(isAppRole("superadmin")).toBe(false);
    expect(homeForRole("admin")).toBe("/admin");
  });
});
