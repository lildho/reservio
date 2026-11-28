"use client";

import { Menu } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { AppSidebarNav } from "@/components/layout/app-sidebar-nav";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { AppRole } from "@/lib/navigation";

/** Sidebar as a drawer below lg (prd.md §12.4). */
export function AppMobileNav({ role, footer }: { role: AppRole; footer?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Buka menu navigasi">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 gap-0 p-0">
        <SheetHeader className="h-18 justify-center border-b border-border px-6">
          <SheetTitle asChild>
            <div>
              <Logo href={null} />
            </div>
          </SheetTitle>
          <SheetDescription className="sr-only">Menu navigasi dashboard</SheetDescription>
        </SheetHeader>
        <nav aria-label="Navigasi dashboard" className="flex-1 overflow-y-auto px-3 py-6">
          <AppSidebarNav role={role} onNavigate={() => setOpen(false)} />
        </nav>
        {footer ? <div className="border-t border-border p-4">{footer}</div> : null}
      </SheetContent>
    </Sheet>
  );
}
