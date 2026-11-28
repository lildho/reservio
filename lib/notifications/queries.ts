import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * Notification reads with the caller's session. RLS (migration
 * 20261127000300) only returns rows where user_id = auth.uid(); the queries
 * filter by user_id explicitly as well.
 */

export const NOTIFICATION_PAGE_SIZE = 20;

export type NotificationFilter = "" | "unread";

export function parseNotificationParams(searchParams: Record<string, string | string[] | undefined>) {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const page = Number.parseInt(first(searchParams.page), 10);
  return {
    filter: (first(searchParams.filter) === "unread" ? "unread" : "") as NotificationFilter,
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

async function currentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

/** Unread count for the header/sidebar badge; 0 when signed out. */
export async function countUnreadNotifications() {
  const { supabase, userId } = await currentUser();
  if (!userId) return 0;
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_read", false);
  if (error) return 0;
  return count ?? 0;
}

export async function listMyNotifications({ filter, page = 1 }: { filter: NotificationFilter; page?: number }) {
  const { supabase, userId } = await currentUser();
  if (!userId) throw new Error("Sesi tidak ditemukan.");

  let listQuery = supabase
    .from("notifications")
    .select("id, title, message, is_read, reservation_id, created_at", { count: "exact" })
    .eq("user_id", userId);
  if (filter === "unread") listQuery = listQuery.eq("is_read", false);

  const from = (page - 1) * NOTIFICATION_PAGE_SIZE;
  const [allResult, unreadResult, listResult] = await Promise.all([
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_read", false),
    listQuery.order("created_at", { ascending: false }).range(from, from + NOTIFICATION_PAGE_SIZE - 1),
  ]);
  if (allResult.error || unreadResult.error || (listResult.error && listResult.error.code !== "PGRST103"))
    throw new Error("Gagal memuat notifikasi.");

  const total = listResult.count ?? 0;
  return {
    rows: listResult.data ?? [],
    counts: { all: allResult.count ?? 0, unread: unreadResult.count ?? 0 },
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / NOTIFICATION_PAGE_SIZE)),
    pageSize: NOTIFICATION_PAGE_SIZE,
  };
}
