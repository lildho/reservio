import { describe, expect, it } from "vitest";
import {
  FACILITY_STATUS_META,
  RESERVATION_STATUS_META,
  isFacilityStatus,
  isReservationStatus,
} from "./reservation-status";

describe("reservation status vocabulary", () => {
  it("only pending and approved block a slot (prd.md §4.3)", () => {
    const blocking = Object.entries(RESERVATION_STATUS_META)
      .filter(([, meta]) => meta.blocksSlot)
      .map(([status]) => status);
    expect(blocking.sort()).toEqual(["approved", "pending"]);
  });

  it("uses Bahasa Indonesia labels", () => {
    expect(RESERVATION_STATUS_META.pending.label).toBe("Menunggu Persetujuan");
    expect(RESERVATION_STATUS_META.approved.label).toBe("Disetujui");
    expect(RESERVATION_STATUS_META.rejected.label).toBe("Ditolak");
    expect(RESERVATION_STATUS_META.cancelled.label).toBe("Dibatalkan");
    expect(FACILITY_STATUS_META.inactive.label).toBe("Tidak Aktif");
  });

  it("rejects unknown status values", () => {
    expect(isReservationStatus("pending")).toBe(true);
    expect(isReservationStatus("done")).toBe(false);
    expect(isReservationStatus(undefined)).toBe(false);
    expect(isFacilityStatus("active")).toBe(true);
    expect(isFacilityStatus("archived")).toBe(false);
  });
});
