import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarCheck, CalendarDays, CheckCircle2, ChevronRight, Hourglass, SearchX, XCircle } from "lucide-react";
import { StatusTabs } from "@/components/reservations/status-tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PaginationNav } from "@/components/shared/pagination-nav";
import { StatCard } from "@/components/shared/stat-card";
import { ReservationStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { isReservationStatus } from "@/lib/reservation-status";
import { formatDateShort, formatTimeRange, reservationCode } from "@/lib/reservations/format";
import { listAdminReservations, parseReservationParams } from "@/lib/reservations/queries";

export const metadata: Metadata = { title: "Reservasi" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function DateFilter({ date, status }: { date: string; status: string }) {
  return (
    <form action="/admin/reservations" className="flex flex-col gap-2 sm:flex-row sm:items-center">
      {status ? <input type="hidden" name="status" value={status} /> : null}
      <label htmlFor="date-filter" className="text-sm font-medium text-muted-foreground">
        Tanggal
      </label>
      <Input id="date-filter" name="date" type="date" defaultValue={date} className="sm:w-48" />
      <div className="flex gap-2">
        <Button type="submit" variant="outline" className="h-11">
          Terapkan
        </Button>
        {date ? (
          <Button asChild variant="ghost" className="h-11">
            <Link href={status ? `/admin/reservations?status=${status}` : "/admin/reservations"}>Reset</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}

async function AdminReservations({ searchParams }: { searchParams: SearchParams }) {
  const { status, date, page } = parseReservationParams(await searchParams);
  const result = await listAdminReservations({ status, date, page });
  const { counts } = result;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Permintaan" value={counts.all} hint={date ? `Tanggal ${formatDateShort(date)}` : "Semua pengajuan"} icon={CalendarCheck} />
        <StatCard label="Menunggu Persetujuan" value={counts.pending} hint="Perlu ditinjau" icon={Hourglass} tone="warning" />
        <StatCard label="Disetujui" value={counts.approved} hint="Jadwal terkonfirmasi" icon={CheckCircle2} tone="success" />
        <StatCard
          label="Ditolak / Dibatalkan"
          value={counts.rejected + counts.cancelled}
          hint="Tidak memblokir jadwal"
          icon={XCircle}
          tone="neutral"
        />
      </div>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <StatusTabs basePath="/admin/reservations" active={status} counts={counts} extraParams={{ date }} />
        <DateFilter date={date} status={status} />
      </div>

      {result.rows.length === 0 ? (
        counts.all === 0 && !date ? (
          <EmptyState
            icon={CalendarDays}
            title="Belum ada reservasi"
            description="Permintaan reservasi dari pengguna akan tampil di sini."
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="Tidak ada reservasi yang cocok"
            description="Ubah filter status atau tanggal."
            action={
              <Button asChild variant="outline">
                <Link href="/admin/reservations">Reset filter</Link>
              </Button>
            }
          />
        )
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <table className="hidden w-full text-left text-sm lg:table">
              <thead className="border-b border-border bg-muted/40 text-label-sm text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3">Pemohon</th>
                  <th scope="col" className="px-5 py-3">Fasilitas</th>
                  <th scope="col" className="px-5 py-3">Tanggal</th>
                  <th scope="col" className="px-5 py-3">Waktu</th>
                  <th scope="col" className="px-5 py-3">Peserta</th>
                  <th scope="col" className="px-5 py-3">Status</th>
                  <th scope="col" className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/30">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-foreground">{row.requester?.full_name ?? "—"}</p>
                      <p className="text-body-sm text-muted-foreground">{reservationCode(row.id)}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-foreground">{row.facility?.name ?? "—"}</p>
                      <p className="text-body-sm text-muted-foreground">{row.facility?.location}</p>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">{formatDateShort(row.reservation_date)}</td>
                    <td className="px-5 py-4 whitespace-nowrap">{formatTimeRange(row.start_time, row.end_time)}</td>
                    <td className="px-5 py-4 whitespace-nowrap">{row.participant_count} orang</td>
                    <td className="px-5 py-4">
                      {isReservationStatus(row.status) ? <ReservationStatusBadge status={row.status} /> : null}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button asChild variant={row.status === "pending" ? "default" : "ghost"} size="sm">
                        <Link href={`/admin/reservations/${row.id}`}>
                          {row.status === "pending" ? "Tinjau" : "Lihat Detail"}
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-border lg:hidden">
              {result.rows.map((row) => (
                <li key={row.id}>
                  <Link href={`/admin/reservations/${row.id}`} className="flex items-center gap-3 p-4 transition-colors duration-150 hover:bg-brand-subtle/60 active:bg-brand-subtle">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-foreground">{row.facility?.name ?? "—"}</p>
                        {isReservationStatus(row.status) ? <ReservationStatusBadge status={row.status} /> : null}
                      </div>
                      <p className="text-body-sm text-muted-foreground">
                        {row.requester?.full_name ?? "—"} · {row.participant_count} orang
                      </p>
                      <p className="text-body-sm text-muted-foreground">
                        {formatDateShort(row.reservation_date)} · {formatTimeRange(row.start_time, row.end_time)}
                      </p>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <PaginationNav
            basePath="/admin/reservations"
            params={{ status, date }}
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

function AdminSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat reservasi">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-11 max-w-2xl rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}

export default function AdminReservationsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Panel Kelola Sistem · Manajemen Reservasi"
        title="Reservasi"
        description="Tinjau dan kelola permintaan pemesanan ruangan."
      />
      <Suspense fallback={<AdminSkeleton />}>
        <AdminReservations searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
