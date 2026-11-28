import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FacilityForm } from "@/components/facilities/facility-form";
import { PageHeader } from "@/components/shared/page-header";
import { createFacility } from "@/lib/facilities/actions";

export const metadata: Metadata = { title: "Tambah Fasilitas" };

export default function NewFacilityPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <Link
        href="/admin/facilities"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke Kelola Fasilitas
      </Link>
      <PageHeader
        title="Tambah Fasilitas"
        description="Masukkan informasi ruangan baru yang akan didaftarkan. Kolom bertanda * wajib diisi."
      />
      <FacilityForm action={createFacility} submitLabel="Simpan Fasilitas" />
    </div>
  );
}
