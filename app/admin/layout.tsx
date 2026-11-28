import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { RoleGate } from "@/components/layout/role-gate";
import { PageSkeleton } from "@/components/shared/page-skeleton";

/**
 * Admin area: only role `admin` may render these pages (users are sent to /dashboard).
 * The guard runs on the server for every request (RoleGate → requireRole);
 * proxy.ts only does an optimistic redirect and RLS protects the data itself.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="admin">
      <Suspense fallback={<PageSkeleton />}>
        <RoleGate role="admin">{children}</RoleGate>
      </Suspense>
    </AppShell>
  );
}
