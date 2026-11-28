"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Route error boundary. Never shows internal error details to the user
 * (docs/system-design.md §10); the digest only helps match server logs.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="konten" className="flex min-h-[60dvh] flex-col items-center justify-center gap-6 px-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-xl bg-danger/10 text-danger">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </span>
      <div className="max-w-md space-y-3">
        <h1 className="text-headline-md text-foreground">Terjadi kesalahan</h1>
        <p className="text-muted-foreground">
          Maaf, halaman tidak dapat dimuat saat ini. Silakan coba lagi beberapa saat lagi.
        </p>
        {error.digest ? (
          <p className="text-xs text-muted-foreground">Kode referensi: {error.digest}</p>
        ) : null}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={() => reset()}>Coba lagi</Button>
        <Button asChild variant="outline">
          <Link href="/">Kembali ke beranda</Link>
        </Button>
      </div>
    </main>
  );
}
