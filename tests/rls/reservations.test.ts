import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays, jakartaNow } from "@/lib/reservations/format";
import { TEST_ACCOUNTS, anonClient, signedInClient, type DbClient } from "./helpers";

/**
 * Phase 5 quality gate (project-brief.md): reservation RPCs exercised through
 * the Supabase API with real user/admin sessions.
 *
 * Data: reservations cannot be deleted through the API (history is kept), so
 * the suite uses two dedicated facilities tagged "[Uji Otomatis]" and a random
 * far-future date per run. Leftover pending rows are cancelled and the test
 * facilities are deactivated afterwards. supabase/snippets/cleanup-test-data.sql
 * removes the leftovers when the project owner wants a clean demo database.
 */

const MAIN_FACILITY = "[Uji Otomatis] Ruang Reservasi";
const INACTIVE_FACILITY = "[Uji Otomatis] Ruang Nonaktif";
const CAPACITY = 10;
const PURPOSE = "Uji otomatis reservasi Fase 5";

let anon: DbClient;
let userA: DbClient;
let userAId: string;
let userB: DbClient;
let admin: DbClient;
let adminId: string;
let facilityId: string;
let inactiveFacilityId: string;
// Random far-future date so repeated runs never collide with older rows.
const DATE = addDays(jakartaNow().date, 400 + Math.floor(Math.random() * 3000));
const DATE_2 = addDays(DATE, 1);

