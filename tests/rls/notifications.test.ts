import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays, jakartaNow } from "@/lib/reservations/format";
import { PERMISSION_DENIED, TEST_ACCOUNTS, anonClient, signedInClient, type DbClient } from "./helpers";

/**
 * Phase 6 quality gate (project-brief.md): notification recipients and the
 * mark-read RPCs (migration 20261128000300), plus dashboard count accuracy.
 * Uses its own "[Uji Otomatis]" facility and a random far-future date; pending
 * rows are cancelled and the facility deactivated afterwards.
 */

const FACILITY = "[Uji Otomatis] Ruang Notifikasi";
const DATE = addDays(jakartaNow().date, 400 + Math.floor(Math.random() * 3000));

let anon: DbClient;
let userA: DbClient;
let userAId: string;
let userB: DbClient;
let admin: DbClient;
let adminId: string;
let facilityId: string;

async function ensureFacility() {
  const { data: existing } = await admin.from("facilities").select("id").eq("name", FACILITY).maybeSingle();
  if (existing) {
    const { error } = await admin.from("facilities").update({ status: "active", capacity: 10 }).eq("id", existing.id);
    if (error) throw error;
    return existing.id;
  }
  const { data, error } = await admin
    .from("facilities")
    .insert({ name: FACILITY, location: "Data uji otomatis", capacity: 10, status: "active", description: "Dibuat oleh npm run test:rls." })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

async function reserve(start: string, end: string) {
  const { data, error } = await userA.rpc("create_reservation", {
    p_facility_id: facilityId,
    p_reservation_date: DATE,
    p_start_time: start,
    p_end_time: end,
    p_purpose: "Uji otomatis notifikasi Fase 6",
    p_participant_count: 3,
  });
  expect(error).toBeNull();
  return data!;
}

async function notificationOf(client: DbClient, reservationId: string, title: string) {
  const { data, error } = await client
    .from("notifications")
    .select("id, user_id, title, message, is_read")
    .eq("reservation_id", reservationId)
    .eq("title", title)
    .single();
  expect(error).toBeNull();
  return data!;
}

function expectCode(result: { error: { code?: string; message?: string } | null }, code: string) {
  expect(result.error?.code).toBe("P0001");
  expect(result.error?.message).toBe(code);
}

beforeAll(async () => {
  anon = anonClient();
  ({ client: userA, userId: userAId } = await signedInClient(TEST_ACCOUNTS.userA));
  ({ client: userB } = await signedInClient(TEST_ACCOUNTS.userB));
  ({ client: admin, userId: adminId } = await signedInClient(TEST_ACCOUNTS.admin));
  facilityId = await ensureFacility();
});

afterAll(async () => {
  const { data } = await userA.from("reservations").select("id").eq("status", "pending").eq("facility_id", facilityId);
  for (const row of data ?? []) await userA.rpc("cancel_reservation", { p_reservation_id: row.id });
  await admin.from("facilities").update({ status: "inactive" }).eq("id", facilityId);
});

describe("isi dan penerima notifikasi", () => {
  it("reservasi baru: user dan admin menerima notifikasi belum dibaca dengan isi yang benar", async () => {
    const id = await reserve("09:00", "10:00");
    const own = await notificationOf(userA, id, "Reservasi diajukan");
    expect(own).toMatchObject({ user_id: userAId, is_read: false });
    expect(own.message).toContain(FACILITY);
    const forAdmin = await notificationOf(admin, id, "Permintaan reservasi baru");
    expect(forAdmin).toMatchObject({ user_id: adminId, is_read: false });
    expect(forAdmin.message).toContain(FACILITY);
  });

  it("keputusan admin: pemilik menerima 'Reservasi ditolak' beserta catatan admin", async () => {
    const id = await reserve("10:00", "11:00");
    const { error } = await admin.rpc("review_reservation", {
      p_reservation_id: id,
      p_decision: "rejected",
      p_admin_note: "Ruangan dipakai acara kampus",
    });
    expect(error).toBeNull();
    const decision = await notificationOf(userA, id, "Reservasi ditolak");
    expect(decision.user_id).toBe(userAId);
    expect(decision.message).toContain("Ruangan dipakai acara kampus");
    const { data: leaked } = await userB.from("notifications").select("id").eq("reservation_id", id);
    expect(leaked).toEqual([]);
  });
});

describe("mark_notification_read", () => {
  it("hanya penerima yang dapat menandai dibaca (TC-22, TC-26)", async () => {
    const id = await reserve("11:00", "12:00");
    const own = await notificationOf(userA, id, "Reservasi diajukan");
    const forAdmin = await notificationOf(admin, id, "Permintaan reservasi baru");

    expectCode(await userB.rpc("mark_notification_read", { p_notification_id: own.id }), "notification_not_found");
    expectCode(await admin.rpc("mark_notification_read", { p_notification_id: own.id }), "notification_not_found");
    expectCode(await userA.rpc("mark_notification_read", { p_notification_id: forAdmin.id }), "notification_not_found");
    expect((await anon.rpc("mark_notification_read", { p_notification_id: own.id })).error?.code).toBe(
      PERMISSION_DENIED,
    );
    expect((await notificationOf(userA, id, "Reservasi diajukan")).is_read).toBe(false);
    expect((await notificationOf(admin, id, "Permintaan reservasi baru")).is_read).toBe(false);

    const { data, error } = await userA.rpc("mark_notification_read", { p_notification_id: own.id });
    expect(error).toBeNull();
    expect(data).toBe(true);
    expect((await notificationOf(userA, id, "Reservasi diajukan")).is_read).toBe(true);
    // The admin's copy of the same event is untouched.
    expect((await notificationOf(admin, id, "Permintaan reservasi baru")).is_read).toBe(false);
  });

  it("id acak ditolak", async () => {
    expectCode(
      await userA.rpc("mark_notification_read", { p_notification_id: "00000000-0000-4000-8000-000000000000" }),
      "notification_not_found",
    );
  });
});

describe("mark_all_notifications_read", () => {
  it("hanya memengaruhi notifikasi milik pemanggil", async () => {
    const id = await reserve("13:00", "14:00");
    await notificationOf(userA, id, "Reservasi diajukan");

    const byB = await userB.rpc("mark_all_notifications_read");
    expect(byB.error).toBeNull();
    expect((await notificationOf(userA, id, "Reservasi diajukan")).is_read).toBe(false);

    expect((await anon.rpc("mark_all_notifications_read")).error?.code).toBe(PERMISSION_DENIED);

    const { data: marked, error } = await userA.rpc("mark_all_notifications_read");
    expect(error).toBeNull();
    expect(marked).toBeGreaterThanOrEqual(1);
    const { count } = await userA
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userAId)
      .eq("is_read", false);
    expect(count).toBe(0);
    expect((await notificationOf(admin, id, "Permintaan reservasi baru")).is_read).toBe(false);
  });
});

describe("akurasi angka dashboard", () => {
  it("hitungan per status (HEAD count) sama dengan record yang terlihat", async () => {
    for (const [client, filterUser] of [
      [userA, userAId],
      [admin, null],
    ] as const) {
      let rowsQuery = client.from("reservations").select("status");
      if (filterUser) rowsQuery = rowsQuery.eq("user_id", filterUser);
      const { data: rows, error } = await rowsQuery;
      expect(error).toBeNull();
      for (const status of ["pending", "approved", "rejected", "cancelled"] as const) {
        let countQuery = client.from("reservations").select("id", { count: "exact", head: true }).eq("status", status);
        if (filterUser) countQuery = countQuery.eq("user_id", filterUser);
        const { count } = await countQuery;
        expect(count).toBe(rows!.filter((row) => row.status === status).length);
      }
    }
  });
});
