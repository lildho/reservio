"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth/session";
import { isFacilityStatus } from "@/lib/reservation-status";
import { validateFacility, validateFacilityImage } from "@/lib/validations/facility";
import { FACILITY_IMAGE_BUCKET, facilityImagePath, storagePathFromUrl } from "@/lib/facilities/storage";
import { countFacilityReservations, isUuid } from "@/lib/facilities/queries";

/**
 * Admin facility operations (prd.md §11.7, docs/system-design.md §8).
 * Each action re-checks the admin role server-side; RLS and Storage policies
 * (`is_admin()`) enforce the same rule again in the database.
 */

export type FacilityFormState = {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Partial<Record<string, string>>;
  values?: Record<string, string>;
};

export type FacilityActionResult = { ok: true; message: string } | { ok: false; message: string };

const NOT_ADMIN = "Hanya admin yang dapat mengelola fasilitas.";
const FK_VIOLATION = "23503";

async function adminClient() {
  const session = await getSession();
  if (session.status !== "authenticated" || session.profile.role !== "admin") return null;
  return createClient();
}

type Supabase = NonNullable<Awaited<ReturnType<typeof adminClient>>>;

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function formValues(formData: FormData) {
  return {
    name: field(formData, "name"),
    location: field(formData, "location"),
    capacity: field(formData, "capacity"),
    description: field(formData, "description"),
    status: field(formData, "status"),
  };
}

function uploadedFile(formData: FormData): File | null {
  const file = formData.get("image");
  return file instanceof File && file.size > 0 ? file : null;
}

async function uploadImage(supabase: Supabase, file: File) {
  const checked = await validateFacilityImage(file);
  if (!checked.ok) return { ok: false as const, error: checked.error };
  const path = facilityImagePath(checked.type);
  const { error } = await supabase.storage
    .from(FACILITY_IMAGE_BUCKET)
    .upload(path, checked.bytes, { contentType: checked.type, upsert: false, cacheControl: "3600" });
  if (error) return { ok: false as const, error: "Foto gagal diunggah. Coba lagi." };
  const { data } = supabase.storage.from(FACILITY_IMAGE_BUCKET).getPublicUrl(path);
  return { ok: true as const, path, url: data.publicUrl };
}

async function removeImage(supabase: Supabase, path: string | null) {
  if (!path) return;
  // Best effort: an orphaned object never breaks the facility record.
  await supabase.storage.from(FACILITY_IMAGE_BUCKET).remove([path]);
}

export async function createFacility(_prev: FacilityFormState, formData: FormData): Promise<FacilityFormState> {
  const values = formValues(formData);
  const supabase = await adminClient();
  if (!supabase) return { status: "error", message: NOT_ADMIN, values };

  const parsed = validateFacility(values);
  if (!parsed.ok) return { status: "error", fieldErrors: parsed.fieldErrors, values };

  let image: { path: string; url: string } | null = null;
  const file = uploadedFile(formData);
  if (file) {
    const uploaded = await uploadImage(supabase, file);
    if (!uploaded.ok) return { status: "error", fieldErrors: { image: uploaded.error }, values };
    image = uploaded;
  }

  const { error } = await supabase.from("facilities").insert({ ...parsed.data, image_url: image?.url ?? null });
  if (error) {
    await removeImage(supabase, image?.path ?? null);
    return { status: "error", message: "Fasilitas gagal disimpan. Periksa data lalu coba lagi.", values };
  }

  redirect("/admin/facilities?flash=created");
}

export async function updateFacility(
  id: string,
  _prev: FacilityFormState,
  formData: FormData,
): Promise<FacilityFormState> {
  const values = formValues(formData);
  if (!isUuid(id)) return { status: "error", message: "Fasilitas tidak ditemukan.", values };
  const supabase = await adminClient();
  if (!supabase) return { status: "error", message: NOT_ADMIN, values };

  const parsed = validateFacility(values);
  if (!parsed.ok) return { status: "error", fieldErrors: parsed.fieldErrors, values };

  const { data: current } = await supabase.from("facilities").select("image_url").eq("id", id).maybeSingle();
  if (!current) return { status: "error", message: "Fasilitas tidak ditemukan atau sudah dihapus.", values };

  let imageUrl = current.image_url;
  let uploadedPath: string | null = null;
  const file = uploadedFile(formData);
  if (file) {
    const uploaded = await uploadImage(supabase, file);
    if (!uploaded.ok) return { status: "error", fieldErrors: { image: uploaded.error }, values };
    imageUrl = uploaded.url;
    uploadedPath = uploaded.path;
  } else if (field(formData, "removeImage") === "1") {
    imageUrl = null;
  }

  const { data: updated, error } = await supabase
    .from("facilities")
    .update({ ...parsed.data, image_url: imageUrl })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !updated) {
    await removeImage(supabase, uploadedPath);
    return { status: "error", message: "Perubahan gagal disimpan. Coba lagi.", values };
  }

  if (imageUrl !== current.image_url) await removeImage(supabase, storagePathFromUrl(current.image_url));

  redirect("/admin/facilities?flash=updated");
}

export async function setFacilityStatus(id: string, status: string): Promise<FacilityActionResult> {
  if (!isUuid(id) || !isFacilityStatus(status)) return { ok: false, message: "Permintaan tidak valid." };
  const supabase = await adminClient();
  if (!supabase) return { ok: false, message: NOT_ADMIN };

  const { data, error } = await supabase
    .from("facilities")
    .update({ status })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, message: "Status fasilitas gagal diperbarui." };

  refresh();
  return {
    ok: true,
    message:
      status === "active"
        ? "Fasilitas diaktifkan dan kembali tampil di katalog."
        : "Fasilitas dinonaktifkan. Reservasi baru tidak dapat diajukan.",
  };
}

export async function deleteFacility(id: string, redirectTo?: string): Promise<FacilityActionResult> {
  if (!isUuid(id)) return { ok: false, message: "Permintaan tidak valid." };
  const supabase = await adminClient();
  if (!supabase) return { ok: false, message: NOT_ADMIN };

  const HAS_HISTORY =
    "Fasilitas memiliki riwayat reservasi sehingga tidak dapat dihapus. Nonaktifkan fasilitas sebagai gantinya.";
  if ((await countFacilityReservations(id)) > 0) return { ok: false, message: HAS_HISTORY };

  const { data, error } = await supabase.from("facilities").delete().eq("id", id).select("image_url").maybeSingle();
  // The FK (ON DELETE RESTRICT) still protects history if a reservation was
  // created between the check above and the delete.
  if (error?.code === FK_VIOLATION) return { ok: false, message: HAS_HISTORY };
  if (error || !data) return { ok: false, message: "Fasilitas gagal dihapus." };

  await removeImage(supabase, storagePathFromUrl(data.image_url));

  if (redirectTo === "list") redirect("/admin/facilities?flash=deleted");
  refresh();
  return { ok: true, message: "Fasilitas dihapus." };
}
