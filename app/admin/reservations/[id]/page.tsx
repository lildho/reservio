import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";
import { ReviewPanel } from "@/components/reservations/reservation-actions";
import { ReservationDetails, StatusTimeline } from "@/components/reservations/reservation-details";
import { PageHeader } from "@/components/shared/page-header";
import { ReservationStatusBadge } from "@/components/shared/status-badge";
import { initials } from "@/components/layout/account-menu";
import { isReservationStatus } from "@/lib/reservation-status";
import { formatDateShort, formatTimeRange, reservationCode } from "@/lib/reservations/format";
import { getReservationForAdmin } from "@/lib/reservations/queries";

export const metadata: Metadata = { title: "Detail Reservasi" };

export default async function AdminReservationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reservation = await getReservationForAdmin(id);
  if (!reservation) notFound();
  const code = reservationCode(reservation.id);
  const status = isReservationStatus(reservation.status) ? reservation.status : null;
  const { facility, requester } = reservation;

  return (
    <div className="space-y-8">
      <Link
        href="/admin/reservations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke Reservasi
      </Link>
      <PageHeader
        eyebrow={code}
        title={
          <span className="flex flex-wrap items-center gap-3">
            Detail Reservasi
            {status ? <ReservationStatusBadge status={status} /> : null}
          </span>
        }
        description="Tinjau detail permohonan dan tentukan keputusan."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
            <h2 className="text-headline-sm text-foreground">Informasi Pemohon</h2>
            <div className="mt-4 flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-subtle font-semibold text-primary">
                {initials(requester?.full_name ?? "?")}
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-foreground">{requester?.full_name ?? "—"}</p>
                <p className="flex items-center gap-1.5 truncate text-body-sm text-muted-foreground">
                  <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                  {requester?.email ?? "—"}
                </p>
              </div>
            </div>
          </section>
          <ReservationDetails reservation={reservation} facility={facility} />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className="rounded-xl border border-border bg-card p-5 shadow-card">
            <h2 className="flex items-center gap-2 text-headline-sm text-foreground">
              <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
              Tindakan &amp; Keputusan
            </h2>
            {status === "pending" ? (
              <div className="mt-4">
                <ReviewPanel
                  id={reservation.id}
                  facilityActive={facility?.status === "active"}
                  summary={
                    <>
                      <span className="font-medium text-foreground">{code}</span> oleh{" "}
                      <span className="font-medium text-foreground">{requester?.full_name}</span> —{" "}
                      {facility?.name}, {formatDateShort(reservation.reservation_date)} (
                      {formatTimeRange(reservation.start_time, reservation.end_time)})
                    </>
                  }
                />
              </div>
            ) : (
              <p className="mt-3 text-body-sm text-muted-foreground">
                Reservasi ini sudah berstatus final sehingga tidak dapat diproses lagi.
              </p>
            )}
          </section>
          <StatusTimeline reservation={reservation} />
        </aside>
      </div>
    </div>
  );
}