async function ensureFacility(name: string, status: "active" | "inactive") {
  const { data: existing } = await admin.from("facilities").select("id").eq("name", name).maybeSingle();
  if (existing) {
    const { error } = await admin.from("facilities").update({ status, capacity: CAPACITY }).eq("id", existing.id);
    if (error) throw error;
    return existing.id;
  }
  const { data, error } = await admin
    .from("facilities")
    .insert({ name, location: "Data uji otomatis", capacity: CAPACITY, status, description: "Dibuat oleh npm run test:rls." })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

function create(
  client: DbClient,
  start: string,
  end: string,
  overrides: Partial<{ facility: string; date: string; count: number; purpose: string }> = {},
) {
  return client.rpc("create_reservation", {
    p_facility_id: overrides.facility ?? facilityId,
    p_reservation_date: overrides.date ?? DATE,
    p_start_time: start,
    p_end_time: end,
    p_purpose: overrides.purpose ?? PURPOSE,
    p_participant_count: overrides.count ?? 5,
  });
}

async function createOk(client: DbClient, start: string, end: string, date = DATE) {
  const { data, error } = await create(client, start, end, { date });
  expect(error).toBeNull();
  expect(data).toBeTruthy();
  return data!;
}

function expectCode(result: { error: { code?: string; message?: string } | null }, code: string) {
  expect(result.error?.code).toBe("P0001");
  expect(result.error?.message).toBe(code);
}

async function statusOf(id: string) {
  const { data } = await admin.from("reservations").select("status, user_id").eq("id", id).single();
  return data;
}

beforeAll(async () => {
  anon = anonClient();
  ({ client: userA, userId: userAId } = await signedInClient(TEST_ACCOUNTS.userA));
  ({ client: userB } = await signedInClient(TEST_ACCOUNTS.userB));
  ({ client: admin, userId: adminId } = await signedInClient(TEST_ACCOUNTS.admin));
  const { data: isAdmin } = await admin.rpc("is_admin");
  if (isAdmin !== true) throw new Error(`Akun ${TEST_ACCOUNTS.admin.email} belum admin.`);
  facilityId = await ensureFacility(MAIN_FACILITY, "active");
  inactiveFacilityId = await ensureFacility(INACTIVE_FACILITY, "inactive");
});

afterAll(async () => {
  for (const client of [userA, userB]) {
    const { data } = await client.from("reservations").select("id").eq("status", "pending").in("facility_id", [facilityId, inactiveFacilityId]);
    for (const row of data ?? []) await client.rpc("cancel_reservation", { p_reservation_id: row.id });
  }
  await admin.from("facilities").update({ status: "inactive" }).in("id", [facilityId, inactiveFacilityId]);
});

describe("create_reservation", () => {
  let firstId: string;

  it("slot kosong dibuat sebagai pending milik pemanggil, dengan notifikasi user dan admin (TC-09)", async () => {
    firstId = await createOk(userA, "09:00", "11:00");
    const row = await statusOf(firstId);
    expect(row).toEqual({ status: "pending", user_id: userAId });

    const { data: own } = await userA.from("notifications").select("title").eq("reservation_id", firstId);
    expect(own?.map((n) => n.title)).toEqual(["Reservasi diajukan"]);
    const { data: forAdmin } = await admin.from("notifications").select("title, user_id").eq("reservation_id", firstId);
    expect(forAdmin).toEqual([{ title: "Permintaan reservasi baru", user_id: adminId }]);
  });

  it("overlap dengan pending ditolak (TC-10)", async () => {
    expectCode(await create(userB, "10:00", "12:00"), "slot_conflict");
    expectCode(await create(userB, "09:00", "11:00"), "slot_conflict");
    expectCode(await create(userB, "09:30", "10:30"), "slot_conflict");
  });

  it("mulai tepat saat reservasi lain selesai dan selesai tepat saat berikutnya mulai diperbolehkan (TC-12)", async () => {
    await createOk(userB, "11:00", "12:00");
    await createOk(userB, "08:00", "09:00");
  });

  it("validasi tanggal, jam, peserta, tujuan, dan fasilitas nonaktif", async () => {
    expectCode(await create(userA, "09:00", "10:00", { date: addDays(jakartaNow().date, -1) }), "past_date");
    expectCode(await create(userA, "14:00", "14:00"), "invalid_time_range");
    expectCode(await create(userA, "15:00", "14:00"), "invalid_time_range");
    expectCode(await create(userA, "14:00", "15:00", { count: CAPACITY + 1 }), "capacity_exceeded");
    expectCode(await create(userA, "14:00", "15:00", { count: 0 }), "invalid_participants");
    expectCode(await create(userA, "14:00", "15:00", { purpose: "   pendek " }), "invalid_purpose");
    expectCode(await create(userA, "14:00", "15:00", { facility: inactiveFacilityId }), "facility_inactive");
    expectCode(
      await create(userA, "14:00", "15:00", { facility: "00000000-0000-4000-8000-000000000000" }),
      "facility_not_found",
    );
  });

  it("admin dan anon tidak dapat membuat reservasi", async () => {
    expectCode(await create(admin, "14:00", "15:00"), "forbidden");
    const anonResult = await create(anon, "14:00", "15:00");
    expect(anonResult.data).toBeNull();
    expect(anonResult.error).not.toBeNull();
  });

  it("dua request bersamaan untuk slot yang sama tidak dapat sama-sama berhasil", async () => {
    for (const [start, end] of [
      ["17:00", "18:00"],
      ["18:00", "19:30"],
      ["20:00", "21:00"],
    ] as const) {
      const results = await Promise.all([
        create(userA, start, end, { date: DATE_2 }),
        create(userB, start, end, { date: DATE_2 }),
        create(userA, start, end, { date: DATE_2 }),
      ]);
      const ok = results.filter((r) => !r.error);
      expect(ok).toHaveLength(1);
      for (const failed of results.filter((r) => r.error)) expectCode(failed, "slot_conflict");
    }
  });

  it("availability hanya mengembalikan jam terpakai tanpa data pemesan, juga untuk anon", async () => {
    const { data, error } = await anon.rpc("get_facility_availability", { p_facility_id: facilityId, p_date: DATE });
    expect(error).toBeNull();
    expect(data?.map((slot) => `${slot.start_time}-${slot.end_time}`)).toEqual([
      "08:00:00-09:00:00",
      "09:00:00-11:00:00",
      "11:00:00-12:00:00",
    ]);
    expect(Object.keys(data?.[0] ?? {}).sort()).toEqual(["end_time", "start_time", "status"]);
    const inactive = await anon.rpc("get_facility_availability", { p_facility_id: inactiveFacilityId, p_date: DATE });
    expect(inactive.data).toEqual([]);
  });
});

describe("review_reservation", () => {
  it("approve pending: status approved, pemohon dapat notifikasi, overlap dengan approved ditolak (TC-11, TC-16)", async () => {
    const id = await createOk(userA, "13:00", "14:00");
    const { error } = await admin.rpc("review_reservation", { p_reservation_id: id, p_decision: "approved" });
    expect(error).toBeNull();
    expect((await statusOf(id))?.status).toBe("approved");
    const { data: notes } = await userA.from("notifications").select("title").eq("reservation_id", id);
    expect(notes?.map((n) => n.title).sort()).toEqual(["Reservasi diajukan", "Reservasi disetujui"]);

    expectCode(await create(userB, "13:30", "14:30"), "slot_conflict");

    // Admin tidak dapat memproses ulang; pemilik tidak dapat membatalkan approved.
    expectCode(await admin.rpc("review_reservation", { p_reservation_id: id, p_decision: "rejected" }), "not_pending");
    expectCode(await userA.rpc("cancel_reservation", { p_reservation_id: id }), "not_pending");
  });

  it("reject dengan catatan: slot kembali tersedia (TC-17)", async () => {
    const id = await createOk(userA, "14:00", "15:00");
    const { error } = await admin.rpc("review_reservation", {
      p_reservation_id: id,
      p_decision: "rejected",
      p_admin_note: "Ruangan dipakai rapat pimpinan.",
    });
    expect(error).toBeNull();
    const { data } = await userA.from("reservations").select("status, admin_note").eq("id", id).single();
    expect(data).toEqual({ status: "rejected", admin_note: "Ruangan dipakai rapat pimpinan." });
    const { data: note } = await userA
      .from("notifications")
      .select("message")
      .eq("reservation_id", id)
      .eq("title", "Reservasi ditolak")
      .single();
    expect(note?.message).toContain("Ruangan dipakai rapat pimpinan.");

    await createOk(userB, "14:00", "15:00");
  });

  it("user tidak dapat approve/reject; keputusan tidak valid ditolak", async () => {
    const id = await createOk(userA, "15:00", "15:30");
    expectCode(await userA.rpc("review_reservation", { p_reservation_id: id, p_decision: "approved" }), "forbidden");
    expectCode(await userB.rpc("review_reservation", { p_reservation_id: id, p_decision: "rejected" }), "forbidden");
    expectCode(await admin.rpc("review_reservation", { p_reservation_id: id, p_decision: "cancelled" }), "invalid_decision");
    expect((await statusOf(id))?.status).toBe("pending");
  });

  it("approve ditolak bila fasilitas sudah nonaktif, reject tetap bisa", async () => {
    const id = await createOk(userA, "15:30", "16:00");
    await admin.from("facilities").update({ status: "inactive" }).eq("id", facilityId);
    try {
      expectCode(await admin.rpc("review_reservation", { p_reservation_id: id, p_decision: "approved" }), "facility_inactive");
      const { error } = await admin.rpc("review_reservation", { p_reservation_id: id, p_decision: "rejected" });
      expect(error).toBeNull();
    } finally {
      await admin.from("facilities").update({ status: "active" }).eq("id", facilityId);
    }
  });
});

describe("cancel_reservation", () => {
  it("user lain tidak dapat membatalkan; pemilik dapat, dan slot kembali tersedia (TC-18, TC-19)", async () => {
    const id = await createOk(userA, "16:00", "17:00");
    expectCode(await userB.rpc("cancel_reservation", { p_reservation_id: id }), "reservation_not_found");
    expectCode(await admin.rpc("cancel_reservation", { p_reservation_id: id }), "reservation_not_found");
    expect((await statusOf(id))?.status).toBe("pending");

    const { error } = await userA.rpc("cancel_reservation", { p_reservation_id: id });
    expect(error).toBeNull();
    expect((await statusOf(id))?.status).toBe("cancelled");
    const { data: adminNote } = await admin
      .from("notifications")
      .select("title")
      .eq("reservation_id", id)
      .eq("title", "Reservasi dibatalkan");
    expect(adminNote?.length).toBeGreaterThan(0);

    expectCode(await userA.rpc("cancel_reservation", { p_reservation_id: id }), "not_pending");
    await createOk(userB, "16:00", "17:00");
  });

  it("user tidak dapat mengubah status atau membaca reservasi orang lain secara langsung (TC-06, TC-25)", async () => {
    const id = await createOk(userA, "07:00", "07:30");
    const { data: seen } = await userB.from("reservations").select("id").eq("id", id);
    expect(seen).toEqual([]);
    const update = await userA.from("reservations").update({ status: "approved" }).eq("id", id);
    expect(update.error?.code).toBe("42501");
    expect((await statusOf(id))?.status).toBe("pending");
  });
});
