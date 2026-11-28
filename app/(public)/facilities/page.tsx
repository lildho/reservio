import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Building2, Search, SearchX } from "lucide-react";
import { FacilityCard } from "@/components/facilities/facility-card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PaginationNav } from "@/components/shared/pagination-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { listCatalogFacilities, parseListParams } from "@/lib/facilities/queries";

export const metadata: Metadata = { title: "Jelajahi Fasilitas" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function SearchBar({ q }: { q?: string }) {
  return (
    <form role="search" action="/facilities" className="flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Cari nama ruangan atau lokasi"
          aria-label="Cari fasilitas"
          className="pl-10"
          maxLength={80}
        />
      </div>
      <Button type="submit" size="lg">
        Cari
      </Button>
    </form>
  );
}

async function Catalog({ searchParams }: { searchParams: SearchParams }) {
  const { q, page } = parseListParams(await searchParams);
  const result = await listCatalogFacilities({ q, page });

  return (
    <div className="space-y-6">
      <SearchBar q={q} />
      {result.rows.length === 0 ? (
        q || page > 1 ? (
          <EmptyState
            icon={SearchX}
            title="Fasilitas tidak ditemukan"
            description={`Tidak ada fasilitas aktif yang cocok dengan “${q}”. Coba kata kunci lain.`}
            action={
              <Button asChild variant="outline">
                <Link href="/facilities">Tampilkan semua fasilitas</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Building2}
            title="Belum ada fasilitas tersedia"
            description="Fasilitas aktif akan tampil di sini setelah ditambahkan oleh admin."
          />
        )
      ) : (
        <>
          <p className="text-body-sm text-muted-foreground" aria-live="polite">
            {q ? `${result.total} fasilitas cocok dengan “${q}”` : `${result.total} fasilitas aktif`}
          </p>
          <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {result.rows.map((facility) => (
              <li key={facility.id} className="flex">
                <FacilityCard facility={facility} />
              </li>
            ))}
          </ul>
          {result.pageCount > 1 ? (
            <PaginationNav
              basePath="/facilities"
              params={{ q }}
              page={result.page}
              pageCount={result.pageCount}
              total={result.total}
              pageSize={result.pageSize}
              itemLabel="fasilitas"
            />
          ) : null}
        </>
      )}
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat fasilitas">
      <Skeleton className="h-11 rounded-lg" />
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-90 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function FacilitiesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Beranda</Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">Fasilitas</span>
      </nav>
      <PageHeader
        title="Jelajahi Fasilitas"
        description="Temukan ruangan yang sesuai dengan kebutuhan kegiatan Anda."
      />
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
