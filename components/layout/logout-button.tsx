"use client";

import { Loader2, LogOut } from "lucide-react";
import { useTransition } from "react";
import { useFormStatus } from "react-dom";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { logout } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

function LogoutSubmit({ className }: { className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-danger hover:bg-danger/10 disabled:opacity-60",
        className,
      )}
    >
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LogOut className="size-4" aria-hidden="true" />}
      {pending ? "Keluar…" : "Keluar"}
    </button>
  );
}

/** POST form to the logout Server Action (ends the Supabase session). */
export function LogoutButton({ className }: { className?: string }) {
  return (
    <form action={logout}>
      <LogoutSubmit className={className} />
    </form>
  );
}

/** Logout entry inside the account dropdown (keyboard accessible menu item). */
export function LogoutMenuItem() {
  const [pending, startTransition] = useTransition();
  return (
    <DropdownMenuItem
      variant="destructive"
      disabled={pending}
      onSelect={(event) => {
        event.preventDefault();
        startTransition(async () => {
          await logout();
        });
      }}
    >
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LogOut className="size-4" aria-hidden="true" />}
      {pending ? "Keluar…" : "Keluar"}
    </DropdownMenuItem>
  );
}
