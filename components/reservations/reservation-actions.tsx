"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cancelReservation, reviewReservation } from "@/lib/reservations/actions";
import { ADMIN_NOTE_MAX } from "@/lib/validations/reservation";

/** Pemilik membatalkan reservasi pending (dengan konfirmasi). */
export function CancelReservationButton({ id, code }: { id: string; code: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await cancelReservation(id);
      if (result.ok) {
        toast.success(result.message);
        setOpen(false);
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        <XCircle data-icon="inline-start" />
        Batalkan Reservasi
      </Button>
      <AlertDialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Batalkan reservasi?</AlertDialogTitle>
            <AlertDialogDescription>
              Permintaan <span className="font-medium text-foreground">{code}</span> akan dibatalkan dan slot jadwal
              dilepas. Tindakan ini tidak dapat diurungkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Kembali</AlertDialogCancel>
            <Button variant="destructive" onClick={confirm} disabled={pending} aria-disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              {pending ? "Membatalkan..." : "Ya, Batalkan Reservasi"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

type Decision = "approved" | "rejected";

/** Panel keputusan admin: catatan opsional + approve/reject dengan konfirmasi. */
export function ReviewPanel({
  id,
  summary,
  facilityActive,
}: {
  id: string;
  summary: React.ReactNode;
  facilityActive: boolean;
}) {
  const [note, setNote] = useState("");
  const [decision, setDecision] = useState<Decision | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm() {
    if (!decision) return;
    startTransition(async () => {
      const result = await reviewReservation(id, decision, note);
      if (result.ok) {
        toast.success(result.message);
        setDecision(null);
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="admin-note">
            Catatan Admin <span className="font-normal text-muted-foreground">(opsional)</span>
          </Label>
          <span className="text-body-sm text-muted-foreground tabular-nums">
            {note.length} / {ADMIN_NOTE_MAX}
          </span>
        </div>
        <Textarea
          id="admin-note"
          rows={3}
          maxLength={ADMIN_NOTE_MAX}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Catatan akan dikirim ke pemohon melalui notifikasi."
          disabled={pending}
        />
      </div>
      {!facilityActive ? (
        <p className="rounded-lg bg-warning/10 p-3 text-body-sm text-warning">
          Fasilitas sedang tidak aktif sehingga reservasi tidak dapat disetujui. Anda tetap dapat menolaknya.
        </p>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-2">
        <Button onClick={() => setDecision("approved")} disabled={pending || !facilityActive}>
          <CheckCircle2 data-icon="inline-start" />
          Setujui
        </Button>
        <Button variant="destructive" onClick={() => setDecision("rejected")} disabled={pending}>
          <XCircle data-icon="inline-start" />
          Tolak
        </Button>
      </div>

      <AlertDialog open={decision !== null} onOpenChange={(next) => !pending && !next && setDecision(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {decision === "approved" ? "Setujui reservasi?" : "Tolak reservasi?"}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <div>{summary}</div>
                <p>
                  Catatan admin: <span className="text-foreground">{note.trim() || "—"}</span>
                </p>
                <p>Keputusan bersifat final dan pemohon akan menerima notifikasi.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Batal</AlertDialogCancel>
            <Button
              variant={decision === "approved" ? "default" : "destructive"}
              onClick={confirm}
              disabled={pending}
              aria-disabled={pending}
            >
              {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              {pending ? "Memproses..." : decision === "approved" ? "Ya, Setujui" : "Ya, Tolak"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
