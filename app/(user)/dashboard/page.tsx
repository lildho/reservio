import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  DoorOpen,
  History,
  Hourglass,
  Plus,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { ReservationStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/auth/session";
import { countUnreadNotifications } from "@/lib/notifications/queries";
import { isReservationStatus } from "@/lib/reservation-status";
import { formatDateShort, formatTimeRange, reservationCode } from "@/lib/reservations/format";
import { getUserDashboard } from "@/lib/reservations/queries";

export const metadata: Metadata = { title: "Ringkasan" };

function firstName(fullName: string) {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

function NewReservationButton() {
  return (
    <Button asChild>
      <Link href="/dashboard/reservations/new">
        <Plus data-icon="inline-start" />
        Buat Reservasi
      </Link>
    </Button>
  );
}

function ShortcutCard({
  href,
  icon: Icon,
  title,
  description,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-xl border border-border bg-card p-5 shadow-card card-hover outline-none hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-primary">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-foreground">{title}</span>
        <span className="block text-body-sm text-muted-foreground">{description}</span>
      </span>
      <ArrowRight
        className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}

async function UserDashboard() {
  const session = await getSession();
  const name = session.status === "authenticated" ? firstName(session.profile.fullName) : "";
  const [{ counts, recent, activeFacilities }, unread] = await Promise.all([
    getUserDashboard(),
    countUnreadNotifications(),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Ringkasan Aktivitas"
        title={name ? `Selamat datang, ${name}` : "Ringkasan"}
        description="Pantau reservasi dan temukan ruang yang Anda butuhkan."
        actions={<NewReservationButton />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Reservasi" value={counts.all} hint="Seluruh pengajuan Anda" icon={CalendarCheck} />
        <StatCard
          label="Menunggu Persetujuan"
          value={counts.pending}
          hint="Sedang ditinjau admin"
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
        <StatCard
          label="Ditolak / Dibatalkan"
          value={counts.rejected + counts.cancelled}
          hint="Tidak memblokir jadwal"
          icon={XCircle}
          tone="neutral"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <section aria-labelledby="recent-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 id="recent-heading" className="text-headline-sm text-foreground">
              Reservasi Terbaru
            </h2>
            {counts.all > 0 ? (
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/reservations">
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
              description="Ajukan reservasi pertama Anda. Statusnya akan tampil di sini."
              action={<NewReservationButton />}
            />
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-card">
              {recent.map((row) => (
                <li key={row.id}>
                  <Link
                    href={`/dashboard/reservations/${row.id}`}
                    className="flex items-center gap-4 p-4 transition-colors duration-150 hover:bg-brand-subtle/60 active:bg-brand-subtle sm:px-5"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-foreground">{row.facility?.name ?? "—"}</p>
                        {isReservationStatus(row.status) ? <ReservationStatusBadge status={row.status} /> : null}
                      </div>
                      <p className="text-body-sm text-muted-foreground">
                        {formatDateShort(row.reservation_date)} · {formatTimeRange(row.start_time, row.end_time)}
                      </p>
                      <p className="text-xs text-muted-foreground">{reservationCode(row.id)}</p>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside aria-label="Pintasan" className="space-y-4">
          <h2 className="text-headline-sm text-foreground">Pintasan</h2>
          <ShortcutCard
            href="/facilities"
            icon={DoorOpen}
            title="Jelajahi Ruangan"
            description={`${activeFacilities} ruangan aktif siap dipesan`}
          />
          <ShortcutCard
            href="/dashboard/notifications"
            icon={Bell}
            title="Notifikasi"
            description={unread ? `${unread} belum dibaca` : "Tidak ada notifikasi baru"}
          />
          <ShortcutCard
            href="/dashboard/reservations"
            icon={History}
            title="Riwayat Reservasi"
            description="Lihat semua pengajuan dan statusnya"
          />
        </aside>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Memuat ringkasan">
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
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  );
}

export default function UserDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <UserDashboard />
    </Suspense>
  );
}
