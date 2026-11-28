import { APP_TIME_ZONE } from "@/lib/reservations/format";

const RELATIVE = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });
const ABSOLUTE = new Intl.DateTimeFormat("id-ID", {
  timeZone: APP_TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * "Baru saja", "5 menit yang lalu", "kemarin"… up to 7 days; older items show
 * the absolute date/time in WIB.
 */
export function formatRelativeTime(timestamp: string, now: Date = new Date()) {
  const date = new Date(timestamp);
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return "Baru saja";
  if (abs < 3600) return RELATIVE.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return RELATIVE.format(Math.round(seconds / 3600), "hour");
  if (abs < 7 * 86400) return RELATIVE.format(Math.round(seconds / 86400), "day");
  return `${ABSOLUTE.format(date)} WIB`;
}

export type NotificationKind = "created" | "new-request" | "approved" | "rejected" | "cancelled" | "other";

/**
 * Visual category from the title written by the reservation RPCs
 * (migration 20261128000200). Only affects icon/tone, never access.
 */
export function notificationKind(title: string): NotificationKind {
  switch (title) {
    case "Reservasi diajukan":
      return "created";
    case "Permintaan reservasi baru":
      return "new-request";
    case "Reservasi disetujui":
      return "approved";
    case "Reservasi ditolak":
      return "rejected";
    case "Reservasi dibatalkan":
      return "cancelled";
    default:
      return "other";
  }
}
