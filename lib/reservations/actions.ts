"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth/session";
import { isUuid } from "@/lib/facilities/queries";
import { getFacilityAvailability, type BusySlot } from "@/lib/reservations/queries";
import {
  ADMIN_NOTE_MAX,
  RESERVATION_ERRORS,
  reservationErrorFromRpc,
  validateReservation,
  type ReservationField,
} from "@/lib/validations/reservation";

/**
 * Reservation Server Actions. They validate input for clear messages, then
 * call the SECURITY DEFINER RPCs with the caller's own session so auth.uid()
 * is the real user (docs/system-design.md §7). Identity, role, status and
 * conflicts are re-checked atomically inside the database.
 */

export type ReservationFormState = {
  status: "idle" | "error";
  message?: string;
  conflict?: boolean;
  fieldErrors?: Partial<Record<ReservationField, string>>;
  values?: Record<string, string>;
};

export type ReservationActionResult = { ok: true; message: string } | { ok: false; message: string };

const FIELDS: ReservationField[] = ["facilityId", "date", "startTime", "endTime", "participantCount", "purpose"];

async function sessionRole() {
  const session = await getSession();
  return session.status === "authenticated" ? session.profile.role : null;
}

export async function createReservation(
  _prev: ReservationFormState,
  formData: FormData,
): Promise<ReservationFormState> {
  const values = Object.fromEntries(
    FIELDS.map((name) => [name, typeof formData.get(name) === "string" ? (formData.get(name) as string) : ""]),
  ) as Record<ReservationField, string>;

  const role = await sessionRole();
  if (role !== "user") {
    return {
      status: "error",
      message: role ? RESERVATION_ERRORS.forbidden!.message : RESERVATION_ERRORS.not_authenticated!.message,
      values,
    };
  }

  const parsed = validateReservation(values);
  if (!parsed.ok) return { status: "error", fieldErrors: parsed.fieldErrors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_reservation", {
    p_facility_id: parsed.data.facilityId,
    p_reservation_date: parsed.data.date,
    p_start_time: parsed.data.startTime,
    p_end_time: parsed.data.endTime,
    p_purpose: parsed.data.purpose,
    p_participant_count: parsed.data.participantCount,
  });

  if (error || !data) {
    const mapped = reservationErrorFromRpc(error);
    return {
      status: "error",
      message: mapped.message,
      conflict: mapped.code === "slot_conflict",
      fieldErrors: mapped.field ? { [mapped.field]: mapped.message } : undefined,
      values,
    };
  }

  redirect(`/dashboard/reservations/${data}?flash=reservation-created`);
}

export async function cancelReservation(id: string): Promise<ReservationActionResult> {
  if (!isUuid(id)) return { ok: false, message: RESERVATION_ERRORS.reservation_not_found!.message };
  if ((await sessionRole()) !== "user") return { ok: false, message: RESERVATION_ERRORS.forbidden!.message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_reservation", { p_reservation_id: id });
  if (error) return { ok: false, message: reservationErrorFromRpc(error).message };

  refresh();
  return { ok: true, message: "Reservasi dibatalkan. Slot jadwal kembali tersedia." };
}

export async function reviewReservation(
  id: string,
  decision: string,
  note: string,
): Promise<ReservationActionResult> {
  if (!isUuid(id)) return { ok: false, message: RESERVATION_ERRORS.reservation_not_found!.message };
  if (decision !== "approved" && decision !== "rejected")
    return { ok: false, message: RESERVATION_ERRORS.invalid_decision!.message };
  const trimmed = note.trim();
  if (trimmed.length > ADMIN_NOTE_MAX) return { ok: false, message: RESERVATION_ERRORS.invalid_note!.message };
  if ((await sessionRole()) !== "admin") return { ok: false, message: RESERVATION_ERRORS.forbidden!.message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("review_reservation", {
    p_reservation_id: id,
    p_decision: decision,
    p_admin_note: trimmed || undefined,
  });
  if (error) return { ok: false, message: reservationErrorFromRpc(error).message };

  refresh();
  return {
    ok: true,
    message: decision === "approved" ? "Reservasi disetujui. Pemohon mendapat notifikasi." : "Reservasi ditolak. Pemohon mendapat notifikasi.",
  };
}

/** Busy slots for the form's availability panel (informative only). */
export async function checkAvailability(
  facilityId: string,
  date: string,
): Promise<{ ok: true; slots: BusySlot[] } | { ok: false }> {
  try {
    return { ok: true, slots: await getFacilityAvailability(facilityId, date) };
  } catch {
    return { ok: false };
  }
}
