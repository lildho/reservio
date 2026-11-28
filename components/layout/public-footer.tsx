import Link from "next/link";
import { Logo } from "@/components/brand/logo";

const FOOTER_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/facilities", label: "Jelajahi Fasilitas" },
  { href: "/#cara-kerja", label: "Cara Kerja" },
];

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-3">
            <Logo size="sm" />
            <p className="max-w-xs text-body-sm text-muted-foreground">
              Sistem manajemen dan reservasi ruangan kampus &amp; kantor terpadu.
            </p>
          </div>
          <nav aria-label="Tautan footer">
            <ul className="flex flex-wrap gap-x-8 gap-y-2">
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-muted-foreground hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>© Reservio. Proyek UAS — demo lokal.</p>
          <p className="flex items-center gap-2">
            <span aria-hidden="true" className="size-2 rounded-full bg-success" />
            Zona waktu: Asia/Jakarta (WIB)
          </p>
        </div>
      </div>
    </footer>
  );
}
