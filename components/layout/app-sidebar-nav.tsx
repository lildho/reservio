"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAV, isNavItemActive, type AppRole } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/** Unread count next to the "Notifikasi" item. */
function UnreadPill({ count, active }: { count: number; active: boolean }) {
  if (!count) return null;
  return (
    <span
      className={cn(
        "ml-auto rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
        active ? "bg-primary-foreground/20" : "bg-danger text-white",
      )}
      aria-label={`${count} belum dibaca`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function NavList({
  role,
  pathname,
  onNavigate,
  badges,
}: {
  role: AppRole;
  pathname: string | null;
  onNavigate?: () => void;
  badges?: Record<string, number>;
}) {
  const nav = APP_NAV[role];
  return (
    <div className="space-y-2">
      <p className="px-3 text-label-sm text-muted-foreground uppercase">{nav.sectionLabel}</p>
      <ul className="space-y-1">
        {nav.items.map((item) => {
          const active = pathname ? isNavItemActive(item, pathname) : false;
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-medium transition-all duration-150 outline-none active:scale-[0.98] focus-visible:ring-3 focus-visible:ring-ring/50",
                  active
                    ? "bg-primary text-primary-foreground shadow-card"
                    : "text-muted-foreground hover:bg-brand-subtle hover:text-primary",
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
                <UnreadPill count={badges?.[item.href] ?? 0} active={active} />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Sidebar links with active state (decision D5: solid blue active item, icon on every item). */
export function AppSidebarNav({
  role,
  onNavigate,
  badges,
}: {
  role: AppRole;
  onNavigate?: () => void;
  /** Count per nav href (unread notifications), read on the server. */
  badges?: Record<string, number>;
}) {
  const pathname = usePathname();
  return <NavList role={role} pathname={pathname} onNavigate={onNavigate} badges={badges} />;
}

/** Prerender fallback: same markup without active state. */
export function AppSidebarNavStatic({ role }: { role: AppRole }) {
  return <NavList role={role} pathname={null} />;
}
