import Image from "next/image";
import { cn } from "@/lib/utils";
import { facilityImageSrc } from "@/lib/facilities/images";

/**
 * Facility photo. Uses the admin-uploaded photo when present, otherwise a
 * local illustration matching the facility type (by name).
 */
export function FacilityImage({
  src,
  alt,
  sizes,
  className,
  priority,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-brand-subtle", className)}>
      <Image
        src={facilityImageSrc(src, alt)}
        alt={alt}
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        priority={priority}
      />
    </div>
  );
}
