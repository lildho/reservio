import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  CHECK_VIOLATION,
  PERMISSION_DENIED,
  TEST_ACCOUNTS,
  anonClient,
  signedInClient,
  type DbClient,
} from "./helpers";

/**
 * RLS / grant matrix from docs/system-design.md §8, exercised through the
 * Supabase API with real user, admin and anonymous sessions.
 */

let anon: DbClient;
let userA: DbClient;
let userAId: string;
let userB: DbClient;
let userBId: string;
let admin: DbClient;
let adminId: string;
const createdFacilityIds: string[] = [];

beforeAll(async () => {
  anon = anonClient();
  ({ client: userA, userId: userAId } = await signedInClient(TEST_ACCOUNTS.userA));
  // userB registers while trying to self-assign admin via metadata (TC-02).
  ({ client: userB, userId: userBId } = await signedInClient(TEST_ACCOUNTS.userB, { role: "admin" }));
  ({ client: admin, userId: adminId } = await signedInClient(TEST_ACCOUNTS.admin));

  const { data: isAdmin } = await admin.rpc("is_admin");
  if (isAdmin !== true) {
    throw new Error(
      `Akun ${TEST_ACCOUNTS.admin.email} belum admin. Jalankan supabase/snippets/promote-dev-admin.sql di SQL Editor, lalu ulangi npm run test:rls.`,
    );
  }
});

afterAll(async () => {
  if (createdFacilityIds.length > 0) {
    await admin.from("facilities").delete().in("id", createdFacilityIds);
  }
});

