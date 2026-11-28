import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import { AuthFlashToast } from "@/components/auth/auth-flash-toast";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Reservio — Reservasi Ruangan & Fasilitas",
    template: "%s · Reservio",
  },
  description:
    "Reservio membantu pencarian fasilitas, pengecekan jadwal, dan pengajuan reservasi ruangan kampus dan kantor secara terpusat.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${inter.variable} h-full`}>
      <body className="min-h-full">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster position="top-right" richColors closeButton />
        <Suspense fallback={null}>
          <AuthFlashToast />
        </Suspense>
      </body>
    </html>
  );
}
