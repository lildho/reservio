import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, BadgeCheck, CalendarClock, ChevronRight, LogIn, MapPin, Pencil, Users } from "lucide-react";
import { FacilityImage } from "@/components/facilities/facility-thumb";
import { InfoCallout } from "@/components/shared/info-callout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getOptionalProfile } from "@/lib/auth/session";
import { getActiveFacility } from "@/lib/facilities/queries";

export const metadata: Metadata = { title: "Detail Fasilitas" };

type Params = Promise<{ id: string }>;

async function ReservationCta({ facilityId }: { facilityId: string }) {
  const profile = await getOptionalProfile();
  const target = `/dashboard/reservations/new?facility=${facilityId}`;

  if (profile?.role === "admin") {
    return (
      <div className="space-y-4">
        <InfoCallout tone="info">Akun admin mengelola fasilitas dan meninjau reservasi, bukan mengajukannya.</InfoCallout>
        <Button asChild variant="outline" className="w-full">
          <Link href={`/admin/facilities/${facilityId}/edit`}>
            <Pencil data-icon="inline-start" />
            Edit Fasilitas
          </Link>
        </Button>
      </div>
    );
  }

  if (profile) {
    return (
      <Button asChild size="lg" className="w-full">
        <Link href={target}>
          Ajukan Reservasi
          <ArrowRight data-icon="inline-end" />
        </Link>
      </Button>
    );
  }

  return (
    <div className="space-y-3">
      <Button asChild size="lg" className="w-full">
        <Link href={`/login?next=${encodeURIComponent(target)}`}>
          <LogIn data-icon="inline-start" />
          Masuk untuk Mengajukan
        </Link>
      </Button>
      <p className="text-center text-body-sm text-muted-foreground">
        Anda perlu masuk terlebih dahulu untuk mengajukan reservasi.{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Daftar akun
        </Link>
      </p>
    </div>
  );
}

async function FacilityDetail({ params }: { params: Params }) {
  const { id } = await params;
  const facility = await getActiveFacility(id);
  if (!facility) notFound();

  return (
    <>
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
        <Link href="/" className="hidden hover:text-foreground sm:inline">Beranda</Link>
        <ChevronRight className="hidden size-4 shrink-0 sm:block" aria-hidden="true" />
        <Link href="/facilities" className="hover:text-foreground">Fasilitas</Link>
        <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
        <span className="truncate text-foreground" aria-current="page">{facility.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="space-y-8">
          <FacilityImage
            src={facility.image_url}
            alt={facility.name}
            sizes="(min-width: 1024px) 760px, 100vw"
            className="aspect-video rounded-xl border border-border"
            priority
          />
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-headline-lg-mobile sm:text-headline-lg text-foreground">{facility.name}</h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                <BadgeCheck className="size-3.5" aria-hidden="true" />
                Tersedia untuk Reservasi
              </span>
            </div>
            <p className="max-w-3xl whitespace-pre-line text-base text-muted-foreground">
              {facility.description ?? "Belum ada deskripsi untuk fasilitas ini."}
            </p>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-5 shadow-card">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-primary">
                <MapPin className="size-5" aria-hidden="true" />
              </span>
              <div>
                <dt className="text-label-sm text-muted-foreground uppercase">Lokasi</dt>
                <dd className="mt-1 font-semibold text-foreground">{facility.location}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-5 shadow-card">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-primary">
                <Users className="size-5" aria-hidden="true" />
              </span>
              <div>
                <dt className="text-label-sm text-muted-foreground uppercase">Kapasitas</dt>
                <dd className="mt-1 font-semibold text-foreground">{facility.capacity} orang</dd>
              </div>
            </div>
          </dl>
        </div>

        <aside className="rounded-xl border border-border bg-card p-6 shadow-card lg:sticky lg:top-24">
          <div className="mb-5 flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-primary">
              <CalendarClock className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-headline-sm text-foreground">Ajukan Reservasi</h2>
              <p className="text-body-sm text-muted-foreground">
                Pilih tanggal dan rentang waktu pada formulir reservasi. Jadwal yang bentrok akan ditolak sistem.
              </p>
            </div>
          </div>
          <p className="mb-5 rounded-lg bg-muted/50 p-3 text-body-sm text-muted-foreground">
            Slot waktu terkunci untuk reservasi berstatus Menunggu Persetujuan dan Disetujui. Waktu mengikuti
            Asia/Jakarta (WIB).
          </p>
          <Suspense fallback={<Skeleton className="h-11 w-full rounded-lg" />}>
            <ReservationCta facilityId={facility.id} />
          </Suspense>
        </aside>
      </div>
    </>
  );
}

function DetailSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]" aria-busy="true" aria-label="Memuat detail fasilitas">
      <div className="space-y-6">
        <Skeleton className="aspect-video rounded-xl" />
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-20" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

export default function FacilityDetailPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-8">
      <Suspense fallback={<DetailSkeleton />}>
        <FacilityDetail params={params} />
      </Suspense>
    </div>
  );
}