describe("profiles", () => {
  it("registrasi publik selalu menghasilkan role user walau metadata meminta admin", async () => {
    const { data, error } = await userB.from("profiles").select("role").eq("id", userBId).single();
    expect(error).toBeNull();
    expect(data?.role).toBe("user");
  });

  it("mengubah metadata Auth tidak mengubah role", async () => {
    const { error: updateError } = await userB.auth.updateUser({ data: { role: "admin" } });
    expect(updateError).toBeNull();
    const { data } = await userB.from("profiles").select("role").eq("id", userBId).single();
    expect(data?.role).toBe("user");
    const { data: isAdmin } = await userB.rpc("is_admin");
    expect(isAdmin).toBe(false);
  });

  it("user hanya dapat membaca profile miliknya", async () => {
    const { data, error } = await userA.from("profiles").select("id");
    expect(error).toBeNull();
    expect(data?.map((row) => row.id)).toEqual([userAId]);

    const other = await userA.from("profiles").select("id").eq("id", userBId);
    expect(other.data).toEqual([]);
  });

  it("user dapat mengubah full_name miliknya", async () => {
    const { data, error } = await userA
      .from("profiles")
      .update({ full_name: TEST_ACCOUNTS.userA.fullName })
      .eq("id", userAId)
      .select("full_name");
    expect(error).toBeNull();
    expect(data?.[0]?.full_name).toBe(TEST_ACCOUNTS.userA.fullName);
  });

  it("user tidak dapat mengubah role atau email", async () => {
    const role = await userA.from("profiles").update({ role: "admin" }).eq("id", userAId);
    expect(role.error?.code).toBe(PERMISSION_DENIED);

    const email = await userA.from("profiles").update({ email: "lain@reservio.test" }).eq("id", userAId);
    expect(email.error?.code).toBe(PERMISSION_DENIED);
  });

  it("user tidak dapat mengubah profile user lain", async () => {
    const { data, error } = await userA
      .from("profiles")
      .update({ full_name: "Diretas" })
      .eq("id", userBId)
      .select("id");
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("user tidak dapat insert atau delete profile", async () => {
    const insert = await userA
      .from("profiles")
      .insert({ id: userAId, full_name: "X", email: "x@reservio.test", role: "admin" });
    expect(insert.error?.code).toBe(PERMISSION_DENIED);

    const del = await userA.from("profiles").delete().eq("id", userAId);
    expect(del.error?.code).toBe(PERMISSION_DENIED);
  });

  it("anon tidak dapat membaca profiles", async () => {
    const { error } = await anon.from("profiles").select("id");
    expect(error?.code).toBe(PERMISSION_DENIED);
  });

  it("admin dapat membaca profile pengguna lain", async () => {
    const { data, error } = await admin.from("profiles").select("id, role").in("id", [userAId, userBId]);
    expect(error).toBeNull();
    expect(data).toHaveLength(2);
  });
});

describe("is_admin()", () => {
  it("false untuk user, true untuk admin, ditolak untuk anon", async () => {
    expect((await userA.rpc("is_admin")).data).toBe(false);
    expect((await admin.rpc("is_admin")).data).toBe(true);
    const anonCall = await anon.rpc("is_admin");
    expect(anonCall.error).not.toBeNull();
  });
});

describe("facilities", () => {
  it("publik dan user hanya melihat fasilitas aktif", async () => {
    for (const client of [anon, userA]) {
      const { data, error } = await client.from("facilities").select("status");
      expect(error).toBeNull();
      expect(data?.length).toBeGreaterThan(0);
      expect(data?.every((row) => row.status === "active")).toBe(true);
    }
  });

  it("admin melihat fasilitas aktif dan nonaktif", async () => {
    const { data, error } = await admin.from("facilities").select("status");
    expect(error).toBeNull();
    expect(data?.some((row) => row.status === "inactive")).toBe(true);
  });

  it("user dan anon tidak dapat menambah fasilitas", async () => {
    const payload = { name: "[RLS TEST] Ilegal", location: "-", capacity: 5 };
    expect((await userA.from("facilities").insert(payload)).error?.code).toBe(PERMISSION_DENIED);
    expect((await anon.from("facilities").insert(payload)).error?.code).toBe(PERMISSION_DENIED);
  });

  it("user tidak dapat mengubah atau menghapus fasilitas", async () => {
    const { data: target } = await userA.from("facilities").select("id").limit(1).single();
    expect(target).not.toBeNull();

    const update = await userA
      .from("facilities")
      .update({ name: "Diretas" })
      .eq("id", target!.id)
      .select("id");
    expect(update.error).toBeNull();
    expect(update.data).toEqual([]);

    const del = await userA.from("facilities").delete().eq("id", target!.id).select("id");
    expect(del.error).toBeNull();
    expect(del.data).toEqual([]);
  });

  it("admin dapat menambah, mengubah, dan menghapus fasilitas", async () => {
    const created = await admin
      .from("facilities")
      .insert({ name: "[RLS TEST] Ruang Uji", location: "Gedung Uji", capacity: 8 })
      .select("id, status")
      .single();
    expect(created.error).toBeNull();
    expect(created.data?.status).toBe("active");
    createdFacilityIds.push(created.data!.id);

    const updated = await admin
      .from("facilities")
      .update({ status: "inactive" })
      .eq("id", created.data!.id)
      .select("status")
      .single();
    expect(updated.data?.status).toBe("inactive");

    // Inactive facilities are hidden from regular users.
    const hidden = await userA.from("facilities").select("id").eq("id", created.data!.id);
    expect(hidden.data).toEqual([]);

    const deleted = await admin.from("facilities").delete().eq("id", created.data!.id).select("id");
    expect(deleted.data).toHaveLength(1);
    createdFacilityIds.pop();
  });

  it("constraint kapasitas dan status ditegakkan database", async () => {
    const capacity = await admin
      .from("facilities")
      .insert({ name: "[RLS TEST] Kapasitas 0", location: "-", capacity: 0 });
    expect(capacity.error?.code).toBe(CHECK_VIOLATION);

    const status = await admin
      .from("facilities")
      .insert({ name: "[RLS TEST] Status salah", location: "-", capacity: 1, status: "archived" });
    expect(status.error?.code).toBe(CHECK_VIOLATION);
  });
});

describe("reservations", () => {
  const draft = () => ({
    user_id: userAId,
    facility_id: "00000000-0000-0000-0000-000000000000",
    reservation_date: "2099-01-01",
    start_time: "09:00",
    end_time: "10:00",
    purpose: "Uji RLS",
    participant_count: 1,
  });

  it("user dan admin tidak dapat insert langsung (hanya lewat RPC)", async () => {
    expect((await userA.from("reservations").insert(draft())).error?.code).toBe(PERMISSION_DENIED);
    expect((await admin.from("reservations").insert(draft())).error?.code).toBe(PERMISSION_DENIED);
    expect((await anon.from("reservations").insert(draft())).error?.code).toBe(PERMISSION_DENIED);
  });

  it("user dan admin tidak dapat update/delete langsung", async () => {
    for (const client of [userA, admin]) {
      const update = await client.from("reservations").update({ status: "approved" }).eq("user_id", userAId);
      expect(update.error?.code).toBe(PERMISSION_DENIED);
      const del = await client.from("reservations").delete().eq("user_id", userAId);
      expect(del.error?.code).toBe(PERMISSION_DENIED);
    }
  });

  it("user hanya membaca reservasi miliknya; anon ditolak", async () => {
    const { data, error } = await userA.from("reservations").select("user_id");
    expect(error).toBeNull();
    expect(data?.every((row) => row.user_id === userAId)).toBe(true);

    expect((await anon.from("reservations").select("id")).error?.code).toBe(PERMISSION_DENIED);
  });
});

describe("notifications", () => {
  it("tidak ada yang dapat insert/update/delete langsung", async () => {
    for (const client of [userA, admin]) {
      const insert = await client
        .from("notifications")
        .insert({ user_id: userBId, title: "Palsu", message: "Palsu" });
      expect(insert.error?.code).toBe(PERMISSION_DENIED);
      const update = await client.from("notifications").update({ is_read: true }).eq("user_id", userAId);
      expect(update.error?.code).toBe(PERMISSION_DENIED);
      const del = await client.from("notifications").delete().eq("user_id", userAId);
      expect(del.error?.code).toBe(PERMISSION_DENIED);
    }
  });

  it("penerima hanya membaca notifikasi miliknya; anon ditolak", async () => {
    for (const [client, id] of [
      [userA, userAId],
      [admin, adminId],
    ] as const) {
      const { data, error } = await client.from("notifications").select("user_id");
      expect(error).toBeNull();
      expect(data?.every((row) => row.user_id === id)).toBe(true);
    }
    expect((await anon.from("notifications").select("id")).error?.code).toBe(PERMISSION_DENIED);
  });
});
