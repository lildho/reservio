"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Building2, ImagePlus, Loader2, MapPin, Save, Trash2, ToggleRight, Users } from "lucide-react";
import { describedBy, FormField } from "@/components/auth/form-field";
import { InfoCallout } from "@/components/shared/info-callout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { FacilityFormState } from "@/lib/facilities/actions";
import {
  FACILITY_CAPACITY_MAX,
  FACILITY_DESCRIPTION_MAX,
  FACILITY_IMAGE_MAX_BYTES,
  FACILITY_IMAGE_TYPES,
  FACILITY_LOCATION_MAX,
  FACILITY_NAME_MAX,
} from "@/lib/validations/facility";
import type { Facility } from "@/types/models";

type Action = (state: FacilityFormState, formData: FormData) => Promise<FacilityFormState>;

const initialState: FacilityFormState = { status: "idle" };

const STATUS_OPTIONS = [
  {
    value: "active",
    label: "Aktif",
    description: "Tampil di katalog publik dan dapat diajukan reservasi oleh pengguna.",
  },
  {
    value: "inactive",
    label: "Tidak Aktif",
    description: "Disembunyikan dari katalog. Reservasi baru tidak dapat diajukan.",
  },
] as const;

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Building2;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
      <div className="mb-6 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-primary">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-headline-sm text-foreground">{title}</h2>
          <p className="text-body-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function SaveButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} aria-disabled={pending}>
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save data-icon="inline-start" />}
      {pending ? "Menyimpan..." : label}
    </Button>
  );
}

