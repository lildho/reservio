import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/brand/logo";

/** Auth pages (masuk / daftar akun mockups): slim top bar + centered split card. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-app">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Logo />
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Kembali ke beranda</span>
          </Link>
        </div>
      </header>
      <main id="konten" className="flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
        {children}
      </main>
      <footer className="py-6 text-center text-xs text-muted-foreground">
        © Reservio. Sistem manajemen &amp; reservasi fasilitas terpadu.
      </footer>
    </div>
  );
}
