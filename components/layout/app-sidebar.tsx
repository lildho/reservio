import { Suspense } from "react";
import { UserRound } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AppSidebarNav, AppSidebarNavStatic } from "@/components/layout/app-sidebar-nav";
import { initials } from "@/components/layout/account-menu";
import { LogoutButton } from "@/components/layout/logout-button";
import { Skeleton } from "@/components/ui/skeleton";
import { getOptionalProfile } from "@/lib/auth/session";
import { countUnreadNotifications } from "@/lib/notifications/queries";
import { ROLE_LABEL, type AppRole } from "@/lib/navigation";

/** Account card at the bottom of the sidebar: signed-in name, role, logout. */
export async function SidebarAccount() {
  const profile = await getOptionalProfile();
  if (!profile) return null;
  return (
    <div className="space-y-2 rounded-xl border border-border bg-muted p-3">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-sm font-semibold text-primary">
          {initials(profile.fullName) || <UserRound className="size-5" aria-hidden="true" />}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{profile.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">{ROLE_LABEL[profile.role]}</p>
        </div>
      </div>
      <LogoutButton />
    </div>
  );
}

export function SidebarAccountSkeleton() {
  return <Skeleton className="h-28 w-full rounded-xl" aria-hidden="true" />;
}

/** Sidebar links plus the unread-notification count from the database. */
async function SidebarNavWithBadges({ role }: { role: AppRole }) {
  const unread = await countUnreadNotifications();
  const href = role === "admin" ? "/admin/notifications" : "/dashboard/notifications";
  return <AppSidebarNav role={role} badges={{ [href]: unread }} />;
}

/** Desktop sidebar (≥ lg). On smaller screens the same content renders in a drawer. */
export function AppSidebar({ role }: { role: AppRole }) {
  const home = role === "admin" ? "/admin" : "/dashboard";
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-border bg-card lg:flex">
      <div className="flex h-18 items-center border-b border-border px-6">
        <Logo href={home} />
      </div>
      <nav aria-label="Navigasi dashboard" className="flex-1 overflow-y-auto px-3 py-6">
        <Suspense fallback={<AppSidebarNavStatic role={role} />}>
          <SidebarNavWithBadges role={role} />
        </Suspense>
      </nav>
      <div className="border-t border-border p-4">
        <Suspense fallback={<SidebarAccountSkeleton />}>
          <SidebarAccount />
        </Suspense>
      </div>
    </aside>
  );
}
