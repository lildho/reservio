import { ViewTransition } from "react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicNavbar } from "@/components/layout/public-navbar";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col bg-app">
      <PublicNavbar />
      <main id="konten" className="flex-1">
        <ViewTransition default="page">{children}</ViewTransition>
      </main>
      <PublicFooter />
    </div>
  );
}
