import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  DoorOpen,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Suspense } from "react";
import { FacilityCard } from "@/components/facilities/facility-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { listFeaturedFacilities } from "@/lib/facilities/queries";

const VALUE_PROPS = [
  {
    icon: CalendarClock,
    title: "Jadwal lebih teratur",
    description:
      "Cegah tumpang tindih pemakaian ruang rapat, kelas, atau laboratorium dengan pengecekan jadwal yang jelas.",
  },
  {
    icon: Info,
    title: "Informasi terpusat",
    description:
      "Lokasi, kapasitas, dan deskripsi fasilitas tersaji dalam satu katalog yang mudah dijelajahi.",
  },
  {
    icon: CheckCircle2,
    title: "Persetujuan lebih jelas",
    description:
      "Pantau status pengajuan dari menunggu persetujuan hingga keputusan admin melalui notifikasi di aplikasi.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Pilih ruangan",
    description: "Cari ruang rapat, kelas, atau laboratorium sesuai kebutuhan dan kapasitas.",
  },
  {
    step: "02",
    title: "Tentukan jadwal",
    description: "Pilih tanggal dan rentang jam. Sistem menolak jadwal yang bentrok.",
  },
  {
    step: "03",
    title: "Tunggu persetujuan",
    description: "Admin meninjau permintaan Anda dan keputusannya tampil di dashboard.",
  },
];

async function FeaturedFacilities() {
  const facilities = await listFeaturedFacilities(3);
  if (facilities.length === 0) {
    return (
      <EmptyState
        icon={DoorOpen}
        title="Belum ada fasilitas tersedia"
        description="Fasilitas aktif akan tampil di sini setelah ditambahkan oleh admin."
      />
    );
  }
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {facilities.map((facility) => (
        <li key={facility.id} className="flex">
          <FacilityCard facility={facility} />
        </li>
      ))}
    </ul>
  );
}

function FeaturedSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-90 rounded-xl" />
      ))}
    </div>
  );
}

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-4xl px-4 pt-16 pb-14 text-center sm:px-8 sm:pt-24">
        <h1 className="text-headline-lg sm:text-[2.75rem] sm:leading-[3.25rem] font-semibold tracking-[-0.02em] text-foreground">
          Temukan ruang yang tepat. Pesan tanpa bentrok.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
          Reservio memudahkan pencarian fasilitas kampus dan kantor, pengecekan jadwal
          ketersediaan, serta pengajuan reservasi ruangan secara terpusat dan transparan.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/facilities">
              Jelajahi Fasilitas
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="#cara-kerja">Cara Kerja</Link>
          </Button>
        </div>
      </section>

      {/* Value props */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-8 md:grid-cols-3">
          {VALUE_PROPS.map(({ icon: Icon, title, description }) => (
            <div key={title} className="space-y-3">
              <span className="flex size-10 items-center justify-center rounded-lg bg-brand-subtle text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="text-headline-sm text-foreground">{title}</h2>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="cara-kerja" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-8 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-headline-md sm:text-headline-lg text-foreground">
              Tiga langkah mudah reservasi ruangan
            </h2>
            <p className="mt-3 text-muted-foreground">
              Alur pengajuan dirancang sederhana untuk peminjam fasilitas dan admin pengelola.
            </p>
          </div>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.step} className="rounded-xl border border-border bg-card p-6 shadow-card">
                <span className="inline-flex rounded-full bg-brand-subtle px-2.5 py-1 text-label-sm text-primary uppercase">
                  Langkah {s.step}
                </span>
                <h3 className="mt-4 text-headline-sm text-foreground">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Featured facilities (active rows from the database) */}
      <section className="border-t border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-headline-md text-foreground">Fasilitas pilihan untuk kegiatan Anda</h2>
              <p className="mt-2 text-muted-foreground">
                Beberapa ruangan aktif yang dapat Anda reservasi.
              </p>
            </div>
            <Link href="/facilities" className="text-sm font-medium text-primary hover:underline">
              Lihat seluruh katalog →
            </Link>
          </div>
          <Suspense fallback={<FeaturedSkeleton />}>
            <FeaturedFacilities />
          </Suspense>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-8">
        <div className="rounded-xl border border-border bg-card px-6 py-12 text-center shadow-card">
          <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-brand-subtle text-primary">
            <DoorOpen className="size-6" aria-hidden="true" />
          </span>
          <h2 className="text-headline-md text-foreground">
            Mulai dengan memilih ruangan yang Anda butuhkan
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Ketersediaan jadwal ditampilkan secara transparan untuk seluruh pengguna.
          </p>
          <Button asChild size="lg" className="mt-6">
            <Link href="/facilities">
              <CalendarCheck data-icon="inline-start" />
              Lihat Semua Fasilitas
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
