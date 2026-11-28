import { createServerClient } from "@supabase/ssr";
import { beforeAll, describe, expect, it } from "vitest";
import { TEST_ACCOUNTS, anonClient } from "../rls/helpers";

/**
 * Fase 4 page checks against the running local app (`npm run dev`):
 * catalog visibility, detail / not-found, and admin facility pages.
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

let userCookie: string;
let adminCookie: string;
let active: { id: string; name: string };
let inactiveId: string;

beforeAll(async () => {
  userCookie = await sessionCookie(TEST_ACCOUNTS.userA.email);
  adminCookie = await sessionCookie(TEST_ACCOUNTS.admin.email);
  const anon = anonClient();
  const { data } = await anon.from("facilities").select("id, name").eq("status", "active").order("name").limit(1).single();
  if (!data) throw new Error("Tidak ada fasilitas aktif (jalankan seed).");
  active = data;
  // Admin session through supabase-js to find an inactive facility id.
  const admin = anonClient();
  await admin.auth.signInWithPassword({ email: TEST_ACCOUNTS.admin.email, password: process.env.RESERVIO_TEST_PASSWORD! });
  const { data: inactive } = await admin.from("facilities").select("id").eq("status", "inactive").limit(1).single();
  if (!inactive) throw new Error("Tidak ada fasilitas nonaktif (seed: Studio Multimedia).");
  inactiveId = inactive.id;
});

describe("katalog publik", () => {
  it("menampilkan fasilitas aktif dan menyembunyikan nonaktif", async () => {
    const { status, html } = await page("/facilities");
    expect(status).toBe(200);
    expect(html).toContain(active.name);
    expect(html).not.toContain("Studio Multimedia");
  });

  it("pencarian tanpa hasil menampilkan empty state", async () => {
    const { html } = await page("/facilities?q=tidak-ada-fasilitas-xyz");
    expect(html).toContain("Fasilitas tidak ditemukan");
  });

  it("detail fasilitas aktif menampilkan CTA login untuk pengunjung", async () => {
    const { status, html } = await page(`/facilities/${active.id}`);
    expect(status).toBe(200);
    expect(html).toContain(active.name);
    expect(html).toContain("Masuk untuk Mengajukan");
  });

  it("detail untuk user login mengarah ke formulir reservasi", async () => {
    const { html } = await page(`/facilities/${active.id}`, userCookie);
    expect(html).toContain(`/dashboard/reservations/new?facility=${active.id}`);
  });

  it.each(["not-a-uuid", "00000000-0000-4000-8000-000000000000"])("id %s menampilkan not found", async (id) => {
    const { html } = await page(`/facilities/${id}`);
    expect(html).toContain("Fasilitas tidak ditemukan");
  });

  it("fasilitas nonaktif tidak dapat dibuka publik, bahkan oleh admin", async () => {
    expect((await page(`/facilities/${inactiveId}`)).html).toContain("Fasilitas tidak ditemukan");
    expect((await page(`/facilities/${inactiveId}`, adminCookie)).html).toContain("Fasilitas tidak ditemukan");
  });
});

describe("halaman admin fasilitas", () => {
  it("admin melihat tabel berisi fasilitas aktif dan nonaktif", async () => {
    const { status, html } = await page("/admin/facilities", adminCookie);
    expect(status).toBe(200);
    expect(html).toContain("Studio Multimedia");
    expect(html).toContain(active.name);
    expect(html).toContain("Rata-rata Kapasitas");
  });

  it("filter status nonaktif hanya menampilkan fasilitas nonaktif", async () => {
    const { html } = await page("/admin/facilities?status=inactive", adminCookie);
    expect(html).toContain("Studio Multimedia");
    expect(html).not.toContain(`>${active.name}<`);
  });

  it("admin dapat membuka form tambah dan edit", async () => {
    expect((await page("/admin/facilities/new", adminCookie)).html).toContain("Simpan Fasilitas");
    const edit = await page(`/admin/facilities/${inactiveId}/edit`, adminCookie);
    expect(edit.html).toContain("Simpan Perubahan");
    expect(edit.html).toContain("Studio Multimedia");
  });

  it("user dialihkan dari halaman admin fasilitas", async () => {
    for (const path of ["/admin/facilities", "/admin/facilities/new", `/admin/facilities/${inactiveId}/edit`]) {
      const { status, location } = await page(path, userCookie);
      expect(status).toBe(307);
      expect(location && new URL(location, APP_URL).pathname).toBe("/dashboard");
    }
  });
});
