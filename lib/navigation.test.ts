import { describe, expect, it } from "vitest";
import { APP_NAV, getBreadcrumbs, isNavItemActive } from "./navigation";

describe("isNavItemActive", () => {
  const [ringkasan, , reservasi] = APP_NAV.user.items;

  it("matches exact href", () => {
    expect(isNavItemActive(ringkasan, "/dashboard")).toBe(true);
  });

  it("does not treat dashboard root as active for nested pages", () => {
    expect(isNavItemActive(ringkasan, "/dashboard/reservations")).toBe(false);
  });

  it("matches nested routes when matchNested is set", () => {
    expect(isNavItemActive(reservasi, "/dashboard/reservations/new")).toBe(true);
    expect(isNavItemActive(reservasi, "/dashboard/reservations/abc")).toBe(true);
  });

  it("does not match sibling prefixes", () => {
    expect(isNavItemActive(reservasi, "/dashboard/reservationsx")).toBe(false);
  });
});

describe("getBreadcrumbs", () => {
  it("uses Ringkasan for dashboard roots", () => {
    expect(getBreadcrumbs("/dashboard").at(-1)?.label).toBe("Ringkasan");
    expect(getBreadcrumbs("/admin").at(-1)?.label).toBe("Ringkasan");
  });

  it("labels dynamic detail and edit routes", () => {
    expect(getBreadcrumbs("/dashboard/reservations/123").at(-1)?.label).toBe("Detail Reservasi");
    expect(getBreadcrumbs("/admin/reservations/123").at(-1)?.label).toBe("Detail Reservasi");
    expect(getBreadcrumbs("/admin/facilities/123/edit").map((c) => c.label)).toEqual([
      "Admin",
      "Kelola Fasilitas",
      "Edit Fasilitas",
    ]);
  });

  it("follows the real route for notifications (fixes mockup breadcrumbs)", () => {
    expect(getBreadcrumbs("/dashboard/notifications").map((c) => c.label)).toEqual([
      "Dashboard",
      "Notifikasi",
    ]);
    expect(getBreadcrumbs("/admin/notifications").map((c) => c.label)).toEqual([
      "Admin",
      "Notifikasi",
    ]);
  });

  it("leaves the last crumb without a link", () => {
    expect(getBreadcrumbs("/dashboard/profile").at(-1)?.href).toBeUndefined();
  });
});
