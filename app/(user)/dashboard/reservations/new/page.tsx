import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ReservationForm } from "@/components/reservations/reservation-form";
import { PageHeader } from "@/components/shared/page-header";
import { jakartaNow } from "@/lib/reservations/format";
import { listBookableFacilities } from "@/lib/reservations/queries";

export const metadata: Metadata = { title: "Buat Reservasi" };

export default async function NewReservationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { facility } = await searchParams;
  const facilities = await listBookableFacilities();
  const requested = typeof facility === "string" ? facility : undefined;
  const initialFacilityId = facilities.some((item) => item.id === requested) ? requested : undefined;

  return (
    <div className="space-y-8">
      <Link
        href="/dashboard/reservations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke Reservasi Saya
      </Link>
      <PageHeader
        eyebrow="Formulir Pengajuan Fasilitas"
        title="Buat Reservasi"
        description="Lengkapi detail penggunaan ruangan. Kolom bertanda * wajib diisi."
      />
      <ReservationForm facilities={facilities} initialFacilityId={initialFacilityId} today={jakartaNow().date} />
    </div>
  );
}
