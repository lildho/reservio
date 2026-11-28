import Link from "next/link";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countUnreadNotifications } from "@/lib/notifications/queries";

function badgeText(count: number) {
  return count > 99 ? "99+" : String(count);
}

/** Header bell; prerender fallback without count. */
export function NotificationBellStatic({ href }: { href: string }) {
  return (
    <Button asChild variant="ghost" size="icon" aria-label="Notifikasi">
      <Link href={href}>
        <Bell className="size-5" />
      </Link>
    </Button>
  );
}

/** Header bell with the unread badge (prd.md §11.9). Count comes from the database. */
export async function NotificationBell({ href }: { href: string }) {
  const unread = await countUnreadNotifications();
  return (
    <Button
      asChild
      variant="ghost"
      size="icon"
      className="relative"
      aria-label={unread ? `Notifikasi, ${unread} belum dibaca` : "Notifikasi"}
    >
      <Link href={href}>
        <Bell className="size-5" />
        {unread ? (
          <span
            className="absolute -top-0.5 -right-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-danger px-1 text-[0.6875rem] leading-none font-semibold text-white tabular-nums ring-2 ring-card"
            aria-hidden="true"
            data-testid="unread-badge"
          >
            {badgeText(unread)}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}
