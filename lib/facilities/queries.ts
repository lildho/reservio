import "server-only";
import { createClient } from "@/lib/supabase/server";
import { toIlikePattern } from "@/lib/validations/facility";
import { isFacilityStatus, type FacilityStatus } from "@/lib/reservation-status";
import type { Facility } from "@/types/models";

/**
 * Facility reads. Every query uses the caller's user-scoped client, so RLS
 * decides visibility: anon/users see only `active` rows, admins see all
 * (supabase/migrations/20261127000300_rls_policies.sql).
 */

export const ADMIN_PAGE_SIZE = 10;
export const CATALOG_PAGE_SIZE = 12;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID_PATTERN.test(value);
}

export type FacilityStats = {
  total: number;
  active: number;
  inactive: number;
  averageCapacity: number;
};

export async function getFacilityStats(): Promise<FacilityStats> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("facilities").select("status, capacity");
  if (error) throw new Error("Gagal memuat ringkasan fasilitas.");
  const total = data.length;
  const active = data.filter((row) => row.status === "active").length;
  const capacitySum = data.reduce((sum, row) => sum + row.capacity, 0);
  return {
    total,
    active,
    inactive: total - active,
    averageCapacity: total ? Math.round(capacitySum / total) : 0,
  };
}

export type FacilityListParams = {
  q?: string;
  status?: string;
  page?: number;
};

export type FacilityPage = {
  rows: Facility[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
};

export function parseListParams(searchParams: Record<string, string | string[] | undefined>) {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const q = first(searchParams.q).slice(0, 80);
  const status = first(searchParams.status);
  const page = Number.parseInt(first(searchParams.page), 10);
  return {
    q,
    status: isFacilityStatus(status) ? status : ("" as const),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

async function listFacilities(
  { q, status, page = 1 }: { q?: string; status?: FacilityStatus | ""; page?: number },
  pageSize: number,
  order: "updated" | "name",
): Promise<FacilityPage> {
  const supabase = await createClient();
  const from = (page - 1) * pageSize;
  let query = supabase.from("facilities").select("*", { count: "exact" });

  const pattern = q ? toIlikePattern(q) : null;
  if (pattern) query = query.or(`name.ilike.${pattern},location.ilike.${pattern}`);
  if (status) query = query.eq("status", status);

  query =
    order === "updated"
      ? query.order("updated_at", { ascending: false }).order("id")
      : query.order("name").order("id");

  const { data, count, error } = await query.range(from, from + pageSize - 1);
  // PostgREST answers 416 (PGRST103) when the page is past the end.
  if (error && error.code !== "PGRST103") throw new Error("Gagal memuat daftar fasilitas.");
  const total = count ?? 0;
  return {
    rows: data ?? [],
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    pageSize,
  };
}

/** Admin table: every facility (RLS lets only admins see inactive ones). */
export function listAdminFacilities(params: { q?: string; status?: FacilityStatus | ""; page?: number }) {
  return listFacilities(params, ADMIN_PAGE_SIZE, "updated");
}

/** Public catalog: active facilities only, enforced here and by RLS. */
export function listCatalogFacilities(params: { q?: string; page?: number }) {
  return listFacilities({ ...params, status: "active" }, CATALOG_PAGE_SIZE, "name");
}

export async function listFeaturedFacilities(limit = 3): Promise<Facility[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("facilities")
    .select("*")
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw new Error("Gagal memuat fasilitas.");
  return data;
}

/** Any facility the caller may see (admins: all; others: active only). */
export async function getFacility(id: string): Promise<Facility | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("facilities").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Gagal memuat fasilitas.");
  return data;
}

/** Public detail page: never shows an inactive facility, even to admins. */
export async function getActiveFacility(id: string): Promise<Facility | null> {
  const facility = await getFacility(id);
  return facility?.status === "active" ? facility : null;
}

/** Reservation history count (admins see all rows through RLS). */
export async function countFacilityReservations(id: string): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("reservations")
    .select("id", { count: "exact", head: true })
    .eq("facility_id", id);
  if (error) throw new Error("Gagal memeriksa riwayat reservasi.");
  return count ?? 0;
}
