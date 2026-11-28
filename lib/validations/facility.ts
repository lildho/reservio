import type { FieldErrors, ValidationResult } from "@/lib/validations/auth";
import type { FacilityStatus } from "@/lib/reservation-status";

/**
 * Server-side validation for the admin facility form (prd.md §11.7) and the
 * uploaded photo (prd.md §8.6). Client checks are only a UX aid.
 */

export const FACILITY_NAME_MAX = 150;
export const FACILITY_LOCATION_MAX = 255;
export const FACILITY_DESCRIPTION_MAX = 500;
export const FACILITY_CAPACITY_MAX = 10000;
export const FACILITY_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const FACILITY_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export type FacilityImageType = (typeof FACILITY_IMAGE_TYPES)[number];

export type FacilityInput = {
  name: string;
  location: string;
  capacity: number;
  description: string | null;
  status: FacilityStatus;
};

type FacilityField = keyof FacilityInput;

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

function collapse(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function validateFacility(raw: {
  name: unknown;
  location: unknown;
  capacity: unknown;
  description: unknown;
  status: unknown;
}): ValidationResult<FacilityInput, FacilityField> {
  const name = collapse(text(raw.name));
  const location = collapse(text(raw.location));
  const capacityText = text(raw.capacity).trim();
  const description = text(raw.description).trim().replace(/\r\n/g, "\n");
  const status = text(raw.status);
  const fieldErrors: FieldErrors<FacilityField> = {};

  if (!name) fieldErrors.name = "Nama fasilitas wajib diisi.";
  else if (name.length > FACILITY_NAME_MAX) fieldErrors.name = `Nama fasilitas maksimal ${FACILITY_NAME_MAX} karakter.`;

  if (!location) fieldErrors.location = "Lokasi wajib diisi.";
  else if (location.length > FACILITY_LOCATION_MAX)
    fieldErrors.location = `Lokasi maksimal ${FACILITY_LOCATION_MAX} karakter.`;

  const capacity = Number(capacityText);
  if (!capacityText) fieldErrors.capacity = "Kapasitas wajib diisi.";
  else if (!/^-?\d+$/.test(capacityText) || !Number.isSafeInteger(capacity))
    fieldErrors.capacity = "Kapasitas harus berupa bilangan bulat.";
  else if (capacity < 1) fieldErrors.capacity = "Kapasitas minimal 1 orang.";
  else if (capacity > FACILITY_CAPACITY_MAX)
    fieldErrors.capacity = `Kapasitas maksimal ${FACILITY_CAPACITY_MAX.toLocaleString("id-ID")} orang.`;

  if (description.length > FACILITY_DESCRIPTION_MAX)
    fieldErrors.description = `Deskripsi maksimal ${FACILITY_DESCRIPTION_MAX} karakter.`;

  if (status !== "active" && status !== "inactive") fieldErrors.status = "Pilih status ketersediaan.";

  return Object.keys(fieldErrors).length > 0
    ? { ok: false, fieldErrors }
    : {
        ok: true,
        data: {
          name,
          location,
          capacity,
          description: description || null,
          status: status as FacilityStatus,
        },
      };
}

/** Detects PNG / JPEG / WebP from the file signature (never trusts file.type). */
export function detectImageType(bytes: Uint8Array): FacilityImageType | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
    return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP"
  )
    return "image/webp";
  return null;
}

export type ImageCheck =
  | { ok: true; type: FacilityImageType; bytes: Uint8Array }
  | { ok: false; error: string };

export async function validateFacilityImage(file: File): Promise<ImageCheck> {
  if (file.size > FACILITY_IMAGE_MAX_BYTES) return { ok: false, error: "Ukuran foto maksimal 5 MB." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return { ok: false, error: "Format foto harus PNG, JPG, atau WebP." };
  return { ok: true, type, bytes };
}

/**
 * Turns free-text search into a safe PostgREST `ilike` pattern: escapes LIKE
 * wildcards and drops characters that break the `or()` filter grammar.
 */
export function toIlikePattern(query: string): string | null {
  const cleaned = query
    .replace(/[(),"'\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  if (!cleaned) return null;
  return `%${cleaned.replace(/[%_]/g, (char) => `\\${char}`)}%`;
}
