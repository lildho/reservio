import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function ReservationNotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="Reservasi tidak ditemukan"
      description="Reservasi tidak ada atau bukan milik akun Anda."
      action={
        <Button asChild>
          <Link href="/dashboard/reservations">Kembali ke Reservasi Saya</Link>
        </Button>
      }
    />
  );
}
