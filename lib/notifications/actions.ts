"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth/session";
import { isUuid } from "@/lib/facilities/queries";

/**
 * Notification mutations go through SECURITY DEFINER RPCs that only touch
 * rows of auth.uid() (migration 20261128000300). The table has no UPDATE
 * grant for clients.
 */

export type NotificationActionResult = { ok: true; message: string } | { ok: false; message: string };

const NOT_FOUND = "Notifikasi tidak ditemukan.";
const FAILED = "Gagal memperbarui notifikasi. Coba lagi.";

export async function markNotificationRead(id: string): Promise<NotificationActionResult> {
  if (!isUuid(id)) return { ok: false, message: NOT_FOUND };
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_notification_read", { p_notification_id: id });
  if (error) return { ok: false, message: error.message.includes("notification_not_found") ? NOT_FOUND : FAILED };
  refresh();
  return { ok: true, message: "Notifikasi ditandai sudah dibaca." };
}

export async function markAllNotificationsRead(): Promise<NotificationActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mark_all_notifications_read");
  if (error) return { ok: false, message: FAILED };
  refresh();
  return {
    ok: true,
    message: data ? `${data} notifikasi ditandai sudah dibaca.` : "Tidak ada notifikasi yang belum dibaca.",
  };
}

/** Click on a notification: mark it read, then open the related reservation. */
export async function openNotification(id: string, reservationId: string | null) {
  const result = await markNotificationRead(id);
  if (!result.ok || !reservationId || !isUuid(reservationId)) return;
  const session = await getSession();
  if (session.status !== "authenticated") redirect("/login");
  const base = session.profile.role === "admin" ? "/admin/reservations" : "/dashboard/reservations";
  redirect(`${base}/${reservationId}`);
}
