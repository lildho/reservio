import { describe, expect, it } from "vitest";
import { formatRelativeTime, notificationKind } from "@/lib/notifications/format";

const NOW = new Date("2026-11-28T10:00:00Z");

describe("formatRelativeTime", () => {
  it("shows 'Baru saja' under a minute", () => {
    expect(formatRelativeTime("2026-11-28T09:59:30Z", NOW)).toBe("Baru saja");
  });
  it("uses minutes, hours and days", () => {
    expect(formatRelativeTime("2026-11-28T09:55:00Z", NOW)).toBe("5 menit yang lalu");
    expect(formatRelativeTime("2026-11-28T07:00:00Z", NOW)).toBe("3 jam yang lalu");
    expect(formatRelativeTime("2026-11-27T10:00:00Z", NOW)).toBe("kemarin");
  });
  it("falls back to an absolute WIB date after 7 days", () => {
    expect(formatRelativeTime("2026-11-01T03:00:00Z", NOW)).toMatch(/1 Nov 2026.*10[.:]00 WIB$/);
  });
});

describe("notificationKind", () => {
  it("maps RPC titles", () => {
    expect(notificationKind("Reservasi disetujui")).toBe("approved");
    expect(notificationKind("Permintaan reservasi baru")).toBe("new-request");
    expect(notificationKind("Lainnya")).toBe("other");
  });
});