export function FacilityForm({
  action,
  facility,
  submitLabel,
}: {
  action: Action;
  facility?: Facility;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const errors = state.fieldErrors ?? {};
  const values = state.values;
  const [description, setDescription] = useState(facility?.description ?? "");
  const [status, setStatus] = useState(facility?.status ?? "active");
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [removeCurrent, setRemoveCurrent] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // React resets uncontrolled fields (including the file input) after an
  // action returns; sync the controlled ones with what the server echoed back.
  const [syncedValues, setSyncedValues] = useState(values);
  if (values !== syncedValues) {
    setSyncedValues(values);
    if (values) {
      setDescription(values.description ?? "");
      if (values.status) setStatus(values.status);
      setPreview(null);
    }
  }

  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setFileError(null);
    if (!file) return setPreview(null);
    if (!(FACILITY_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      event.target.value = "";
      setPreview(null);
      return setFileError("Format foto harus PNG, JPG, atau WebP.");
    }
    if (file.size > FACILITY_IMAGE_MAX_BYTES) {
      event.target.value = "";
      setPreview(null);
      return setFileError("Ukuran foto maksimal 5 MB.");
    }
    setRemoveCurrent(false);
    setPreview(URL.createObjectURL(file));
  }

  function clearSelectedFile() {
    if (fileRef.current) fileRef.current.value = "";
    setPreview(null);
    setFileError(null);
  }

  const currentImage = facility?.image_url && !removeCurrent ? facility.image_url : null;
  const shownImage = preview ?? currentImage;
  const imageError = fileError ?? errors.image;
  const hasFieldErrors = Object.keys(errors).length > 0;

  return (
    <form action={formAction} noValidate className="space-y-6">
      {state.message ? (
        <InfoCallout tone="danger" title="Fasilitas gagal disimpan">
          {state.message}
        </InfoCallout>
      ) : hasFieldErrors ? (
        <InfoCallout tone="danger" title="Terdapat data yang belum sesuai">
          Periksa kembali kolom yang ditandai. Jika memilih foto, pilih ulang sebelum menyimpan.
        </InfoCallout>
      ) : null}

      <Section icon={Building2} title="Informasi Utama Ruangan" description="Identitas dan spesifikasi dasar ruangan.">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <FormField
              id="name"
              label="Nama Fasilitas"
              required
              error={errors.name}
              hint="Gunakan nama yang jelas dan mudah dikenali pengguna."
            >
              <Input
                id="name"
                name="name"
                placeholder="cth. Ruang Rapat 01"
                maxLength={FACILITY_NAME_MAX}
                defaultValue={values?.name ?? facility?.name}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={describedBy("name", errors.name, "hint")}
                required
              />
            </FormField>
          </div>
          <FormField
            id="location"
            label="Lokasi / Gedung"
            required
            error={errors.location}
            hint="Sertakan gedung dan lantai bila ada."
          >
            <div className="relative">
              <MapPin
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="location"
                name="location"
                className="pl-10"
                placeholder="cth. Gedung A, Lantai 2"
                maxLength={FACILITY_LOCATION_MAX}
                defaultValue={values?.location ?? facility?.location}
                aria-invalid={Boolean(errors.location)}
                aria-describedby={describedBy("location", errors.location, "hint")}
                required
              />
            </div>
          </FormField>
          <FormField
            id="capacity"
            label="Kapasitas Maksimal"
            required
            error={errors.capacity}
            hint="Jumlah orang yang dapat ditampung."
          >
            <div className="relative">
              <Users
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="capacity"
                name="capacity"
                type="number"
                inputMode="numeric"
                min={1}
                max={FACILITY_CAPACITY_MAX}
                step={1}
                className="pr-16 pl-10"
                placeholder="cth. 12"
                defaultValue={values?.capacity ?? facility?.capacity}
                aria-invalid={Boolean(errors.capacity)}
                aria-describedby={describedBy("capacity", errors.capacity, "hint")}
                required
              />
              <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-muted-foreground">
                Orang
              </span>
            </div>
          </FormField>
          <div className="md:col-span-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="description" className="text-sm font-medium text-foreground">
                  Deskripsi Fasilitas &amp; Perlengkapan
                </label>
                <span
                  className={cn(
                    "text-body-sm tabular-nums",
                    description.length > FACILITY_DESCRIPTION_MAX ? "text-danger" : "text-muted-foreground",
                  )}
                >
                  {description.length} / {FACILITY_DESCRIPTION_MAX} karakter
                </span>
              </div>
              <Textarea
                id="description"
                name="description"
                rows={5}
                maxLength={FACILITY_DESCRIPTION_MAX}
                placeholder="Jelaskan perlengkapan yang tersedia, misalnya proyektor, mikrofon, atau AC."
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? "description-error" : undefined}
              />
              {errors.description ? (
                <p id="description-error" className="text-body-sm text-danger">
                  {errors.description}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </Section>

      <Section icon={ImagePlus} title="Foto Ruangan" description="Opsional. PNG, JPG, atau WebP, maksimal 5 MB.">
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div
            className={cn(
              "relative flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-dashed bg-muted/40",
              imageError ? "border-danger" : "border-border",
            )}
          >
            {shownImage ? (
              <Image
                src={shownImage}
                alt={preview ? "Pratinjau foto baru" : "Foto fasilitas saat ini"}
                fill
                sizes="(min-width: 768px) 480px, 100vw"
                className="object-cover"
                unoptimized={Boolean(preview)}
              />
            ) : (
              <div className="flex flex-col items-center gap-2 px-6 text-center text-muted-foreground">
                <ImagePlus className="size-8" aria-hidden="true" />
                <p className="text-sm">Belum ada foto. Katalog akan menampilkan ilustrasi bawaan.</p>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-3 md:w-52">
            <Button asChild variant="outline">
              <label htmlFor="image" className="cursor-pointer">
                <ImagePlus data-icon="inline-start" />
                {shownImage ? "Ganti Foto" : "Pilih Foto"}
              </label>
            </Button>
            <input
              ref={fileRef}
              id="image"
              name="image"
              type="file"
              accept={FACILITY_IMAGE_TYPES.join(",")}
              className="sr-only"
              onChange={onFileChange}
              aria-describedby={imageError ? "image-error" : undefined}
            />
            {preview ? (
              <Button type="button" variant="ghost" onClick={clearSelectedFile}>
                Batalkan foto baru
              </Button>
            ) : currentImage ? (
              <Button type="button" variant="destructive" onClick={() => setRemoveCurrent(true)}>
                <Trash2 data-icon="inline-start" />
                Hapus Foto
              </Button>
            ) : removeCurrent ? (
              <Button type="button" variant="ghost" onClick={() => setRemoveCurrent(false)}>
                Batalkan hapus foto
              </Button>
            ) : null}
            <input type="hidden" name="removeImage" value={removeCurrent ? "1" : "0"} />
          </div>
        </div>
        {imageError ? (
          <p id="image-error" role="alert" className="mt-3 text-body-sm text-danger">
            {imageError}
          </p>
        ) : removeCurrent ? (
          <p className="mt-3 text-body-sm text-muted-foreground">Foto akan dihapus saat perubahan disimpan.</p>
        ) : null}
      </Section>

      <Section
        icon={ToggleRight}
        title="Status Ketersediaan"
        description="Tentukan apakah fasilitas dapat dicari dan dipesan pengguna."
      >
        <fieldset aria-describedby={errors.status ? "status-error" : undefined}>
          <legend className="sr-only">Status ketersediaan</legend>
          <div className="grid gap-3 md:grid-cols-2">
            {STATUS_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-lg border p-4 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  status === option.value ? "border-primary bg-brand-subtle" : "border-border hover:bg-muted/50",
                )}
              >
                <input
                  type="radio"
                  name="status"
                  value={option.value}
                  checked={status === option.value}
                  onChange={() => setStatus(option.value)}
                  className="mt-1 size-4 accent-primary"
                />
                <span>
                  <span className="block text-sm font-semibold text-foreground">{option.label}</span>
                  <span className="mt-1 block text-body-sm text-muted-foreground">{option.description}</span>
                </span>
              </label>
            ))}
          </div>
          {errors.status ? (
            <p id="status-error" className="mt-3 text-body-sm text-danger">
              {errors.status}
            </p>
          ) : null}
        </fieldset>
      </Section>

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
        <Button asChild variant="outline" size="lg">
          <Link href="/admin/facilities">Batal</Link>
        </Button>
        <SaveButton label={submitLabel} />
      </div>
    </form>
  );
}
