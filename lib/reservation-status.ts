/**
 * Reservation and facility status vocabulary (prd.md §4.3, §8.2).
 * UI labels follow DESIGN.md §4 (Bahasa Indonesia).
 */

export const RESERVATION_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
] as const;

export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const FACILITY_STATUSES = ["active", "inactive"] as const;

export type FacilityStatus = (typeof FACILITY_STATUSES)[number];

export type StatusTone = "warning" | "success" | "danger" | "neutral";

export const RESERVATION_STATUS_META: Record<
  ReservationStatus,
  { label: string; tone: StatusTone; blocksSlot: boolean }
> = {
  pending: { label: "Menunggu Persetujuan", tone: "warning", blocksSlot: true },
  approved: { label: "Disetujui", tone: "success", blocksSlot: true },
  rejected: { label: "Ditolak", tone: "danger", blocksSlot: false },
  cancelled: { label: "Dibatalkan", tone: "neutral", blocksSlot: false },
};

export const FACILITY_STATUS_META: Record<
  FacilityStatus,
  { label: string; tone: StatusTone }
> = {
  active: { label: "Aktif", tone: "success" },
  inactive: { label: "Tidak Aktif", tone: "neutral" },
};

export function isReservationStatus(value: unknown): value is ReservationStatus {
  return (
    typeof value === "string" &&
    (RESERVATION_STATUSES as readonly string[]).includes(value)
  );
}

export function isFacilityStatus(value: unknown): value is FacilityStatus {
  return (
    typeof value === "string" &&
    (FACILITY_STATUSES as readonly string[]).includes(value)
  );
}
