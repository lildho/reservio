import { createServerClient } from "@supabase/ssr";
import { beforeAll, describe, expect, it } from "vitest";
import { reservationCode } from "@/lib/reservations/format";
import { TEST_ACCOUNTS, anonClient, signedInClient } from "../rls/helpers";

/**
 * Phase 5 page checks against the running local app (`npm run dev`).
 * Relies on reservations created by `npm run test:rls` for rls-user-a.
 */

const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

async function sessionCookie(email: string): Promise<string> {
  const jar = new Map<string, string>();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (cookies) => {
        for (const { name, value } of cookies) {
          if (value) jar.set(name, value);
          else jar.delete(name);
        }
      },
    },
  });
  const { error } = await supabase.auth.signInWithPassword({ email, password: process.env.RESERVIO_TEST_PASSWORD! });
  if (error) throw new Error(`Login ${email} gagal: ${error.message}`);
  return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
}

async function page(path: string, cookie?: string) {
  const response = await fetch(`${APP_URL}${path}`, { redirect: "manual", headers: cookie ? { cookie } : {} });
  return { status: response.status, location: response.headers.get("location"), html: await response.text() };
}

let userA: string;
let userB: string;
let admin: string;
let reservationId: string;
let activeFacility: { id: string; name: string };

beforeAll(async () => {
  [userA, userB, admin] = await Promise.all([
    sessionCookie(TEST_ACCOUNTS.userA.email),
    sessionCookie(TEST_ACCOUNTS.userB.email),
    sessionCookie(TEST_ACCOUNTS.admin.email),
  ]);
  const { client } = await signedInClient(TEST_ACCOUNTS.userA);
  // Same order as page 1 of /dashboard/reservations, so the row is always listed.
  const { data } = await client
    .from("reservations")
    .select("id")
    .order("reservation_date", { ascending: false })
    .order("start_time", { ascending: false })
    .limit(1)
    .single();
  if (!data) throw new Error("rls-user-a belum punya reservasi; jalankan npm run test:rls dulu.");
  reservationId = data.id;
  const { data: facility } = await anonClient().from("facilities").select("id, name").eq("status", "active").order("name").limit(1).single();
  activeFacility = facility!;
});

describe("halaman reservasi user", () => {
  it("daftar menampilkan reservasi milik sendiri", async () => {
    const { status, html } = await page("/dashboard/reservations", userA);
    expect(status).toBe(200);
    expect(html).toContain(reservationCode(reservationId));
  });

  it("detail milik sendiri terbuka; milik orang lain menampilkan not found (TC-06)", async () => {
    expect((await page(`/dashboard/reservations/${reservationId}`, userA)).html).toContain(reservationCode(reservationId));
    const other = await page(`/dashboard/reservations/${reservationId}`, userB);
    expect(other.html).toContain("Reservasi tidak ditemukan");
    expect(other.html).not.toContain(reservationCode(reservationId));
  });

  it("form reservasi memilih fasilitas dari query ?facility=", async () => {
    const { html } = await page(`/dashboard/reservations/new?facility=${activeFacility.id}`, userA);
    expect(html).toContain("Kirim Permintaan Reservasi");
    expect(html).toMatch(new RegExp(`value="${activeFacility.id}"[^>]*selected|selected[^>]*value="${activeFacility.id}"`));
  });
});

describe("halaman reservasi admin", () => {
  it("admin melihat daftar dan detail lengkap pemohon", async () => {
    expect((await page("/admin/reservations", admin)).html).toContain(TEST_ACCOUNTS.userA.fullName);
    const detail = await page(`/admin/reservations/${reservationId}`, admin);
    expect(detail.html).toContain(TEST_ACCOUNTS.userA.email);
    expect(detail.html).toContain(reservationCode(reservationId));
  });

  it("user dialihkan dari halaman reservasi admin", async () => {
    for (const path of ["/admin/reservations", `/admin/reservations/${reservationId}`]) {
      const { status, location } = await page(path, userA);
      expect(status).toBe(307);
      expect(location && new URL(location, APP_URL).pathname).toBe("/dashboard");
    }
  });
});
