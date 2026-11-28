import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function FacilityNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
      <EmptyState
        icon={SearchX}
        title="Fasilitas tidak ditemukan"
        description="Fasilitas ini tidak tersedia, sudah dinonaktifkan, atau tautannya tidak valid."
        action={
          <Button asChild>
            <Link href="/facilities">Kembali ke katalog</Link>
          </Button>
        }
      />
    </div>
  );
}
