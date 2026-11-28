import { createServerClient } from "@supabase/ssr";
import { beforeAll, describe, expect, it } from "vitest";
import { TEST_ACCOUNTS } from "../rls/helpers";

/**
 * Phase 7 UI QA: every internal link rendered on the main user/admin pages
 * resolves (no 404/500) for that role. Runs against the local app (`npm run dev`).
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

async function fetchPage(path: string, cookie: string) {
  const response = await fetch(`${APP_URL}${path}`, { redirect: "manual", headers: { cookie } });
  return { status: response.status, html: await response.text() };
}

function internalLinks(html: string) {
  const links = new Set<string>();
  for (const match of html.matchAll(/href="(\/[^"#]*)/g)) {
    const href = match[1]!.replace(/&amp;/g, "&");
    if (!href.startsWith("/_next") && !href.startsWith("/icon") && href !== "/auth/signout") links.add(href);
  }
  return links;
}

async function brokenLinks(pages: string[], cookie: string) {
  const links = new Set<string>();
  for (const path of pages) {
    const { status, html } = await fetchPage(path, cookie);
    expect(status, path).toBe(200);
    for (const link of internalLinks(html)) links.add(link);
  }
  const broken: string[] = [];
  for (const link of links) {
    const { status } = await fetchPage(link, cookie);
    if (status >= 400) broken.push(`${link} → ${status}`);
  }
  return { checked: links.size, broken };
}

let userCookie: string;
let adminCookie: string;

beforeAll(async () => {
  [userCookie, adminCookie] = await Promise.all([
    sessionCookie(TEST_ACCOUNTS.userA.email),
    sessionCookie(TEST_ACCOUNTS.admin.email),
  ]);
});

describe("link internal", () => {
  it("halaman user tidak memiliki link rusak", async () => {
    const result = await brokenLinks(
      ["/dashboard", "/dashboard/reservations", "/dashboard/reservations/new", "/dashboard/notifications", "/dashboard/profile"],
      userCookie,
    );
    expect(result.checked).toBeGreaterThan(5);
    expect(result.broken).toEqual([]);
  }, 120_000);

  it("halaman admin tidak memiliki link rusak", async () => {
    const result = await brokenLinks(
      ["/admin", "/admin/facilities", "/admin/facilities/new", "/admin/reservations", "/admin/notifications"],
      adminCookie,
    );
    expect(result.checked).toBeGreaterThan(5);
    expect(result.broken).toEqual([]);
  }, 120_000);
});
