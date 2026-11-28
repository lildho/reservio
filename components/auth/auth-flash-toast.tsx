"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

/** Messages keyed by query parameter, then value. */
const MESSAGES: Record<string, Record<string, string>> = {
  auth: {
    registered: "Akun berhasil dibuat. Selamat datang di Reservio!",
    "signed-out": "Anda telah keluar dari Reservio.",
  },
  flash: {
    created: "Fasilitas berhasil ditambahkan.",
    updated: "Perubahan fasilitas berhasil disimpan.",
    deleted: "Fasilitas berhasil dihapus.",
    "reservation-created": "Reservasi berhasil diajukan dan menunggu persetujuan admin.",
  },
};

/**
 * One-shot success toast after a redirect (?auth=… after register/logout,
 * ?flash=… after admin facility mutations). The parameter is then removed.
 */
export function AuthFlashToast() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const found = Object.keys(MESSAGES).find((param) => {
    const value = searchParams.get(param);
    return value !== null && MESSAGES[param]?.[value];
  });
  const value = found ? searchParams.get(found) : null;

  useEffect(() => {
    if (!found || !value) return;
    toast.success(MESSAGES[found]![value], { id: `${found}-${value}` });
    const params = new URLSearchParams(searchParams.toString());
    params.delete(found);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [found, value, pathname, router, searchParams]);

  return null;
}
