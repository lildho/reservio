import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "@/lib/supabase/env";

const PROTECTED_PREFIXES = ["/dashboard", "/admin"];
const AUTH_PAGES = ["/login", "/register"];

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function hasAuthCookie(request: NextRequest) {
  return request.cookies.getAll().some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"));
}

/**
 * Runs on every page request (proxy.ts): refreshes the Supabase session cookie
 * and performs OPTIMISTIC redirects only. Real authorization happens in the
 * route layouts (requireRole) and in RLS — this is not a security boundary.
 */
export async function updateSession(request: NextRequest) {
  const { url, anonKey } = getSupabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  // Do not run code between createServerClient and getClaims (session refresh).
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (target: URL) => {
    const redirect = NextResponse.redirect(target);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  };

  if (!signedIn && matches(pathname, PROTECTED_PREFIXES)) {
    const target = request.nextUrl.clone();
    target.pathname = "/login";
    target.search = "";
    target.searchParams.set("next", `${pathname}${search}`);
    if (hasAuthCookie(request)) target.searchParams.set("reason", "expired");
    return redirectTo(target);
  }

  // Wrong-area redirect before any HTML is sent (user → /admin, admin → /dashboard).
  // RoleGate repeats this check authoritatively on the server.
  if (signedIn && matches(pathname, PROTECTED_PREFIXES)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data!.claims.sub)
      .maybeSingle();
    const area = matches(pathname, ["/admin"]) ? "admin" : "user";
    if (profile && (profile.role === "admin" || profile.role === "user") && profile.role !== area) {
      const target = request.nextUrl.clone();
      target.pathname = profile.role === "admin" ? "/admin" : "/dashboard";
      target.search = "";
      return redirectTo(target);
    }
  }

  if (signedIn && matches(pathname, AUTH_PAGES)) {
    const target = request.nextUrl.clone();
    target.pathname = "/dashboard"; // the user layout forwards admins to /admin
    target.search = "";
    return redirectTo(target);
  }

  return response;
}
