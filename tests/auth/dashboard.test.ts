import { createServerClient } from "@supabase/ssr";
import { beforeAll, describe, expect, it } from "vitest";
import { reservationCode } from "@/lib/reservations/format";
import { TEST_ACCOUNTS, signedInClient, type DbClient } from "../rls/helpers";

/**
 * Phase 6 page checks against the running local app (`npm run dev`):
 * dashboard numbers equal database counts, inboxes and profile are per user.
 * Relies on data created by `npm run test:rls`.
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

/** Value rendered by <StatCard label=…>. */
function stat(html: string, label: string) {
  const match = html.match(new RegExp(`${label}</p>[\\s\\S]*?text-display[^>]*>(\\d+)<`));
  return match ? Number(match[1]) : null;
}

async function countReservations(client: DbClient, status?: string, userId?: string) {
  let query = client.from("reservations").select("id", { count: "exact", head: true });
  if (status) query = query.eq("status", status);
  if (userId) query = query.eq("user_id", userId);
  const { count } = await query;
  return count ?? 0;
}

async function countUnread(client: DbClient, userId: string) {
  const { count } = await client
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_read", false);
  return count ?? 0;
}

let userACookie: string;
let userBCookie: string;
let adminCookie: string;
let userA: DbClient;
let userAId: string;
let admin: DbClient;
let adminId: string;
let latestA: string;

beforeAll(async () => {
  [userACookie, userBCookie, adminCookie] = await Promise.all([
    sessionCookie(TEST_ACCOUNTS.userA.email),
    sessionCookie(TEST_ACCOUNTS.userB.email),
    sessionCookie(TEST_ACCOUNTS.admin.email),
  ]);
  ({ client: userA, userId: userAId } = await signedInClient(TEST_ACCOUNTS.userA));
  ({ client: admin, userId: adminId } = await signedInClient(TEST_ACCOUNTS.admin));
  const { data } = await userA.from("reservations").select("id").order("created_at", { ascending: false }).limit(1).single();
  if (!data) throw new Error("rls-user-a belum punya reservasi; jalankan npm run test:rls dulu.");
  latestA = data.id;
});

describe("dashboard user", () => {
  it("menyapa user dan angka sama dengan record miliknya", async () => {
    const { status, html } = await page("/dashboard", userACookie);
    expect(status).toBe(200);
    expect(html).toContain("Selamat datang,");
    expect(stat(html, "Total Reservasi")).toBe(await countReservations(userA, undefined, userAId));
    expect(stat(html, "Menunggu Persetujuan")).toBe(await countReservations(userA, "pending", userAId));
    expect(stat(html, "Disetujui")).toBe(await countReservations(userA, "approved", userAId));
    expect(html).toContain(reservationCode(latestA));
    expect(html).toContain('href="/dashboard/reservations/new"');
  });

  it("user lain tidak melihat reservasi rls-user-a", async () => {
    const { html } = await page("/dashboard", userBCookie);
    expect(html).not.toContain(reservationCode(latestA));
  });
});

describe("dashboard admin", () => {
  it("angka fasilitas aktif, total, pending, dan approved berasal dari database", async () => {
    const { status, html } = await page("/admin", adminCookie);
    expect(status).toBe(200);
    const { count: active } = await admin
      .from("facilities")
      .select("id", { count: "exact", head: true })
      .eq("status", "active");
    const pending = await countReservations(admin, "pending");
    expect(stat(html, "Fasilitas Aktif")).toBe(active);
    expect(stat(html, "Total Reservasi")).toBe(await countReservations(admin));
    expect(stat(html, "Menunggu Persetujuan")).toBe(pending);
    expect(stat(html, "Disetujui")).toBe(await countReservations(admin, "approved"));
    expect(html).toContain(`Tinjau Reservasi (<!-- -->${pending}<!-- --> Menunggu)`);
    expect(html).toContain("Permintaan Terbaru");
  });

  it("user dialihkan dari dashboard admin", async () => {
    const { status, location } = await page("/admin", userACookie);
    expect([302, 303, 307]).toContain(status);
    expect(location).toContain("/dashboard");
  });
});

describe("notifikasi", () => {
  it("badge unread sama dengan jumlah notifikasi belum dibaca milik penerima", async () => {
    const unread = await countUnread(userA, userAId);
    const { html } = await page("/dashboard/notifications", userACookie);
    if (unread) expect(html).toContain(`data-testid="unread-badge">${unread > 99 ? "99+" : unread}<`);
    else expect(html).not.toContain('data-testid="unread-badge"');

    const adminUnread = await countUnread(admin, adminId);
    const adminPage = await page("/admin/notifications", adminCookie);
    expect(adminPage.status).toBe(200);
    if (adminUnread) expect(adminPage.html).toContain(`data-testid="unread-badge">${adminUnread > 99 ? "99+" : adminUnread}<`);
  });

  it("inbox user hanya berisi notifikasi miliknya; admin melihat permintaan baru", async () => {
    const { data: mine } = await userA.from("notifications").select("title").eq("user_id", userAId).limit(1);
    const { html } = await page("/dashboard/notifications", userACookie);
    expect(html).toContain("Belum Dibaca");
    if (mine?.length) expect(html).toContain('data-testid="notification-item"');
    // "Permintaan reservasi baru" is only ever sent to admins.
    expect(html).not.toContain("Permintaan reservasi baru");
    expect((await page("/admin/notifications", adminCookie)).html).toContain("Permintaan reservasi baru");
  });

  it("filter belum dibaca hanya menampilkan item belum dibaca", async () => {
    const { html } = await page("/dashboard/notifications?filter=unread", userACookie);
    expect(html).not.toContain('data-read="true"');
  });
});

describe("profil", () => {
  it("menampilkan email dan peran sendiri; email dan peran tidak dapat diedit", async () => {
    const { status, html } = await page("/dashboard/profile", userACookie);
    expect(status).toBe(200);
    expect(html).toContain(TEST_ACCOUNTS.userA.email);
    expect(html).not.toContain(TEST_ACCOUNTS.userB.email);
    expect(html).toMatch(/name="fullName"/);
    expect(html).not.toMatch(/name="(email|role)"/);
  });
});
