import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarDays, ChevronRight, Plus, SearchX } from "lucide-react";
import { StatusTabs } from "@/components/reservations/status-tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PaginationNav } from "@/components/shared/pagination-nav";
import { ReservationStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isReservationStatus } from "@/lib/reservation-status";
import { formatDateShort, formatTimeRange, reservationCode } from "@/lib/reservations/format";
import { listMyReservations, parseReservationParams } from "@/lib/reservations/queries";

export const metadata: Metadata = { title: "Reservasi Saya" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function MyReservations({ searchParams }: { searchParams: SearchParams }) {
  const { status, page } = parseReservationParams(await searchParams);
  const result = await listMyReservations({ status, page });

  return (
    <div className="space-y-4">
      <StatusTabs basePath="/dashboard/reservations" active={status} counts={result.counts} />
      {result.rows.length === 0 ? (
        result.counts.all === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="Belum ada reservasi"
            description="Ajukan reservasi pertama Anda dengan memilih ruangan dan jadwal yang tersedia."
            action={
              <Button asChild>
                <Link href="/dashboard/reservations/new">
                  <Plus data-icon="inline-start" />
                  Buat Reservasi
                </Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="Tidak ada reservasi dengan status ini"
            action={
              <Button asChild variant="outline">
                <Link href="/dashboard/reservations">Tampilkan semua</Link>
              </Button>
            }
          />
        )
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <table className="hidden w-full text-left text-sm md:table">
              <thead className="border-b border-border bg-muted/40 text-label-sm text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-6 py-3">Ruangan</th>
                  <th scope="col" className="px-6 py-3">Tanggal</th>
                  <th scope="col" className="px-6 py-3">Waktu</th>
                  <th scope="col" className="px-6 py-3">Peserta</th>
                  <th scope="col" className="px-6 py-3">Status</th>
                  <th scope="col" className="px-6 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/30">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-foreground">{row.facility?.name ?? "Fasilitas tidak tersedia"}</p>
                      <p className="text-body-sm text-muted-foreground">
                        {reservationCode(row.id)} · {row.facility?.location ?? "—"}
                      </p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">{formatDateShort(row.reservation_date)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{formatTimeRange(row.start_time, row.end_time)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{row.participant_count} orang</td>
                    <td className="px-6 py-4">
                      {isReservationStatus(row.status) ? <ReservationStatusBadge status={row.status} /> : null}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/dashboard/reservations/${row.id}`}>Lihat Detail</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-border md:hidden">
              {result.rows.map((row) => (
                <li key={row.id}>
                  <Link href={`/dashboard/reservations/${row.id}`} className="flex items-center gap-3 p-4 transition-colors duration-150 hover:bg-brand-subtle/60 active:bg-brand-subtle">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-foreground">{row.facility?.name ?? "Fasilitas tidak tersedia"}</p>
                        {isReservationStatus(row.status) ? <ReservationStatusBadge status={row.status} /> : null}
                      </div>
                      <p className="text-body-sm text-muted-foreground">
                        {formatDateShort(row.reservation_date)} · {formatTimeRange(row.start_time, row.end_time)}
                      </p>
                      <p className="text-body-sm text-muted-foreground">
                        {reservationCode(row.id)} · {row.participant_count} orang
                      </p>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <PaginationNav
            basePath="/dashboard/reservations"
            params={{ status }}
            page={result.page}
            pageCount={result.pageCount}
            total={result.total}
            pageSize={result.pageSize}
            itemLabel="reservasi"
          />
        </>
      )}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Memuat reservasi">
      <Skeleton className="h-11 w-full max-w-2xl rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}

export default function MyReservationsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Reservasi Saya"
        description="Lihat dan kelola permintaan reservasi Anda."
        actions={
          <Button asChild>
            <Link href="/dashboard/reservations/new">
              <Plus data-icon="inline-start" />
              Buat Reservasi
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<ListSkeleton />}>
        <MyReservations searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
