import { createServerClient } from "@supabase/ssr";
import { beforeAll, describe, expect, it } from "vitest";
import { TEST_ACCOUNTS } from "../rls/helpers";

/**
 * Route-protection checks against the running local app (`npm run dev`).
 * Sessions are created with @supabase/ssr exactly as the app stores them
 * (sb-*-auth-token cookies), then sent to localhost pages.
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
  if (error) throw new Error(`Login ${email} gagal: ${error.message} (jalankan npm run test:rls dulu)`);
  return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
}

async function get(path: string, cookie?: string) {
  return fetch(`${APP_URL}${path}`, { redirect: "manual", headers: cookie ? { cookie } : {} });
}

function location(response: Response) {
  const value = response.headers.get("location");
  return value ? new URL(value, APP_URL).pathname + new URL(value, APP_URL).search : null;
}

let userCookie: string;
let adminCookie: string;

beforeAll(async () => {
  const reachable = await fetch(APP_URL).then(
    () => true,
    () => false,
  );
  if (!reachable) throw new Error(`App lokal tidak berjalan di ${APP_URL}. Jalankan npm run dev terlebih dahulu.`);
  userCookie = await sessionCookie(TEST_ACCOUNTS.userA.email);
  adminCookie = await sessionCookie(TEST_ACCOUNTS.admin.email);
});

describe("pengunjung belum login", () => {
  it.each(["/dashboard", "/dashboard/reservations", "/admin", "/admin/facilities"])("%s dialihkan ke /login", async (path) => {
    const response = await get(path);
    expect(response.status).toBe(307);
    expect(location(response)).toBe(`/login?next=${encodeURIComponent(path)}`);
  });

  it("cookie sesi rusak/kedaluwarsa memberi alasan expired", async () => {
    const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname.split(".")[0];
    const response = await get("/dashboard", `sb-${ref}-auth-token=base64-e30`);
    expect(response.status).toBe(307);
    expect(location(response)).toContain("reason=expired");
  });

  it("halaman publik tetap dapat dibuka", async () => {
    for (const path of ["/", "/facilities", "/login", "/register"]) {
      expect((await get(path)).status).toBe(200);
    }
  });
});

describe("role user", () => {
  it("dapat membuka area user", async () => {
    const response = await get("/dashboard", userCookie);
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain(TEST_ACCOUNTS.userA.fullName);
  });

  it("tidak dapat membuka area admin (dialihkan ke /dashboard)", async () => {
    for (const path of ["/admin", "/admin/facilities", "/admin/reservations"]) {
      const response = await get(path, userCookie);
      expect(response.status).toBe(307);
      expect(location(response)).toBe("/dashboard");
    }
  });

  it("halaman login dialihkan ke dashboard bila sudah login", async () => {
    const response = await get("/login", userCookie);
    expect(response.status).toBe(307);
    expect(location(response)).toBe("/dashboard");
  });
});

describe("role admin", () => {
  it("dapat membuka area admin", async () => {
    const response = await get("/admin", adminCookie);
    expect(response.status).toBe(200);
    expect(await response.text()).toContain(TEST_ACCOUNTS.admin.fullName);
  });

  it("area user dialihkan ke /admin", async () => {
    const response = await get("/dashboard", adminCookie);
    expect(response.status).toBe(307);
    expect(location(response)).toBe("/admin");
  });

  it("navbar publik menampilkan varian login", async () => {
    const html = await (await get("/", adminCookie)).text();
    expect(html).toContain("Buka Dashboard");
  });
});
