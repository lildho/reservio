import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Masuk" };

function FormSkeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthCard
      asideTitle="Ruang kolaboratif & fasilitas kampus terpadu"
      asideDescription="Cari ruang seminar, laboratorium, auditorium, dan ruang rapat, lalu ajukan reservasi dalam satu tempat."
      title="Selamat datang kembali"
      description="Masuk untuk mengelola dan melihat reservasi ruangan Anda."
    >
      {/* LoginForm reads ?next / ?reason (useSearchParams) at request time. */}
      <Suspense fallback={<FormSkeleton />}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
