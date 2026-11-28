import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { RoleGate } from "@/components/layout/role-gate";
import { PageSkeleton } from "@/components/shared/page-skeleton";

/**
 * User area: only role `user` may render these pages (admins are sent to /admin).
 * The guard runs on the server for every request (RoleGate → requireRole);
 * proxy.ts only does an optimistic redirect and RLS protects the data itself.
 */
export default function UserDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="user">
      <Suspense fallback={<PageSkeleton />}>
        <RoleGate role="user">{children}</RoleGate>
      </Suspense>
    </AppShell>
  );
}
