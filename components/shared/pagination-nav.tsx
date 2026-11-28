import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Previous / next links that keep the current filters in the query string. */
export function PaginationNav({
  basePath,
  params,
  page,
  pageCount,
  total,
  pageSize,
  itemLabel,
}: {
  basePath: string;
  params: Record<string, string>;
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  itemLabel: string;
}) {
  const href = (target: number) => {
    const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value));
    if (target > 1) query.set("page", String(target));
    const text = query.toString();
    return text ? `${basePath}?${text}` : basePath;
  };
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(total, page * pageSize);

  return (
    <nav
      aria-label="Navigasi halaman"
      className="flex flex-col gap-3 text-body-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between"
    >
      <p>
        Menampilkan {first}–{last} dari {total} {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={href(page - 1)}>
              <ChevronLeft data-icon="inline-start" />
              Sebelumnya
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            <ChevronLeft data-icon="inline-start" />
            Sebelumnya
          </Button>
        )}
        <span className="px-2 tabular-nums">
          {page} / {pageCount}
        </span>
        {page < pageCount ? (
          <Button asChild variant="outline" size="sm">
            <Link href={href(page + 1)}>
              Berikutnya
              <ChevronRight data-icon="inline-end" />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Berikutnya
            <ChevronRight data-icon="inline-end" />
          </Button>
        )}
      </div>
    </nav>
  );
}
