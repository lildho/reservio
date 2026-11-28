import type { Metadata } from "next";
import { Suspense } from "react";
import { Mail, ShieldCheck } from "lucide-react";
import { initials } from "@/components/layout/account-menu";
import { ProfileForm } from "@/components/profile/profile-form";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { ROLE_LABEL } from "@/lib/navigation";

export const metadata: Metadata = { title: "Profil" };

async function ProfileContent() {
  const profile = await requireRole("user");
  const roleLabel = ROLE_LABEL[profile.role];
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
      <section className="rounded-xl border border-border bg-card p-6 text-center shadow-card">
        <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-brand-subtle text-2xl font-semibold text-primary">
          {initials(profile.fullName)}
        </span>
        <h2 className="mt-4 text-headline-sm text-foreground">{profile.fullName}</h2>
        <p className="mt-1 flex items-center justify-center gap-1.5 text-body-sm text-muted-foreground">
          <Mail className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{profile.email}</span>
        </p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          {roleLabel}
        </p>
      </section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-headline-sm text-foreground">Informasi Pribadi</h2>
        <p className="mt-1 mb-5 text-body-sm text-muted-foreground">Perbarui nama yang tampil pada reservasi Anda.</p>
        <ProfileForm fullName={profile.fullName} email={profile.email} roleLabel={roleLabel} />
      </section>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Pengaturan Akun" title="Profil Saya" description="Informasi akun Anda." />
      <Suspense fallback={<Skeleton className="h-80 rounded-xl" aria-label="Memuat profil" />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}
