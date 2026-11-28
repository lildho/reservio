"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Ban, CheckCircle2, Loader2, MoreVertical, Pencil, Trash2 } from "lucide-react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteFacility, setFacilityStatus } from "@/lib/facilities/actions";

type Target = { id: string; name: string };

/** Confirmation dialog shared by the list menu and the edit danger zone. */
export function DeleteFacilityDialog({
  facility,
  open,
  onOpenChange,
  redirectToList,
}: {
  facility: Target;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  redirectToList?: boolean;
}) {
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await deleteFacility(facility.id, redirectToList ? "list" : undefined);
      if (result.ok) {
        toast.success(result.message);
        onOpenChange(false);
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus fasilitas?</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="font-medium text-foreground">{facility.name}</span> akan dihapus permanen. Tindakan ini
            tidak dapat dibatalkan. Fasilitas yang memiliki riwayat reservasi tidak dapat dihapus; nonaktifkan saja.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Batal</AlertDialogCancel>
          <Button variant="destructive" onClick={confirm} disabled={pending} aria-disabled={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Trash2 data-icon="inline-start" />}
            {pending ? "Menghapus..." : "Ya, Hapus Fasilitas"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function FacilityRowActions({ facility }: { facility: Target & { status: string } }) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const nextStatus = facility.status === "active" ? "inactive" : "active";

  function toggleStatus() {
    startTransition(async () => {
      const result = await setFacilityStatus(facility.id, nextStatus);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Button asChild variant="ghost" size="sm">
        <Link href={`/admin/facilities/${facility.id}/edit`}>
          <Pencil data-icon="inline-start" />
          Edit
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Aksi lain untuk ${facility.name}`} disabled={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <MoreVertical />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onSelect={toggleStatus}>
            {nextStatus === "inactive" ? <Ban /> : <CheckCircle2 />}
            {nextStatus === "inactive" ? "Nonaktifkan" : "Aktifkan"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
            <Trash2 />
            Hapus
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteFacilityDialog facility={facility} open={deleteOpen} onOpenChange={setDeleteOpen} />
    </div>
  );
}

export function FacilityDangerZone({ facility, reservationCount }: { facility: Target; reservationCount: number }) {
  const [open, setOpen] = useState(false);
  const locked = reservationCount > 0;
  return (
    <section className="rounded-xl border border-danger/30 bg-card p-5 shadow-card sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-headline-sm text-danger">Hapus Fasilitas Ini</h2>
          <p className="mt-1 max-w-xl text-body-sm text-muted-foreground">
            {locked
              ? `Fasilitas memiliki ${reservationCount} riwayat reservasi sehingga tidak dapat dihapus. Ubah status menjadi Tidak Aktif untuk menghentikan reservasi baru.`
              : "Menghapus fasilitas secara permanen. Hanya fasilitas tanpa riwayat reservasi yang dapat dihapus."}
          </p>
        </div>
        <Button variant="destructive" onClick={() => setOpen(true)} disabled={locked} className="shrink-0">
          <Trash2 data-icon="inline-start" />
          Hapus Fasilitas
        </Button>
      </div>
      <DeleteFacilityDialog facility={facility} open={open} onOpenChange={setOpen} redirectToList />
    </section>
  );
}
