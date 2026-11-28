/**
 * Facility photo storage helpers (Supabase Storage bucket `facility-images`,
 * migration 20261128000100). `facilities.image_url` stores the public URL; the
 * object path is derived back from it when the photo is replaced or removed.
 */

export const FACILITY_IMAGE_BUCKET = "facility-images";

const PUBLIC_SEGMENT = `/storage/v1/object/public/${FACILITY_IMAGE_BUCKET}/`;

const EXTENSION: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export function facilityImagePath(type: string, id: string = crypto.randomUUID()) {
  return `facilities/${id}.${EXTENSION[type] ?? "bin"}`;
}

/** Object path inside the bucket, or null when the URL is not one of ours. */
export function storagePathFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const index = url.indexOf(PUBLIC_SEGMENT);
  if (index === -1) return null;
  const path = decodeURIComponent(url.slice(index + PUBLIC_SEGMENT.length).split("?")[0] ?? "");
  return path && !path.includes("..") ? path : null;
}
