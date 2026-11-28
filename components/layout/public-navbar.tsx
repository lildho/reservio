import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  PublicMobileMenu,
  PublicNavLinks,
  PublicNavLinksStatic,
} from "@/components/layout/public-nav-links";
import { homeForRole } from "@/lib/auth/redirects";
import { getOptionalProfile } from "@/lib/auth/session";

function DesktopActions({ dashboardHref }: { dashboardHref: string | null }) {
  return dashboardHref ? (
    <Button asChild>
      <Link href={dashboardHref}>Buka Dashboard</Link>
    </Button>
  ) : (
    <>
      <Button asChild variant="ghost">
        <Link href="/login">Masuk</Link>
      </Button>
      <Button asChild>
        <Link href="/facilities">Jelajahi Ruangan</Link>
      </Button>
    </>
  );
}

/** Reads the session at request time; the static fallback is the signed-out variant. */
async function SessionAwareActions({ variant }: { variant: "desktop" | "mobile" }) {
  const profile = await getOptionalProfile();
  const dashboardHref = profile ? homeForRole(profile.role) : null;
  return variant === "desktop" ? (
    <DesktopActions dashboardHref={dashboardHref} />
  ) : (
    <PublicMobileMenu dashboardHref={dashboardHref} />
  );
}

/**
 * Public top navigation (landing, katalog, detail fasilitas mockups). Signed-in
 * visitors get the logged-in variant (decision D5): "Buka Dashboard" replaces
 * "Masuk". The session read streams in behind Suspense.
 */
export function PublicNavbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-4 sm:px-8">
        <Logo />
        <nav aria-label="Navigasi utama" className="hidden md:block">
          <Suspense fallback={<PublicNavLinksStatic />}>
            <PublicNavLinks />
          </Suspense>
        </nav>
        <div className="ml-auto hidden items-center gap-3 md:flex">
          <Suspense fallback={<DesktopActions dashboardHref={null} />}>
            <SessionAwareActions variant="desktop" />
          </Suspense>
        </div>
        <div className="ml-auto md:hidden">
          <Suspense fallback={<PublicMobileMenu dashboardHref={null} />}>
            <SessionAwareActions variant="mobile" />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
