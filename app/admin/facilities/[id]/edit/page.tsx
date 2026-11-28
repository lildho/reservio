import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { FacilityDangerZone } from "@/components/facilities/facility-admin-actions";
import { FacilityForm } from "@/components/facilities/facility-form";
import { PageHeader } from "@/components/shared/page-header";
import { FacilityStatusBadge } from "@/components/shared/status-badge";
import { updateFacility } from "@/lib/facilities/actions";
import { countFacilityReservations, getFacility } from "@/lib/facilities/queries";
import { isFacilityStatus } from "@/lib/reservation-status";

export const metadata: Metadata = { title: "Edit Fasilitas" };

const UPDATED_AT = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export default async function EditFacilityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const facility = await getFacility(id);
  if (!facility) notFound();
  const reservationCount = await countFacilityReservations(facility.id);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/admin/facilities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali ke Kelola Fasilitas
        </Link>
        <p className="text-body-sm text-muted-foreground">
          Terakhir diubah: {UPDATED_AT.format(new Date(facility.updated_at))} WIB
        </p>
      </div>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            Edit Fasilitas
            {isFacilityStatus(facility.status) ? <FacilityStatusBadge status={facility.status} /> : null}
          </span>
        }
        description={`Perbarui informasi dan status ketersediaan ${facility.name}.`}
      />
      <FacilityForm
        key={facility.updated_at}
        action={updateFacility.bind(null, facility.id)}
        facility={facility}
        submitLabel="Simpan Perubahan"
      />
      <FacilityDangerZone facility={{ id: facility.id, name: facility.name }} reservationCount={reservationCount} />
    </div>
  );
}
