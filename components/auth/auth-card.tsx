import { Logo } from "@/components/brand/logo";

/**
 * Split auth card from the masuk / daftar akun mockups: dark editorial panel
 * (≥ lg) + form panel. The mockup's remote photo and unverifiable claims
 * (version badge, "Otentikasi Aman Lembaga Terdaftar") are omitted (D3).
 */
export function AuthCard({
  asideTitle,
  asideDescription,
  title,
  description,
  children,
}: {
  asideTitle: string;
  asideDescription: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-border bg-card shadow-card lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-foreground p-10 text-white lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_0%_0%,color-mix(in_oklab,var(--primary)_45%,transparent),transparent_60%)]"
        />
        <span className="relative inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-label-sm uppercase">
          <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />
          Sistem ruang terpadu
        </span>
        <div className="relative space-y-3">
          <p className="text-headline-md text-white">{asideTitle}</p>
          <p className="text-sm leading-relaxed text-white/75">{asideDescription}</p>
        </div>
      </aside>
      <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-14">
        <div className="mb-8 space-y-6">
          {/* The page header already shows the logo on small screens. */}
          <div className="hidden lg:block">
            <Logo href={null} />
          </div>
          <div className="space-y-2">
            <h1 className="text-headline-lg-mobile text-foreground sm:text-headline-lg">{title}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
