import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Helpers for RLS integration tests against the Supabase development project.
 * Only the public anon key is used; every check goes through the same API and
 * RLS path as the real app. Test accounts use the reserved `.test` domain and
 * a random password from .env.test.local (gitignored).
 */

export type DbClient = SupabaseClient<Database>;

export const TEST_ACCOUNTS = {
  userA: { email: "rls-user-a@reservio.test", fullName: "Uji RLS Pengguna A" },
  userB: { email: "rls-user-b@reservio.test", fullName: "Uji RLS Pengguna B" },
  admin: { email: "rls-admin@reservio.test", fullName: "Uji RLS Admin" },
} as const;

function env(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} belum diisi (.env.local / .env.test.local).`);
  }
  return value;
}

export function anonClient(): DbClient {
  return createClient<Database>(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/**
 * Signs in a test account, registering it first if it does not exist yet.
 * `signUpMetadata` lets a test send extra (malicious) metadata on registration.
 */
export async function signedInClient(
  account: { email: string; fullName: string },
  signUpMetadata: Record<string, unknown> = {},
): Promise<{ client: DbClient; userId: string }> {
  const password = env("RESERVIO_TEST_PASSWORD");
  const client = anonClient();

  const signIn = await client.auth.signInWithPassword({ email: account.email, password });
  if (signIn.data.user) return { client, userId: signIn.data.user.id };

  const signUp = await client.auth.signUp({
    email: account.email,
    password,
    options: { data: { full_name: account.fullName, ...signUpMetadata } },
  });
  if (signUp.error || !signUp.data.user || !signUp.data.session) {
    throw new Error(
      `Gagal login/registrasi ${account.email}: ${signIn.error?.message} / ${signUp.error?.message ?? "tanpa session (konfirmasi email masih aktif?)"}`,
    );
  }
  return { client, userId: signUp.data.user.id };
}

/** PostgreSQL insufficient_privilege (missing grant or RLS WITH CHECK failure). */
export const PERMISSION_DENIED = "42501";
export const CHECK_VIOLATION = "23514";
