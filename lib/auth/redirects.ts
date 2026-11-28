import type { AppRole } from "@/lib/navigation";

export const APP_ROLES = ["user", "admin"] as const satisfies readonly AppRole[];

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === "string" && (APP_ROLES as readonly string[]).includes(value);
}

export function homeForRole(role: AppRole): string {
  return role === "admin" ? "/admin" : "/dashboard";
}

/**
 * Accepts only same-origin relative paths ("/x"), rejecting protocol-relative
 * ("//evil.com"), backslash tricks and absolute URLs (open redirect guard).
 */
export function safeNextPath(next: unknown): string | null {
  if (typeof next !== "string" || next.length === 0 || next.length > 512) return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  if (/[\u0000-\u001f]/.test(next)) return null;
  try {
    const url = new URL(next, "http://reservio.local");
    if (url.origin !== "http://reservio.local") return null;
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

function isUnder(path: string, prefix: string) {
  const pathname = path.split("?")[0];
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Destination after a successful login: the requested page when the role may
 * open it, otherwise the role's dashboard (admin → /admin, user → /dashboard).
 */
export function postLoginPath(role: AppRole, next: unknown): string {
  const target = safeNextPath(next);
  if (target) {
    if (role === "admin" && (isUnder(target, "/admin") || isUnder(target, "/facilities"))) return target;
    if (role === "user" && (isUnder(target, "/dashboard") || isUnder(target, "/facilities"))) return target;
  }
  return homeForRole(role);
}
