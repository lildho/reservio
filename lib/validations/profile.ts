import { FULL_NAME_MAX_LENGTH, FULL_NAME_MIN_LENGTH } from "@/lib/validations/auth";

export type ProfileInput = { fullName: string };

/** Same name rules as registration (prd.md FR-01). Only full_name is editable. */
export function validateProfile(raw: { fullName: unknown }):
  | { ok: true; data: ProfileInput }
  | { ok: false; fieldErrors: Partial<Record<keyof ProfileInput, string>> } {
  const fullName = (typeof raw.fullName === "string" ? raw.fullName : "").trim().replace(/\s+/g, " ");
  if (!fullName) return { ok: false, fieldErrors: { fullName: "Nama lengkap wajib diisi." } };
  if (fullName.length < FULL_NAME_MIN_LENGTH)
    return { ok: false, fieldErrors: { fullName: `Nama lengkap minimal ${FULL_NAME_MIN_LENGTH} karakter.` } };
  if (fullName.length > FULL_NAME_MAX_LENGTH)
    return { ok: false, fieldErrors: { fullName: `Nama lengkap maksimal ${FULL_NAME_MAX_LENGTH} karakter.` } };
  return { ok: true, data: { fullName } };
}
