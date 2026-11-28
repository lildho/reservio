"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validateProfile } from "@/lib/validations/profile";

export type ProfileFormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<"fullName", string>>;
  values?: { fullName: string };
};

/**
 * Updates only profiles.full_name of the caller. RLS + column grant
 * (migration 20261127000300) forbid touching role, email or other rows.
 */
export async function updateProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const raw = formData.get("fullName");
  const values = { fullName: typeof raw === "string" ? raw : "" };
  const parsed = validateProfile(values);
  if (!parsed.ok) return { status: "error", fieldErrors: parsed.fieldErrors, values };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "error", message: "Sesi berakhir. Silakan masuk kembali.", values };

  const { data, error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName })
    .eq("id", user.id)
    .select("id");
  if (error || !data?.length)
    return { status: "error", message: "Gagal menyimpan profil. Coba lagi.", values };

  refresh();
  return { status: "success", message: "Profil berhasil diperbarui.", values: parsed.data };
}
