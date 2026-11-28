import {
  Bell,
  CalendarCheck,
  CalendarDays,
  DoorOpen,
  LayoutGrid,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type AppRole = "user" | "admin";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Match nested routes as active (e.g. /admin/facilities/new). */
  matchNested?: boolean;
};

/** Sidebar navigation per role (route map: prd.md §10). */
export const APP_NAV: Record<AppRole, { sectionLabel: string; items: NavItem[] }> = {
  user: {
    sectionLabel: "Menu Utama",
    items: [
      { href: "/dashboard", label: "Ringkasan", icon: LayoutGrid },
      { href: "/facilities", label: "Jelajahi Ruangan", icon: DoorOpen, matchNested: true },
      { href: "/dashboard/reservations", label: "Reservasi Saya", icon: CalendarDays, matchNested: true },
      { href: "/dashboard/notifications", label: "Notifikasi", icon: Bell },
      { href: "/dashboard/profile", label: "Profil", icon: UserRound },
    ],
  },
  admin: {
    sectionLabel: "Menu Admin",
    items: [
      { href: "/admin", label: "Ringkasan", icon: LayoutGrid },
      { href: "/admin/facilities", label: "Kelola Fasilitas", icon: DoorOpen, matchNested: true },
      { href: "/admin/reservations", label: "Reservasi", icon: CalendarCheck, matchNested: true },
      { href: "/admin/notifications", label: "Notifikasi", icon: Bell },
    ],
  },
};

export const ROLE_LABEL: Record<AppRole, string> = {
  user: "Pengguna",
  admin: "Administrator",
};

export const PUBLIC_NAV: { href: string; label: string }[] = [
  { href: "/", label: "Beranda" },
  { href: "/facilities", label: "Fasilitas" },
  { href: "/#cara-kerja", label: "Cara Kerja" },
];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (pathname === item.href) return true;
  return Boolean(item.matchNested) && pathname.startsWith(`${item.href}/`);
}

type Crumb = { label: string; href?: string };

/** Static breadcrumb labels for every MVP route (decision D5: follow the real route). */
const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  admin: "Admin",
  reservations: "Reservasi",
  facilities: "Fasilitas",
  notifications: "Notifikasi",
  profile: "Profil",
  new: "Baru",
  edit: "Edit",
};

const ROUTE_OVERRIDES: Record<string, Crumb[]> = {
  "/dashboard": [{ label: "Dashboard", href: "/dashboard" }, { label: "Ringkasan" }],
  "/dashboard/reservations": [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Reservasi Saya" },
  ],
  "/dashboard/reservations/new": [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Reservasi Saya", href: "/dashboard/reservations" },
    { label: "Buat Reservasi" },
  ],
  "/admin": [{ label: "Admin", href: "/admin" }, { label: "Ringkasan" }],
  "/admin/facilities": [{ label: "Admin", href: "/admin" }, { label: "Kelola Fasilitas" }],
  "/admin/facilities/new": [
    { label: "Admin", href: "/admin" },
    { label: "Kelola Fasilitas", href: "/admin/facilities" },
    { label: "Tambah Fasilitas" },
  ],
};

export function getBreadcrumbs(pathname: string): Crumb[] {
  const override = ROUTE_OVERRIDES[pathname];
  if (override) return override;

  const segments = pathname.split("/").filter(Boolean);

  // /dashboard/reservations/[id]
  if (segments[0] === "dashboard" && segments[1] === "reservations" && segments.length === 3) {
    return [
      { label: "Dashboard", href: "/dashboard" },
      { label: "Reservasi Saya", href: "/dashboard/reservations" },
      { label: "Detail Reservasi" },
    ];
  }
  // /admin/reservations/[id]
  if (segments[0] === "admin" && segments[1] === "reservations" && segments.length === 3) {
    return [
      { label: "Admin", href: "/admin" },
      { label: "Reservasi", href: "/admin/reservations" },
      { label: "Detail Reservasi" },
    ];
  }
  // /admin/facilities/[id]/edit
  if (segments[0] === "admin" && segments[1] === "facilities" && segments[3] === "edit") {
    return [
      { label: "Admin", href: "/admin" },
      { label: "Kelola Fasilitas", href: "/admin/facilities" },
      { label: "Edit Fasilitas" },
    ];
  }

  return segments.map((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    const label = SEGMENT_LABELS[segment] ?? segment;
    return index === segments.length - 1 ? { label } : { label, href };
  });
}
