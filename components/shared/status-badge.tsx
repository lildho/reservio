import { cn } from "@/lib/utils";
import {
  FACILITY_STATUS_META,
  RESERVATION_STATUS_META,
  type FacilityStatus,
  type ReservationStatus,
  type StatusTone,
} from "@/lib/reservation-status";

const TONE_CLASSES: Record<StatusTone, { pill: string; dot: string }> = {
  warning: { pill: "bg-warning/10 text-warning", dot: "bg-warning" },
  success: { pill: "bg-success/10 text-success", dot: "bg-success" },
  danger: { pill: "bg-danger/10 text-danger", dot: "bg-danger" },
  neutral: { pill: "bg-neutral/10 text-neutral", dot: "bg-neutral" },
};

/** Pill with a leading dot (DESIGN.md §4). Tints derive from status tokens. */
export function ToneBadge({
  tone,
  children,
  className,
}: {
  tone: StatusTone;
  children: React.ReactNode;
  className?: string;
}) {
  const classes = TONE_CLASSES[tone];
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap",
        classes.pill,
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", classes.dot)} />
      {children}
    </span>
  );
}

export function ReservationStatusBadge({
  status,
  className,
}: {
  status: ReservationStatus;
  className?: string;
}) {
  const meta = RESERVATION_STATUS_META[status];
  return (
    <ToneBadge tone={meta.tone} className={className}>
      {meta.label}
    </ToneBadge>
  );
}

export function FacilityStatusBadge({
  status,
  className,
}: {
  status: FacilityStatus;
  className?: string;
}) {
  const meta = FACILITY_STATUS_META[status];
  return (
    <ToneBadge tone={meta.tone} className={className}>
      {meta.label}
    </ToneBadge>
  );
}
