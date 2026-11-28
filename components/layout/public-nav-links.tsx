"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { PUBLIC_NAV } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function isActive(href: string, pathname: string | null) {
  if (!pathname || href.includes("#")) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function Links({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex items-center gap-6">
      {PUBLIC_NAV.map((item) => {
        const active = isActive(item.href, pathname);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "text-sm font-medium transition-colors hover:text-foreground",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function PublicNavLinks() {
  const pathname = usePathname();
  return <Links pathname={pathname} />;
}

/**
 * Prerender-safe fallback without active state (usePathname suspends on
 * dynamic routes). Must be a named export: properties attached to a client
 * component are not visible through the server/client boundary.
 */
export function PublicNavLinksStatic() {
  return <Links pathname={null} />;
}

export function PublicMobileMenu({ dashboardHref }: { dashboardHref: string | null }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Buka menu">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-72 p-0">
        <SheetHeader className="border-b border-border p-4">
          <SheetTitle asChild>
            <div>
              <Logo href={null} size="sm" />
            </div>
          </SheetTitle>
          <SheetDescription className="sr-only">Navigasi situs Reservio</SheetDescription>
        </SheetHeader>
        <nav aria-label="Navigasi utama" className="flex flex-col gap-1 p-3">
          {PUBLIC_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 border-t border-border p-4">
          {dashboardHref ? (
            <Button asChild>
              <Link href={dashboardHref} onClick={() => setOpen(false)}>
                Buka Dashboard
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="outline">
                <Link href="/login" onClick={() => setOpen(false)}>
                  Masuk
                </Link>
              </Button>
              <Button asChild>
                <Link href="/facilities" onClick={() => setOpen(false)}>
                  Jelajahi Ruangan
                </Link>
              </Button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
