import Link from "next/link";
import { ArrowRight, MapPin, Users } from "lucide-react";
import { FacilityImage } from "@/components/facilities/facility-thumb";
import { ToneBadge } from "@/components/shared/status-badge";
import type { Facility } from "@/types/models";

/** Catalog card (jelajahi fasilitas mockup). Only active facilities are listed. */
export function FacilityCard({ facility }: { facility: Facility }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card card-hover hover:border-primary/30">
      <div className="relative">
        <FacilityImage
          src={facility.image_url}
          alt={facility.name}
          sizes="(min-width: 1280px) 384px, (min-width: 640px) 50vw, 100vw"
          className="aspect-video"
        />
        <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-card/95 px-2.5 py-1 text-xs font-semibold text-foreground shadow-card">
          <Users className="size-3.5" aria-hidden="true" />
          {facility.capacity} Orang
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{facility.location}</span>
        </p>
        <h3 className="text-headline-sm text-foreground">
          <Link href={`/facilities/${facility.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {facility.name}
          </Link>
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {facility.description ?? "Belum ada deskripsi untuk fasilitas ini."}
        </p>
        <div className="mt-auto flex items-center justify-between border-t border-border pt-4">
          <ToneBadge tone="success">Tersedia</ToneBadge>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
            Lihat Detail
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}
