import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Reservio brand mark — path data copied from design/reservio-mark.svg.
 * Rendered inline so it inherits sizing and needs no network request.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      <path
        d="M8 33V17.5C8 10.044 13.82 4 21 4s13 6.044 13 13.5V33"
        stroke="#2563EB"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M14 33V19.5C14 15.91 16.91 13 20.5 13S27 15.91 27 19.5V33"
        stroke="#2563EB"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path d="M21 25.5v.1" stroke="#2563EB" strokeWidth="3.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Horizontal lockup matching design/reservio-logo.svg: mark + lowercase
 * "reservio" wordmark (weight 650, tracking -0.9px at 24px). The wordmark is
 * real text set in Inter so it always uses the app font. Do not render a
 * second "Reservio" label next to it (decision D5).
 */
export function Logo({
  href = "/",
  className,
  size = "md",
}: {
  href?: string | null;
  className?: string;
  size?: "sm" | "md";
}) {
  const content = (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className={size === "sm" ? "size-7" : "size-8"} />
      <span
        className={cn(
          "font-[650] tracking-[-0.0375em] text-foreground",
          size === "sm" ? "text-xl" : "text-2xl",
        )}
      >
        reservio
      </span>
    </span>
  );

  if (href === null) return content;

  return (
    <Link href={href} aria-label="Reservio — beranda" className="rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 outline-none">
      {content}
    </Link>
  );
}
