import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Building2, CheckCircle2, MapPin, PauseCircle, Plus, Search, SearchX, Users } from "lucide-react";
import { FacilityRowActions } from "@/components/facilities/facility-admin-actions";
import { FacilityImage } from "@/components/facilities/facility-thumb";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PaginationNav } from "@/components/shared/pagination-nav";
import { StatCard } from "@/components/shared/stat-card";
import { FacilityStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getFacilityStats, listAdminFacilities, parseListParams } from "@/lib/facilities/queries";
import { isFacilityStatus } from "@/lib/reservation-status";

export const metadata: Metadata = { title: "Kelola Fasilitas" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Stats() {
  const stats = await getFacilityStats();
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Total Fasilitas" value={stats.total} hint="Ruangan terdaftar" icon={Building2} />
      <StatCard label="Fasilitas Aktif" value={stats.active} hint="Tampil di katalog" icon={CheckCircle2} tone="success" />
      <StatCard
        label="Fasilitas Nonaktif"
        value={stats.inactive}
        hint="Tidak menerima reservasi baru"
        icon={PauseCircle}
        tone="neutral"
      />
      <StatCard label="Rata-rata Kapasitas" value={stats.averageCapacity} hint="Orang per ruangan" icon={Users} />
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-36 rounded-xl" />
      ))}
    </div>
  );
}

function Filters({ q, status }: { q: string; status: string }) {
  return (
    <form
      role="search"
      action="/admin/facilities"
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-card md:flex-row md:items-center"
    >
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Cari nama atau lokasi fasilitas"
          aria-label="Cari fasilitas"
          className="pl-10"
          maxLength={80}
        />
      </div>
      <select
        name="status"
        defaultValue={status}
        aria-label="Filter status"
        className="h-11 rounded-lg border border-input bg-card px-3.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:w-48"
      >
        <option value="">Semua Status</option>
        <option value="active">Aktif</option>
        <option value="inactive">Tidak Aktif</option>
      </select>
      <div className="flex gap-2">
        <Button type="submit" variant="outline" className="h-11 flex-1 md:flex-none">
          Terapkan
        </Button>
        {q || status ? (
          <Button asChild variant="ghost" className="h-11">
            <Link href="/admin/facilities">Reset</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}

async function FacilityTable({ searchParams }: { searchParams: SearchParams }) {
  const { q, status, page } = parseListParams(await searchParams);
  const result = await listAdminFacilities({ q, status, page });
  const filtered = Boolean(q || status);

  return (
    <div className="space-y-4">
      <Filters q={q} status={status} />
      {result.rows.length === 0 ? (
        filtered || page > 1 ? (
          <EmptyState
            icon={SearchX}
            title="Fasilitas tidak ditemukan"
            description="Tidak ada fasilitas yang cocok dengan pencarian atau filter. Ubah kata kunci atau reset filter."
            action={
              <Button asChild variant="outline">
                <Link href="/admin/facilities">Reset filter</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Building2}
            title="Belum ada fasilitas"
            description="Tambahkan ruangan pertama agar pengguna dapat menjelajahi katalog dan mengajukan reservasi."
            action={
              <Button asChild>
                <Link href="/admin/facilities/new">
                  <Plus data-icon="inline-start" />
                  Tambah Fasilitas
                </Link>
              </Button>
            }
          />
        )
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
            {/* Desktop table */}
            <table className="hidden w-full text-left text-sm md:table">
              <thead className="border-b border-border bg-muted/40 text-label-sm text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-6 py-3">Fasilitas</th>
                  <th scope="col" className="px-6 py-3">Lokasi</th>
                  <th scope="col" className="px-6 py-3">Kapasitas</th>
                  <th scope="col" className="px-6 py-3">Status</th>
                  <th scope="col" className="px-6 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.rows.map((facility) => (
                  <tr key={facility.id} className="hover:bg-muted/30">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <FacilityImage
                          src={facility.image_url}
                          alt={facility.name}
                          sizes="48px"
                          className="size-12 shrink-0 rounded-lg"
                        />
                        <span className="font-semibold text-foreground">{facility.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="size-4 shrink-0" aria-hidden="true" />
                        {facility.location}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-foreground">{facility.capacity} Orang</td>
                    <td className="px-6 py-4">
                      {isFacilityStatus(facility.status) ? <FacilityStatusBadge status={facility.status} /> : null}
                    </td>
                    <td className="px-6 py-4">
                      <FacilityRowActions facility={facility} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* Mobile cards */}
            <ul className="divide-y divide-border md:hidden">
              {result.rows.map((facility) => (
                <li key={facility.id} className="flex gap-3 p-4">
                  <FacilityImage
                    src={facility.image_url}
                    alt={facility.name}
                    sizes="56px"
                    className="size-14 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-foreground">{facility.name}</p>
                      {isFacilityStatus(facility.status) ? <FacilityStatusBadge status={facility.status} /> : null}
                    </div>
                    <p className="text-body-sm text-muted-foreground">{facility.location}</p>
                    <p className="text-body-sm text-muted-foreground">{facility.capacity} Orang</p>
                    <FacilityRowActions facility={facility} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <PaginationNav
            basePath="/admin/facilities"
            params={{ q, status }}
            page={result.page}
            pageCount={result.pageCount}
            total={result.total}
            pageSize={result.pageSize}
            itemLabel="fasilitas"
          />
        </>
      )}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-19 rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}

export default function AdminFacilitiesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Panel Kelola Sistem · Manajemen Fasilitas"
        title="Kelola Fasilitas"
        description="Atur informasi ruangan yang tersedia untuk reservasi."
        actions={
          <Button asChild>
            <Link href="/admin/facilities/new">
              <Plus data-icon="inline-start" />
              Tambah Fasilitas
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<StatsSkeleton />}>
        <Stats />
      </Suspense>
      <Suspense fallback={<TableSkeleton />}>
        <FacilityTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
