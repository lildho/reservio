import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * User-scoped Supabase client for Server Components, Server Functions and
 * Route Handlers. Create one per request; it carries the caller's session so
 * auth.uid() in RLS/RPC is the real user (docs/system-design.md §7).
 */
export async function createClient() {
  const { url, anonKey } = getSupabaseEnv();
  const cookieStore = await cookies();
  // With partialPrefetching, cookies resolve while building the App Shell,
  // but supabase-js compares Date.now() with the token expiry. Wait for the
  // real request so session-scoped data is never prerendered.
  await connection();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy (Fase 3) refreshes the session cookie instead.
        }
      },
    },
  });
}
