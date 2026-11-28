/**
 * Reservation date/time helpers. All business time is Asia/Jakarta (WIB),
 * independent of the server or browser time zone (prd.md §5.1).
 */

export const APP_TIME_ZONE = "Asia/Jakarta";

const DATE_PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Current Jakarta date (YYYY-MM-DD) and time (HH:MM). */
export function jakartaNow(now: Date = new Date()) {
  const parts = Object.fromEntries(DATE_PARTS.formatToParts(now).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

/** Adds days to a YYYY-MM-DD date string (calendar arithmetic, no time zone). */
export function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

/** "HH:MM" from a Postgres time value ("HH:MM:SS"). */
export function hhmm(time: string) {
  return time.slice(0, 5);
}

export function minutes(time: string) {
  const [h = "0", m = "0"] = time.split(":");
  return Number(h) * 60 + Number(m);
}

/** Half-open overlap [start, end) — prd.md §5.2. */
export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return minutes(aStart) < minutes(bEnd) && minutes(aEnd) > minutes(bStart);
}

/** 30-minute steps from 00:00 to 23:30. */
export const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = String(Math.floor(i / 2)).padStart(2, "0");
  return `${h}:${i % 2 ? "30" : "00"}`;
});

const LONG_DATE = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const SHORT_DATE = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const DATE_TIME = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: APP_TIME_ZONE,
});

/** "Kamis, 24 Okt 2024" for a DATE column (no time zone shift). */
export function formatDateLong(date: string) {
  return LONG_DATE.format(new Date(`${date}T00:00:00Z`));
}

export function formatDateShort(date: string) {
  return SHORT_DATE.format(new Date(`${date}T00:00:00Z`));
}

/** "24 Okt 2024, 08.30 WIB" for a timestamptz. */
export function formatDateTime(timestamp: string) {
  return `${DATE_TIME.format(new Date(timestamp))} WIB`;
}

export function formatTimeRange(start: string, end: string) {
  return `${hhmm(start)}–${hhmm(end)} WIB`;
}

/** "2,5 jam" / "30 menit". */
export function formatDuration(start: string, end: string) {
  const total = minutes(end) - minutes(start);
  if (total <= 0) return "";
  if (total < 60) return `${total} menit`;
  return `${(total / 60).toLocaleString("id-ID", { maximumFractionDigits: 2 })} jam`;
}

/** Short human code shown in the UI, e.g. RSV-1A2B3C4D. */
export function reservationCode(id: string) {
  return `RSV-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}
