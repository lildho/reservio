import { requireRole } from "@/lib/auth/session";
import type { AppRole } from "@/lib/navigation";

/**
 * Server-side guard for an area layout. Renders its children only after the
 * session and role are verified; must sit inside a Suspense boundary.
 */
export async function RoleGate({ role, children }: { role: AppRole; children: React.ReactNode }) {
  await requireRole(role);
  return <>{children}</>;
}
