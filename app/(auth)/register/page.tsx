import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Daftar Akun" };

export default function RegisterPage() {
  return (
    <AuthCard
      asideTitle="Kolaborasi tanpa batas di ruang yang tepat."
      asideDescription="Platform terpusat untuk pemesanan auditorium, ruang seminar, studio, dan laboratorium. Akun baru terdaftar sebagai pengguna."
      title="Buat akun Reservio"
      description="Daftar untuk mulai memesan fasilitas kampus dan kantor terpadu."
    >
      <RegisterForm />
    </AuthCard>
  );
}
