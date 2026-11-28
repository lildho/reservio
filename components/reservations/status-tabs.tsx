import Link from "next/link";
import { cn } from "@/lib/utils";
import { RESERVATION_STATUSES, RESERVATION_STATUS_META, type ReservationStatus } from "@/lib/reservation-status";
import type { StatusCounts } from "@/lib/reservations/queries";

/** Status filter tabs with counts (reservasi saya / admin reservasi mockups). */
export function StatusTabs({
  basePath,
  active,
  counts,
  extraParams = {},
}: {
  basePath: string;
  active: ReservationStatus | "";
  counts: StatusCounts;
  extraParams?: Record<string, string>;
}) {
  const href = (status: ReservationStatus | "") => {
    const query = new URLSearchParams(Object.entries(extraParams).filter(([, value]) => value));
    if (status) query.set("status", status);
    const text = query.toString();
    return text ? `${basePath}?${text}` : basePath;
  };
  const tabs: { value: ReservationStatus | ""; label: string; count: number }[] = [
    { value: "", label: "Semua", count: counts.all },
    ...RESERVATION_STATUSES.map((status) => ({
      value: status,
      label: RESERVATION_STATUS_META[status].label,
      count: counts[status],
    })),
  ];

  return (
    <nav aria-label="Filter status reservasi" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 rounded-xl border border-border bg-card p-1 shadow-card">
        {tabs.map((tab) => {
          const current = tab.value === active;
          return (
            <li key={tab.value || "all"}>
              <Link
                href={href(tab.value)}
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
