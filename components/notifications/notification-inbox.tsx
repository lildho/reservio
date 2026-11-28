import Link from "next/link";
import { BellOff, CheckCheck } from "lucide-react";
import { MarkAllReadButton, NotificationItem } from "@/components/notifications/notification-item";
import { EmptyState } from "@/components/shared/empty-state";
import { PaginationNav } from "@/components/shared/pagination-nav";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelativeTime, notificationKind } from "@/lib/notifications/format";
import { listMyNotifications, parseNotificationParams, type NotificationFilter } from "@/lib/notifications/queries";
import { formatDateTime } from "@/lib/reservations/format";
import { cn } from "@/lib/utils";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function FilterTabs({
  basePath,
  active,
  counts,
}: {
  basePath: string;
  active: NotificationFilter;
  counts: { all: number; unread: number };
}) {
  const tabs: { value: NotificationFilter; label: string; count: number; href: string }[] = [
    { value: "", label: "Semua", count: counts.all, href: basePath },
    { value: "unread", label: "Belum Dibaca", count: counts.unread, href: `${basePath}?filter=unread` },
  ];
  return (
    <nav aria-label="Filter notifikasi">
      <ul className="flex w-max gap-1 rounded-xl border border-border bg-card p-1 shadow-card">
        {tabs.map((tab) => {
          const current = tab.value === active;
          return (
            <li key={tab.value || "all"}>
              <Link
                href={tab.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors",
                  current
                    ? "bg-brand-subtle font-semibold text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 text-xs tabular-nums",
                    current ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {tab.count}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Shared inbox for /dashboard/notifications and /admin/notifications (own rows only, RLS). */
export async function NotificationInbox({ basePath, searchParams }: { basePath: string; searchParams: SearchParams }) {
  const { filter, page } = parseNotificationParams(await searchParams);
  const result = await listMyNotifications({ filter, page });
  const now = new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs basePath={basePath} active={filter} counts={result.counts} />
        <MarkAllReadButton disabled={result.counts.unread === 0} />
      </div>

      {result.rows.length === 0 ? (
        filter === "unread" && result.counts.all > 0 ? (
          <EmptyState
            icon={CheckCheck}
            title="Semua notifikasi sudah dibaca"
            description="Tidak ada pembaruan baru untuk Anda saat ini."
            action={
              <Button asChild variant="outline">
                <Link href={basePath}>Lihat semua notifikasi</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={BellOff}
            title="Belum ada notifikasi"
            description="Pembaruan terkait reservasi akan muncul di sini."
          />
        )
      ) : (
        <>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-card">
            {result.rows.map((row) => (
              <NotificationItem
                key={row.id}
                notification={{
                  id: row.id,
                  title: row.title,
                  message: row.message,
                  isRead: row.is_read,
                  reservationId: row.reservation_id,
                  kind: notificationKind(row.title),
                  relativeTime: formatRelativeTime(row.created_at, now),
                  absoluteTime: formatDateTime(row.created_at),
                }}
              />
            ))}
          </ul>
          <PaginationNav
            basePath={basePath}
            params={{ filter }}
            page={result.page}
            pageCount={result.pageCount}
            total={result.total}
            pageSize={result.pageSize}
            itemLabel="notifikasi"
          />
        </>
      )}
    </div>
  );
}

export function NotificationInboxSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat notifikasi">
      <Skeleton className="h-11 max-w-xs rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
