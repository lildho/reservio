import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { homeForRole, isAppRole } from "@/lib/auth/redirects";
import type { AppRole } from "@/lib/navigation";

export type SessionProfile = {
  id: string;
  fullName: string;
  email: string;
  role: AppRole;
};

export type SessionState =
  | { status: "anonymous" }
  | { status: "no-profile" }
  | { status: "invalid-role" }
  | { status: "authenticated"; profile: SessionProfile };

/**
 * Data Access Layer: the verified user (Auth server via getUser) plus their
 * profile row, read once per request. Must be called inside a Suspense
 * boundary (reads cookies).
 */
export const getSession = cache(async (): Promise<SessionState> => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return { status: "anonymous" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return { status: "no-profile" };
  if (!isAppRole(profile.role)) return { status: "invalid-role" };

  return {
    status: "authenticated",
    profile: { id: profile.id, fullName: profile.full_name, email: profile.email, role: profile.role },
  };
});

/** Returns the signed-in profile or null (public pages). */
export async function getOptionalProfile(): Promise<SessionProfile | null> {
  const session = await getSession();
  return session.status === "authenticated" ? session.profile : null;
}

/**
 * Server-side route guard. Redirects anonymous visitors to /login, broken
 * accounts (missing profile / invalid role) through the sign-out handler, and
 * users of the other role to their own dashboard.
 */
export async function requireRole(role: AppRole): Promise<SessionProfile> {
  const session = await getSession();
  switch (session.status) {
    case "anonymous":
      redirect("/login");
    case "no-profile":
      redirect("/auth/signout?reason=profile");
    case "invalid-role":
      redirect("/auth/signout?reason=role");
  }
  if (session.profile.role !== role) redirect(homeForRole(session.profile.role));
  return session.profile;
}
