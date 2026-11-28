import Link from "next/link";
import { ChevronDown, UserRound } from "lucide-react";
import { LogoutMenuItem } from "@/components/layout/logout-button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getOptionalProfile } from "@/lib/auth/session";
import { ROLE_LABEL } from "@/lib/navigation";

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/** Header account chip + dropdown (name, email, role, profile, logout). */
export async function AccountMenu() {
  const profile = await getOptionalProfile();
  if (!profile) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-3 rounded-full p-1 pr-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
        <span className="hidden text-right sm:block">
          <span className="block max-w-40 truncate text-sm font-medium text-foreground">{profile.fullName}</span>
          <span className="block text-xs text-muted-foreground">{ROLE_LABEL[profile.role]}</span>
        </span>
        <span
          className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
          aria-hidden="true"
        >
          {initials(profile.fullName) || <UserRound className="size-5" />}
        </span>
        <ChevronDown className="hidden size-4 text-muted-foreground sm:block" aria-hidden="true" />
        <span className="sr-only">Menu akun {profile.fullName}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="space-y-0.5">
          <p className="truncate text-sm font-semibold text-foreground">{profile.fullName}</p>
          <p className="truncate text-xs font-normal text-muted-foreground">{profile.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {profile.role === "user" ? (
          <DropdownMenuItem asChild>
            <Link href="/dashboard/profile">Profil saya</Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild>
          <Link href={profile.role === "admin" ? "/admin" : "/dashboard"}>Ringkasan</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <LogoutMenuItem />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AccountMenuSkeleton() {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <Skeleton className="hidden h-8 w-28 sm:block" />
      <Skeleton className="size-10 rounded-full" />
    </div>
  );
}
