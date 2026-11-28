import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StatusTone } from "@/lib/reservation-status";

const ICON_TONE: Record<StatusTone | "primary", string> = {
  primary: "bg-brand-subtle text-primary",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-danger/10 text-danger",
  neutral: "bg-neutral/10 text-neutral",
};

const VALUE_TONE: Record<StatusTone | "primary", string> = {
  primary: "text-foreground",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  neutral: "text-foreground",
};

/** Summary card used on user/admin dashboards. Values must come from the database. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: LucideIcon;
  tone?: StatusTone | "primary";
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border border-border bg-card p-6 shadow-card", className)}>
      <div className="flex items-start justify-between gap-4">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={cn("flex size-10 items-center justify-center rounded-lg", ICON_TONE[tone])}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
      <p className={cn("mt-2 text-display", VALUE_TONE[tone])}>{value}</p>
      {hint ? <p className="mt-3 border-t border-border pt-3 text-body-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
