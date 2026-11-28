import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { CancelReservationButton } from "@/components/reservations/reservation-actions";
import { ReservationDetails, StatusTimeline } from "@/components/reservations/reservation-details";
import { PageHeader } from "@/components/shared/page-header";
import { ReservationStatusBadge } from "@/components/shared/status-badge";
import { isReservationStatus } from "@/lib/reservation-status";
import { formatTimeRange, reservationCode } from "@/lib/reservations/format";
import { getMyReservation } from "@/lib/reservations/queries";

export const metadata: Metadata = { title: "Detail Reservasi" };

export default async function MyReservationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reservation = await getMyReservation(id);
  if (!reservation) notFound();
  const code = reservationCode(reservation.id);
  const status = isReservationStatus(reservation.status) ? reservation.status : null;

  return (
    <div className="space-y-8">
      <Link
        href="/dashboard/reservations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke Reservasi Saya
      </Link>
      <PageHeader
        eyebrow={code}
        title={
          <span className="flex flex-wrap items-center gap-3">
            Detail Reservasi
            {status ? <ReservationStatusBadge status={status} /> : null}
          </span>
        }
        description="Rincian status dan informasi permohonan peminjaman ruangan."
        actions={status === "pending" ? <CancelReservationButton id={reservation.id} code={code} /> : null}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <ReservationDetails reservation={reservation} facility={reservation.facility} />
        <aside className="space-y-4">
          <StatusTimeline reservation={reservation} />
          {status === "pending" || status === "approved" ? (
            <section className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h2 className="flex items-center gap-2 text-headline-sm text-foreground">
                <Lock className="size-4 text-primary" aria-hidden="true" />
                Slot Jadwal Terkunci
              </h2>
              <p className="mt-2 text-body-sm text-muted-foreground">
                Jadwal {formatTimeRange(reservation.start_time, reservation.end_time)} tidak dapat dipesan pengguna lain
                selama reservasi berstatus Menunggu Persetujuan atau Disetujui.
              </p>
            </section>
          ) : null}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-headline-sm text-foreground">Ketentuan Pembatalan</h2>
            <p className="mt-2 text-body-sm text-muted-foreground">
              Pembatalan hanya dapat dilakukan selama permohonan berstatus Menunggu Persetujuan. Status Disetujui,
              Ditolak, dan Dibatalkan bersifat final.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
