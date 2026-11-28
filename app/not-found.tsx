import Link from "next/link";
import { SearchX } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="konten" className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-app px-4 text-center">
      <Logo />
      <div className="max-w-md space-y-4">
        <span className="mx-auto flex size-14 items-center justify-center rounded-xl bg-brand-subtle text-primary">
          <SearchX className="size-6" aria-hidden="true" />
        </span>
        <h1 className="text-headline-lg-mobile sm:text-headline-lg text-foreground">
          Halaman tidak ditemukan
        </h1>
        <p className="text-muted-foreground">
          Halaman yang Anda cari tidak tersedia atau Anda tidak memiliki akses ke halaman tersebut.
        </p>
      </div>
      <Button asChild>
        <Link href="/">Kembali ke beranda</Link>
      </Button>
    </main>
  );
}
