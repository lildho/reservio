import { describe, expect, it } from "vitest";
import { reservationErrorFromRpc, validateReservation } from "./reservation";
import {
  addDays,
  formatDuration,
  jakartaNow,
  overlaps,
  reservationCode,
} from "@/lib/reservations/format";

// 2026-11-28 10:00 WIB = 03:00 UTC
const NOW = new Date("2026-11-28T03:00:00Z");
const FACILITY = "8b7f2c4e-1d2a-4c3b-9e8f-0a1b2c3d4e5f";

const valid = {
  facilityId: FACILITY,
  date: "2026-11-29",
  startTime: "09:00",
  endTime: "11:00",
  participantCount: "10",
  purpose: "Rapat koordinasi tim proyek",
};

describe("jakartaNow", () => {
  it("memakai zona Asia/Jakarta, bukan UTC", () => {
    expect(jakartaNow(new Date("2026-11-28T18:30:00Z"))).toEqual({ date: "2026-11-29", time: "01:30" });
  });
});

describe("validateReservation", () => {
  it("menerima input valid", () => {
    const result = validateReservation(valid, { capacity: 12, now: NOW });
    expect(result).toEqual({
      ok: true,
      data: { ...valid, participantCount: 10 },
    });
  });

  it("menolak tanggal masa lalu (TC-15)", () => {
    const result = validateReservation({ ...valid, date: "2026-11-27" }, { now: NOW });
    expect(!result.ok && result.fieldErrors.date).toBeTruthy();
  });

  it("menolak jam mulai yang sudah lewat hari ini", () => {
    const result = validateReservation({ ...valid, date: "2026-11-28", startTime: "09:30" }, { now: NOW });
    expect(!result.ok && result.fieldErrors.startTime).toBeTruthy();
  });

  it.each([
    ["11:00", "11:00"],
    ["11:00", "10:00"],
  ])("menolak jam selesai %s→%s (TC-14)", (startTime, endTime) => {
    const result = validateReservation({ ...valid, startTime, endTime }, { now: NOW });
    expect(!result.ok && result.fieldErrors.endTime).toBeTruthy();
  });

  it("menolak peserta melebihi kapasitas (TC-13) dan peserta 0", () => {
    const over = validateReservation({ ...valid, participantCount: "13" }, { capacity: 12, now: NOW });
    expect(!over.ok && over.fieldErrors.participantCount).toContain("12");
    const zero = validateReservation({ ...valid, participantCount: "0" }, { now: NOW });
    expect(!zero.ok && zero.fieldErrors.participantCount).toBeTruthy();
  });

  it("menolak tanggal tidak nyata, jam rusak, dan tujuan terlalu pendek", () => {
    const result = validateReservation(
      { ...valid, date: "2026-02-30", startTime: "25:00", purpose: "rapat", facilityId: "x" },
      { now: NOW },
    );
    expect(Object.keys(!result.ok ? result.fieldErrors : {}).sort()).toEqual([
      "date",
      "facilityId",
      "purpose",
      "startTime",
    ]);
  });
});

describe("overlaps (prd.md §5.2)", () => {
  it("09–11 vs 10–12 bentrok; 11–12 dan 08–09 tidak", () => {
    expect(overlaps("10:00", "12:00", "09:00", "11:00")).toBe(true);
    expect(overlaps("11:00", "12:00", "09:00", "11:00")).toBe(false);
    expect(overlaps("08:00", "09:00", "09:00", "11:00")).toBe(false);
  });
});

describe("helper format", () => {
  it("menghitung durasi, kode, dan tanggal", () => {
    expect(formatDuration("09:00:00", "11:30:00")).toBe("2,5 jam");
    expect(formatDuration("09:00", "09:30")).toBe("30 menit");
    expect(reservationCode("1a2b3c4d-0000-4000-8000-000000000000")).toBe("RSV-1A2B3C4D");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("memetakan kode error RPC", () => {
    expect(reservationErrorFromRpc({ code: "P0001", message: "slot_conflict" }).field).toBe("startTime");
    expect(reservationErrorFromRpc({ code: "42501", message: "x" }).code).toBe("unknown");
  });
});
