"use client";

import { useTransition } from "react";
import {
  Bell,
  CalendarPlus,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Inbox,
  Loader2,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { markAllNotificationsRead, markNotificationRead, openNotification } from "@/lib/notifications/actions";
import type { NotificationKind } from "@/lib/notifications/format";
import { cn } from "@/lib/utils";

const KIND: Record<NotificationKind, { icon: LucideIcon; box: string }> = {
  created: { icon: CalendarPlus, box: "bg-brand-subtle text-primary" },
  "new-request": { icon: Inbox, box: "bg-warning/10 text-warning" },
  approved: { icon: CheckCircle2, box: "bg-success/10 text-success" },
  rejected: { icon: XCircle, box: "bg-danger/10 text-danger" },
  cancelled: { icon: XCircle, box: "bg-neutral/10 text-neutral" },
  other: { icon: Bell, box: "bg-muted text-muted-foreground" },
};

export type NotificationView = {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  reservationId: string | null;
  kind: NotificationKind;
  relativeTime: string;
  absoluteTime: string;
};

/**
 * One inbox row. Clicking it marks it read and opens the related reservation
 * (server action redirects by role); the check button only marks it read.
 */
export function NotificationItem({ notification: n }: { notification: NotificationView }) {
  const [opening, startOpen] = useTransition();
  const [marking, startMark] = useTransition();
  const { icon: Icon, box } = KIND[n.kind];

  function open() {
    startOpen(async () => {
      await openNotification(n.id, n.reservationId);
    });
  }

  function markRead() {
    startMark(async () => {
      const result = await markNotificationRead(n.id);
      if (!result.ok) toast.error(result.message);
    });
  }

  const body = (
    <>
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", box)}>
        {opening ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Icon className="size-5" aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1 space-y-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className={cn("text-foreground", n.isRead ? "font-medium" : "font-semibold")}>{n.title}</span>
          {!n.isRead ? <span className="sr-only">(belum dibaca)</span> : null}
        </span>
        <span className="block text-body-sm text-muted-foreground">{n.message}</span>
        <time className="block text-xs text-muted-foreground" title={n.absoluteTime}>
          {n.relativeTime}
        </time>
      </span>
    </>
  );

  return (
    <li
      className={cn("flex items-start gap-2 p-2 sm:p-3", !n.isRead && "bg-brand-subtle/40")}
      data-testid="notification-item"
      data-read={n.isRead ? "true" : "false"}
    >
      {!n.isRead ? (
        <span className="mt-5 size-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
      ) : (
        <span className="mt-5 size-2 shrink-0" aria-hidden="true" />
      )}
      {n.reservationId ? (
        <button
          type="button"
          onClick={open}
          disabled={opening}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-lg p-2 text-left transition-colors outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label={`${n.title}. ${n.message}. Buka detail reservasi`}
        >
          {body}
          <ChevronRight className="mt-3 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-start gap-3 p-2">{body}</div>
      )}
      {!n.isRead ? (
        <Button
          variant="ghost"
          size="icon"
          className="mt-1 shrink-0"
          onClick={markRead}
          disabled={marking}
          aria-label={`Tandai "${n.title}" sudah dibaca`}
          title="Tandai sudah dibaca"
        >
          {marking ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
        </Button>
      ) : null}
    </li>
  );
}

export function MarkAllReadButton({ disabled }: { disabled: boolean }) {
  const [pending, startTransition] = useTransition();
  function run() {
    startTransition(async () => {
      const result = await markAllNotificationsRead();
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }
  return (
    <Button variant="outline" onClick={run} disabled={disabled || pending}>
      {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <CheckCheck data-icon="inline-start" />}
      Tandai semua dibaca
    </Button>
  );
}
