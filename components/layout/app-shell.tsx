import { Suspense, ViewTransition } from "react";
import { Clock } from "lucide-react";
import { AccountMenu, AccountMenuSkeleton } from "@/components/layout/account-menu";
import { AppBreadcrumbs } from "@/components/layout/app-breadcrumbs";
import { AppMobileNav } from "@/components/layout/app-mobile-nav";
import { AppSidebar, SidebarAccount, SidebarAccountSkeleton } from "@/components/layout/app-sidebar";
import { NotificationBell, NotificationBellStatic } from "@/components/notifications/notification-bell";
import type { AppRole } from "@/lib/navigation";

/**
 * Dashboard shell shared by user and admin areas: fixed sidebar (drawer on
 * mobile) + top bar with breadcrumb, WIB indicator, notifications and account.
 * Authorization is NOT enforced here: the area layouts wrap their pages in
 * <RoleGate> (server-side) and RLS enforces data access.
 */
export function AppShell({ role, children }: { role: AppRole; children: React.ReactNode }) {
  const notificationsHref = role === "admin" ? "/admin/notifications" : "/dashboard/notifications";

  return (
    <div className="min-h-dvh bg-app">
      <AppSidebar role={role} />
      <div className="flex min-h-dvh flex-col lg:pl-72">
        <header className="sticky top-0 z-20 flex h-18 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/80 sm:px-8">
          {/* Drawer content (which reads the pathname) mounts only when opened. */}
          <AppMobileNav role={role} footer={
              <Suspense fallback={<SidebarAccountSkeleton />}>
                <SidebarAccount />
              </Suspense>
            } />
          <Suspense fallback={<div className="h-5" />}>
            <AppBreadcrumbs />
          </Suspense>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground md:inline-flex">
              <Clock className="size-3.5" aria-hidden="true" />
              Asia/Jakarta (WIB)
            </span>
            <Suspense fallback={<NotificationBellStatic href={notificationsHref} />}>
              <NotificationBell href={notificationsHref} />
            </Suspense>
            <div className="hidden h-8 w-px bg-border sm:block" aria-hidden="true" />
            <Suspense fallback={<AccountMenuSkeleton />}>
              <AccountMenu />
            </Suspense>
          </div>
        </header>
        <main id="konten" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-8 sm:py-10">
          <ViewTransition default="page">{children}</ViewTransition>
        </main>
      </div>
    </div>
  );
}
