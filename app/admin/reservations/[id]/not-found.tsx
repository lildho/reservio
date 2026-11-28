import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function AdminReservationNotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="Reservasi tidak ditemukan"
      description="Tautan reservasi tidak valid atau data sudah tidak tersedia."
      action={
        <Button asChild>
          <Link href="/admin/reservations">Kembali ke Reservasi</Link>
        </Button>
      }
    />
  );
}
