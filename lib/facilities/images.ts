/**
 * Local illustration photos (Unsplash, see public/facilities/CREDITS.md) used
 * when a facility has no uploaded photo. Chosen from keywords in the name so
 * each facility type gets a fitting picture. An admin-uploaded `image_url`
 * always takes priority.
 */
const RULES: { keywords: string[]; image: string }[] = [
  { keywords: ["anggrek", "rapat kecil"], image: "/facilities/rapat-kecil.jpg" },
  { keywords: ["rapat", "meeting"], image: "/facilities/rapat.jpg" },
  { keywords: ["aula", "auditorium", "seminar", "serbaguna"], image: "/facilities/aula.jpg" },
  { keywords: ["lab", "komputer"], image: "/facilities/lab-komputer.jpg" },
  { keywords: ["diskusi", "belajar", "kelas"], image: "/facilities/ruang-diskusi.jpg" },
  { keywords: ["studio", "multimedia", "rekaman"], image: "/facilities/studio.jpg" },
];

export const DEFAULT_FACILITY_IMAGE = "/facilities/umum.jpg";

export function facilityFallbackImage(name: string): string {
  const lower = name.toLowerCase();
  return RULES.find((rule) => rule.keywords.some((keyword) => lower.includes(keyword)))?.image ?? DEFAULT_FACILITY_IMAGE;
}

/** Uploaded photo first, otherwise the matching local illustration. */
export function facilityImageSrc(imageUrl: string | null | undefined, name: string): string {
  return imageUrl || facilityFallbackImage(name);
}
