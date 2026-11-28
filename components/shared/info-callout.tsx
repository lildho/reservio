import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type CalloutTone = "info" | "success" | "warning" | "danger";

const TONES: Record<CalloutTone, { icon: LucideIcon; box: string; icon_: string }> = {
  info: { icon: Info, box: "bg-brand-subtle", icon_: "text-primary" },
  success: { icon: CheckCircle2, box: "bg-success/10", icon_: "text-success" },
  warning: { icon: AlertTriangle, box: "bg-warning/10", icon_: "text-warning" },
  danger: { icon: XCircle, box: "bg-danger/10", icon_: "text-danger" },
};

/** Inline feedback block (slot status, validation summary, notes). */
export function InfoCallout({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: CalloutTone;
  title?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const t = TONES[tone];
  const Icon = t.icon;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-xl p-4", t.box, className)}
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", t.icon_)} aria-hidden="true" />
      <div className="min-w-0 space-y-1 text-sm">
        {title ? <p className="font-semibold text-foreground">{title}</p> : null}
        {children ? <div className="text-muted-foreground">{children}</div> : null}
      </div>
    </div>
  );
}
