import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarCheck, CalendarDays, CheckCircle2, ChevronRight, DoorOpen, Hourglass } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { InfoCallout } from "@/components/shared/info-callout";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { ReservationStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RESERVATION_STATUSES, RESERVATION_STATUS_META, isReservationStatus } from "@/lib/reservation-status";
import { formatDateShort, formatTimeRange, reservationCode } from "@/lib/reservations/format";
import { getAdminDashboard, type StatusCounts } from "@/lib/reservations/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Ringkasan Admin" };

const BAR_TONE: Record<string, string> = {
  pending: "bg-warning",
  approved: "bg-success",
  rejected: "bg-danger",
  cancelled: "bg-neutral",
};

/** Simple status distribution (project-brief Fase 6: chart sederhana), no chart library. */
function StatusDistribution({ counts }: { counts: StatusCounts }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6" aria-labelledby="dist-heading">
      <h2 id="dist-heading" className="text-headline-sm text-foreground">
        Distribusi Status
      </h2>
      <p className="mt-1 text-body-sm text-muted-foreground">Dari {counts.all} total reservasi.</p>
      {counts.all > 0 ? (
        <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          {RESERVATION_STATUSES.map((status) =>
            counts[status] ? (
              <div
                key={status}
                className={BAR_TONE[status]}
                style={{ width: `${(counts[status] / counts.all) * 100}%` }}
              />
            ) : null,
          )}
        </div>
      ) : null}
      <dl className="mt-4 space-y-2">
        {RESERVATION_STATUSES.map((status) => (
          <div key={status} className="flex items-center justify-between gap-3 text-sm">
            <dt className="flex items-center gap-2 text-muted-foreground">
              <span className={cn("size-2.5 rounded-full", BAR_TONE[status])} aria-hidden="true" />
              {RESERVATION_STATUS_META[status].label}
            </dt>
            <dd className="font-semibold text-foreground tabular-nums">
              {counts[status]}
              <span className="ml-1 font-normal text-muted-foreground">
                ({counts.all ? Math.round((counts[status] / counts.all) * 100) : 0}%)
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

async function AdminDashboard() {
  const { counts, recent, activeFacilities } = await getAdminDashboard();
  const pendingHref = "/admin/reservations?status=pending";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Panel Kelola Sistem"
        title="Ringkasan Admin"
        description="Pantau fasilitas dan permintaan reservasi secara terpusat."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/admin/facilities">
                <DoorOpen data-icon="inline-start" />
                Kelola Fasilitas
              </Link>
            </Button>
            <Button asChild>
              <Link href={pendingHref}>
                <Hourglass data-icon="inline-start" />
                Tinjau Reservasi ({counts.pending} Menunggu)
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Fasilitas Aktif" value={activeFacilities} hint="Dapat dipesan pengguna" icon={DoorOpen} />
        <StatCard label="Total Reservasi" value={counts.all} hint="Seluruh pengajuan" icon={CalendarCheck} />
        <StatCard
          label="Menunggu Persetujuan"
          value={counts.pending}
          hint="Perlu ditinjau"
          icon={Hourglass}
          tone="warning"
        />
        <StatCard
          label="Disetujui"
          value={counts.approved}
          hint="Jadwal terkonfirmasi"
          icon={CheckCircle2}
          tone="success"
        />
      </div>

      {counts.pending > 0 ? (
        <InfoCallout tone="warning" title={`${counts.pending} permintaan menunggu persetujuan`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>Reservasi pending tetap memblokir slot hingga diproses.</span>
            <Button asChild size="sm" className="self-start sm:self-auto">
              <Link href={pendingHref}>Tinjau Sekarang</Link>
            </Button>
          </div>
        </InfoCallout>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <section aria-labelledby="recent-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 id="recent-heading" className="text-headline-sm text-foreground">
              Permintaan Terbaru
            </h2>
            {counts.all > 0 ? (
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/reservations">
                  Lihat semua
                  <ChevronRight data-icon="inline-end" />
                </Link>
              </Button>
            ) : null}
          </div>
          {recent.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="Belum ada reservasi"
              description="Permintaan reservasi dari pengguna akan tampil di sini."
            />
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-card">
              {recent.map((row) => (
                <li key={row.id}>
                  <Link href={`/admin/reservations/${row.id}`} className="flex items-center gap-4 p-4 transition-colors duration-150 hover:bg-brand-subtle/60 active:bg-brand-subtle sm:px-5">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-foreground">{row.requester?.full_name ?? "—"}</p>
                        {isReservationStatus(row.status) ? <ReservationStatusBadge status={row.status} /> : null}
                      </div>
                      <p className="text-body-sm text-muted-foreground">
                        {row.facility?.name ?? "—"} · {formatDateShort(row.reservation_date)} ·{" "}
                        {formatTimeRange(row.start_time, row.end_time)}
                      </p>
                      <p className="text-xs text-muted-foreground">{reservationCode(row.id)}</p>
                    </div>
                    <span className="hidden text-sm font-medium text-primary sm:inline">
                      {row.status === "pending" ? "Tinjau" : "Detail"}
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <StatusDistribution counts={counts} />
      </div>
    </div>
  );
}

function AdminDashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Memuat ringkasan admin">
      <div className="space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-72" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminDashboardSkeleton />}>
      <AdminDashboard />
    </Suspense>
  );
}
