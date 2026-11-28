import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const REASONS = new Set(["profile", "role"]);

/**
 * Ends the session for accounts the app cannot serve (missing profile or an
 * unknown role) and sends the visitor back to /login with an explanation.
 * Route Handlers may write cookies, unlike Server Components.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();

  const reason = request.nextUrl.searchParams.get("reason");
  const target = new URL("/login", request.url);
  if (reason && REASONS.has(reason)) target.searchParams.set("reason", reason);
  return NextResponse.redirect(target);
}
