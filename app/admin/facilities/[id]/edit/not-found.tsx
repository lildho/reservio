import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function AdminFacilityNotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="Fasilitas tidak ditemukan"
      description="Fasilitas mungkin sudah dihapus atau tautannya tidak valid."
      action={
        <Button asChild>
          <Link href="/admin/facilities">Kembali ke Kelola Fasilitas</Link>
        </Button>
      }
    />
  );
}
