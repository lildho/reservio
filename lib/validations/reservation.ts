import type { FieldErrors, ValidationResult } from "@/lib/validations/auth";
import { jakartaNow, minutes } from "@/lib/reservations/format";

/**
 * Input checks for the reservation form. They mirror create_reservation
 * (migration 20261128000200) for good error messages; the RPC remains the
 * authority, including the slot conflict check.
 */

export const PURPOSE_MIN = 10;
export const PURPOSE_MAX = 500;
export const ADMIN_NOTE_MAX = 500;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type ReservationInput = {
  facilityId: string;
  date: string;
  startTime: string;
  endTime: string;
  participantCount: number;
  purpose: string;
};

export type ReservationField = keyof ReservationInput;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function isRealDate(value: string) {
  if (!DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function validateReservation(
  raw: Record<ReservationField, unknown>,
  options: { capacity?: number; now?: Date } = {},
): ValidationResult<ReservationInput, ReservationField> {
  const facilityId = text(raw.facilityId);
  const date = text(raw.date);
  const startTime = text(raw.startTime);
  const endTime = text(raw.endTime);
  const countText = text(raw.participantCount);
  const purpose = text(raw.purpose).replace(/\r\n/g, "\n");
  const today = jakartaNow(options.now);
  const fieldErrors: FieldErrors<ReservationField> = {};

  if (!UUID_PATTERN.test(facilityId)) fieldErrors.facilityId = "Pilih fasilitas.";

  if (!date) fieldErrors.date = "Tanggal reservasi wajib diisi.";
  else if (!isRealDate(date)) fieldErrors.date = "Format tanggal tidak valid.";
  else if (date < today.date) fieldErrors.date = "Tanggal reservasi tidak boleh di masa lalu.";

  if (!startTime) fieldErrors.startTime = "Jam mulai wajib diisi.";
  else if (!TIME_PATTERN.test(startTime)) fieldErrors.startTime = "Format jam tidak valid.";
  if (!endTime) fieldErrors.endTime = "Jam selesai wajib diisi.";
  else if (!TIME_PATTERN.test(endTime)) fieldErrors.endTime = "Format jam tidak valid.";

  if (!fieldErrors.startTime && !fieldErrors.endTime) {
    if (minutes(endTime) <= minutes(startTime)) fieldErrors.endTime = "Jam selesai harus setelah jam mulai.";
    else if (!fieldErrors.date && date === today.date && minutes(startTime) <= minutes(today.time))
      fieldErrors.startTime = "Jam mulai sudah lewat untuk hari ini.";
  }

  const participantCount = Number(countText);
  if (!countText) fieldErrors.participantCount = "Jumlah peserta wajib diisi.";
  else if (!/^\d+$/.test(countText) || !Number.isSafeInteger(participantCount))
    fieldErrors.participantCount = "Jumlah peserta harus berupa bilangan bulat.";
  else if (participantCount < 1) fieldErrors.participantCount = "Jumlah peserta minimal 1 orang.";
  else if (options.capacity !== undefined && participantCount > options.capacity)
    fieldErrors.participantCount = `Jumlah peserta melebihi kapasitas ruangan (maks. ${options.capacity} orang).`;

  if (!purpose) fieldErrors.purpose = "Tujuan reservasi wajib diisi.";
  else if (purpose.length < PURPOSE_MIN) fieldErrors.purpose = `Tujuan minimal ${PURPOSE_MIN} karakter.`;
  else if (purpose.length > PURPOSE_MAX) fieldErrors.purpose = `Tujuan maksimal ${PURPOSE_MAX} karakter.`;

  return Object.keys(fieldErrors).length > 0
    ? { ok: false, fieldErrors }
    : { ok: true, data: { facilityId, date, startTime, endTime, participantCount, purpose } };
}

/** Business error codes raised by the reservation RPCs (SQLSTATE P0001). */
export const RESERVATION_ERRORS: Record<string, { message: string; field?: ReservationField }> = {
  not_authenticated: { message: "Sesi Anda berakhir. Silakan masuk kembali." },
  forbidden: { message: "Akun Anda tidak memiliki izin untuk tindakan ini." },
  invalid_input: { message: "Data reservasi belum lengkap." },
  facility_not_found: { message: "Fasilitas tidak ditemukan.", field: "facilityId" },
  facility_inactive: {
    message: "Fasilitas sedang tidak aktif sehingga tidak dapat direservasi.",
    field: "facilityId",
  },
  past_date: { message: "Tanggal reservasi tidak boleh di masa lalu.", field: "date" },
  past_time: { message: "Jam mulai sudah lewat untuk hari ini.", field: "startTime" },
  invalid_time_range: { message: "Jam selesai harus setelah jam mulai.", field: "endTime" },
  invalid_participants: { message: "Jumlah peserta minimal 1 orang.", field: "participantCount" },
  capacity_exceeded: { message: "Jumlah peserta melebihi kapasitas ruangan.", field: "participantCount" },
  invalid_purpose: {
    message: `Tujuan reservasi harus ${PURPOSE_MIN}–${PURPOSE_MAX} karakter.`,
    field: "purpose",
  },
  slot_conflict: {
    message: "Jadwal bentrok dengan reservasi lain yang menunggu persetujuan atau sudah disetujui. Pilih waktu lain.",
    field: "startTime",
  },
  reservation_not_found: { message: "Reservasi tidak ditemukan." },
  not_pending: { message: "Reservasi ini sudah diproses sehingga statusnya tidak dapat diubah lagi." },
  invalid_decision: { message: "Keputusan tidak valid." },
  invalid_note: { message: `Catatan admin maksimal ${ADMIN_NOTE_MAX} karakter.` },
};

export function reservationErrorFromRpc(error: { code?: string; message?: string } | null) {
  if (error?.code === "P0001" && error.message && RESERVATION_ERRORS[error.message]) {
    return { code: error.message, ...RESERVATION_ERRORS[error.message]! };
  }
  return { code: "unknown", message: "Terjadi kesalahan saat memproses reservasi. Coba lagi." };
}
