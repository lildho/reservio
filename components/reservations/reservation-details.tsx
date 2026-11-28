import { CalendarDays, Clock, FileText, MapPin, StickyNote, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { RESERVATION_STATUS_META, isReservationStatus } from "@/lib/reservation-status";
import {
  formatDateLong,
  formatDateTime,
  formatDuration,
  formatTimeRange,
} from "@/lib/reservations/format";
import type { Reservation } from "@/types/models";

type FacilitySummary = { name: string; location: string; capacity: number; status: string } | null;

function InfoTile({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof CalendarDays;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-label-sm text-muted-foreground uppercase">{label}</p>
        <p className="mt-0.5 font-semibold text-foreground">{value}</p>
        {hint ? <p className="text-body-sm text-muted-foreground">{hint}</p> : null}
      </div>
    </div>
  );
}

/** Facility, schedule, purpose, and admin note — shared by user and admin detail pages. */
export function ReservationDetails({
  reservation,
  facility,
}: {
  reservation: Reservation;
  facility: FacilitySummary;
}) {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
        <p className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <MapPin className="size-4" aria-hidden="true" />
          {facility?.location ?? "Lokasi tidak tersedia"}
        </p>
        <h2 className="mt-1 text-headline-md text-foreground">{facility?.name ?? "Fasilitas tidak tersedia"}</h2>
        {facility && facility.status !== "active" ? (
          <p className="mt-2 text-body-sm text-warning">Fasilitas ini sedang tidak aktif.</p>
        ) : null}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <InfoTile icon={CalendarDays} label="Tanggal Penggunaan" value={formatDateLong(reservation.reservation_date)} />
          <InfoTile
            icon={Clock}
            label="Waktu & Durasi"
            value={formatTimeRange(reservation.start_time, reservation.end_time)}
            hint={`Durasi ${formatDuration(reservation.start_time, reservation.end_time)}`}
          />
          <InfoTile
            icon={Users}
            label="Jumlah Peserta"
            value={`${reservation.participant_count} orang`}
            hint={facility ? `Kapasitas maks. ${facility.capacity}` : undefined}
          />
          <InfoTile icon={FileText} label="Tanggal Pengajuan" value={formatDateTime(reservation.created_at)} />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-headline-sm text-foreground">Tujuan / Keperluan Reservasi</h2>
        <p className="mt-2 whitespace-pre-line text-muted-foreground">{reservation.purpose}</p>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="flex items-center gap-2 text-headline-sm text-foreground">
          <StickyNote className="size-5 text-primary" aria-hidden="true" />
          Catatan Admin
        </h2>
        <p className={cn("mt-2 whitespace-pre-line", reservation.admin_note ? "text-foreground" : "text-muted-foreground")}>
          {reservation.admin_note ?? "Belum ada catatan dari admin."}
        </p>
      </section>
    </div>
  );
}

/** Two-step status history: submitted → decision (or waiting). */
export function StatusTimeline({ reservation }: { reservation: Reservation }) {
  const status = isReservationStatus(reservation.status) ? reservation.status : "pending";
  const final = status !== "pending";
  const decisionLabel =
    status === "approved"
      ? "Disetujui admin"
      : status === "rejected"
        ? "Ditolak admin"
        : status === "cancelled"
          ? "Dibatalkan pemohon"
          : "Menunggu persetujuan admin";
  const tone = RESERVATION_STATUS_META[status].tone;

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-card">
      <h2 className="text-headline-sm text-foreground">Riwayat Status</h2>
      <ol className="mt-4 space-y-4">
        <li className="flex gap-3">
          <span className="mt-1 size-2.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-foreground">Permintaan dibuat</p>
            <p className="text-body-sm text-muted-foreground">{formatDateTime(reservation.created_at)}</p>
          </div>
        </li>
        <li className="flex gap-3">
          <span
            className={cn(
              "mt-1 size-2.5 shrink-0 rounded-full",
              tone === "success" && "bg-success",
              tone === "danger" && "bg-danger",
              tone === "warning" && "animate-pulse bg-warning",
              tone === "neutral" && "bg-neutral",
            )}
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-foreground">{decisionLabel}</p>
            <p className="text-body-sm text-muted-foreground">
              {final ? formatDateTime(reservation.updated_at) : "Dalam proses"}
            </p>
          </div>
        </li>
      </ol>
    </section>
  );
}
