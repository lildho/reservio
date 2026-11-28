import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/facilities/queries";
import { RESERVATION_STATUSES, isReservationStatus, type ReservationStatus } from "@/lib/reservation-status";

/**
 * Reservation reads with the caller's session. RLS limits users to their own
 * rows and lets admins read everything (migration 20261127000300); the user
 * queries also filter by user_id explicitly.
 */

export const RESERVATION_PAGE_SIZE = 10;

const FACILITY_COLUMNS = "id, name, location, capacity, status, image_url";
const REQUESTER_COLUMNS = "id, full_name, email";

export type StatusCounts = Record<ReservationStatus | "all", number>;

function emptyCounts(): StatusCounts {
  return { all: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 };
}

type DbClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Exact per-status counts via HEAD count queries (no row transfer and no
 * PostgREST max-rows truncation), so dashboard numbers match the database.
 * RLS still applies: a user only counts their own rows.
 */
async function statusCounts(
  supabase: DbClient,
  filters: { userId?: string; date?: string } = {},
): Promise<StatusCounts> {
  const results = await Promise.all(
    RESERVATION_STATUSES.map((status) => {
      let query = supabase.from("reservations").select("id", { count: "exact", head: true }).eq("status", status);
      if (filters.userId) query = query.eq("user_id", filters.userId);
      if (filters.date) query = query.eq("reservation_date", filters.date);
      return query;
    }),
  );
  if (results.some((result) => result.error)) throw new Error("Gagal memuat ringkasan reservasi.");
  const counts = emptyCounts();
  RESERVATION_STATUSES.forEach((status, index) => {
    counts[status] = results[index]!.count ?? 0;
    counts.all += counts[status];
  });
  return counts;
}

export function parseReservationParams(searchParams: Record<string, string | string[] | undefined>) {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const status = first(searchParams.status);
  const date = first(searchParams.date);
  const page = Number.parseInt(first(searchParams.page), 10);
  return {
    status: isReservationStatus(status) ? status : ("" as const),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

async function currentUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

export async function listMyReservations({ status, page = 1 }: { status?: ReservationStatus | ""; page?: number }) {
  const { supabase, userId } = await currentUserId();
  if (!userId) throw new Error("Sesi tidak ditemukan.");

  let listQuery = supabase
    .from("reservations")
    .select(`*, facility:facilities(${FACILITY_COLUMNS})`, { count: "exact" })
    .eq("user_id", userId);
  if (status) listQuery = listQuery.eq("status", status);

  const from = (page - 1) * RESERVATION_PAGE_SIZE;
  const [counts, listResult] = await Promise.all([
    statusCounts(supabase, { userId }),
    listQuery
      .order("reservation_date", { ascending: false })
      .order("start_time", { ascending: false })
      .range(from, from + RESERVATION_PAGE_SIZE - 1),
  ]);
  if (listResult.error && listResult.error.code !== "PGRST103")
    throw new Error("Gagal memuat reservasi.");

  const total = listResult.count ?? 0;
  return {
    rows: listResult.data ?? [],
    counts,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / RESERVATION_PAGE_SIZE)),
    pageSize: RESERVATION_PAGE_SIZE,
  };
}

export async function getMyReservation(id: string) {
  if (!isUuid(id)) return null;
  const { supabase, userId } = await currentUserId();
  if (!userId) return null;
  const { data, error } = await supabase
    .from("reservations")
    .select(`*, facility:facilities(${FACILITY_COLUMNS})`)
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("Gagal memuat reservasi.");
  return data;
}

export async function listAdminReservations({
  status,
  date,
  page = 1,
}: {
  status?: ReservationStatus | "";
  date?: string;
  page?: number;
}) {
  const supabase = await createClient();
  let listQuery = supabase
    .from("reservations")
    .select(`*, facility:facilities(${FACILITY_COLUMNS}), requester:profiles(${REQUESTER_COLUMNS})`, {
      count: "exact",
    });
  if (date) listQuery = listQuery.eq("reservation_date", date);
  if (status) listQuery = listQuery.eq("status", status);

  const from = (page - 1) * RESERVATION_PAGE_SIZE;
  const [counts, listResult] = await Promise.all([
    statusCounts(supabase, { date: date || undefined }),
    // Newest submissions first.
    listQuery
      .order("created_at", { ascending: false })
      .range(from, from + RESERVATION_PAGE_SIZE - 1),
  ]);
  if (listResult.error && listResult.error.code !== "PGRST103")
    throw new Error("Gagal memuat reservasi.");

  const total = listResult.count ?? 0;
  return {
    rows: listResult.data ?? [],
    counts,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / RESERVATION_PAGE_SIZE)),
    pageSize: RESERVATION_PAGE_SIZE,
  };
}

export async function getReservationForAdmin(id: string) {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reservations")
    .select(`*, facility:facilities(${FACILITY_COLUMNS}), requester:profiles(${REQUESTER_COLUMNS})`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Gagal memuat reservasi.");
  return data;
}

/** Active facilities for the reservation form selector. */
export async function listBookableFacilities() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("facilities")
    .select("id, name, location, capacity, image_url")
    .eq("status", "active")
    .order("name");
  if (error) throw new Error("Gagal memuat fasilitas.");
  return data;
}

export type BusySlot = { start: string; end: string; status: ReservationStatus };

/** Informative only: create_reservation re-checks atomically on submit. */
export async function getFacilityAvailability(facilityId: string, date: string): Promise<BusySlot[]> {
  if (!isUuid(facilityId) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_facility_availability", {
    p_facility_id: facilityId,
    p_date: date,
  });
  if (error) throw new Error("Gagal memuat ketersediaan.");
  return data
    .filter((row) => isReservationStatus(row.status))
    .map((row) => ({ start: row.start_time.slice(0, 5), end: row.end_time.slice(0, 5), status: row.status as ReservationStatus }));
}


const RECENT_LIMIT = 5;

/** User dashboard: own status counts + latest submissions (prd.md §11.5). */
export async function getUserDashboard() {
  const { supabase, userId } = await currentUserId();
  if (!userId) throw new Error("Sesi tidak ditemukan.");
  const [counts, recent, facilities] = await Promise.all([
    statusCounts(supabase, { userId }),
    supabase
      .from("reservations")
      .select(`*, facility:facilities(${FACILITY_COLUMNS})`)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(RECENT_LIMIT),
    supabase.from("facilities").select("id", { count: "exact", head: true }).eq("status", "active"),
  ]);
  if (recent.error || facilities.error) throw new Error("Gagal memuat ringkasan.");
  return { counts, recent: recent.data, activeFacilities: facilities.count ?? 0 };
}

/** Admin dashboard: global counts + newest requests (prd.md §11.6). */
export async function getAdminDashboard() {
  const supabase = await createClient();
  const [counts, recent, facilities] = await Promise.all([
    statusCounts(supabase),
    supabase
      .from("reservations")
      .select(`*, facility:facilities(${FACILITY_COLUMNS}), requester:profiles(${REQUESTER_COLUMNS})`)
      .order("created_at", { ascending: false })
      .limit(RECENT_LIMIT),
    supabase.from("facilities").select("id", { count: "exact", head: true }).eq("status", "active"),
  ]);
  if (recent.error || facilities.error) throw new Error("Gagal memuat ringkasan.");
  return { counts, recent: recent.data, activeFacilities: facilities.count ?? 0 };
}
