"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { AlertTriangle, CalendarCheck, CheckCircle2, Clock, Loader2, MapPin, Send, Users } from "lucide-react";
import { describedBy, FormField } from "@/components/auth/form-field";
import { FacilityImage } from "@/components/facilities/facility-thumb";
import { InfoCallout } from "@/components/shared/info-callout";
import { ReservationStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { checkAvailability, createReservation, type ReservationFormState } from "@/lib/reservations/actions";
import {
  TIME_OPTIONS,
  formatDateLong,
  formatDuration,
  minutes,
  overlaps,
} from "@/lib/reservations/format";
import type { BusySlot } from "@/lib/reservations/queries";
import { PURPOSE_MAX, PURPOSE_MIN } from "@/lib/validations/reservation";

type FacilityOption = { id: string; name: string; location: string; capacity: number; image_url: string | null };

const initialState: ReservationFormState = { status: "idle" };

const SELECT_CLASS =
  "h-11 w-full rounded-lg border border-input bg-card px-3.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending || disabled} aria-disabled={pending || disabled}>
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Send data-icon="inline-start" />}
      {pending ? "Mengirim..." : "Kirim Permintaan Reservasi"}
    </Button>
  );
}

type Availability = { key: string; status: "loading" | "ready" | "error"; slots: BusySlot[] };

export function ReservationForm({
  facilities,
  initialFacilityId,
  today,
}: {
  facilities: FacilityOption[];
  initialFacilityId?: string;
  today: string;
}) {
  const [state, formAction] = useActionState(createReservation, initialState);
  const errors = state.fieldErrors ?? {};

  const [form, setForm] = useState({
    facilityId: initialFacilityId ?? "",
    date: "",
    startTime: "",
    endTime: "",
    participantCount: "",
    purpose: "",
  });
  const [syncedValues, setSyncedValues] = useState(state.values);
  if (state.values !== syncedValues) {
    setSyncedValues(state.values);
    if (state.values) setForm((current) => ({ ...current, ...state.values }));
  }

  const update = (name: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [name]: event.target.value }));

  const facility = facilities.find((item) => item.id === form.facilityId);

  // Informative availability for the chosen facility/date.
  const availabilityKey = form.facilityId && form.date >= today ? `${form.facilityId}|${form.date}` : "";
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [, startLoading] = useTransition();
  useEffect(() => {
    if (!availabilityKey) return;
    let active = true;
    const [facilityId = "", date = ""] = availabilityKey.split("|");
    startLoading(async () => {
      const result = await checkAvailability(facilityId, date);
      if (!active) return;
      setAvailability(
        result.ok
          ? { key: availabilityKey, status: "ready", slots: result.slots }
          : { key: availabilityKey, status: "error", slots: [] },
      );
    });
    return () => {
      active = false;
    };
    // state.values changes after a failed submit (e.g. conflict): refetch.
  }, [availabilityKey, state.values]);

  const current = availability?.key === availabilityKey ? availability : null;
  const slots = current?.slots ?? [];
  const timeChosen = form.startTime && form.endTime && minutes(form.endTime) > minutes(form.startTime);
  const clash = timeChosen
    ? slots.find((slot) => overlaps(form.startTime, form.endTime, slot.start, slot.end))
    : undefined;
  const overCapacity = facility && Number(form.participantCount) > facility.capacity;

  if (facilities.length === 0) {
    return (
      <InfoCallout tone="warning" title="Belum ada fasilitas aktif">
        Reservasi belum dapat diajukan karena belum ada fasilitas yang tersedia.
      </InfoCallout>
    );
  }

  return (
    <form action={formAction} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="space-y-6">
        {state.message ? (
          <InfoCallout tone="danger" title={state.conflict ? "Jadwal bentrok" : "Reservasi gagal diajukan"}>
            {state.message}
          </InfoCallout>
        ) : Object.keys(errors).length > 0 ? (
          <InfoCallout tone="danger" title="Terdapat data yang belum sesuai">
            Periksa kembali kolom yang ditandai.
          </InfoCallout>
        ) : null}

        <section className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <FormField id="facilityId" label="Fasilitas" required error={errors.facilityId}>
            <select
              id="facilityId"
              name="facilityId"
              value={form.facilityId}
              onChange={update("facilityId")}
              className={SELECT_CLASS}
              aria-invalid={Boolean(errors.facilityId)}
              aria-describedby={describedBy("facilityId", errors.facilityId)}
              required
            >
              <option value="" disabled>
                Pilih ruangan
              </option>
              {facilities.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.location} — kapasitas {item.capacity} orang)
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            id="date"
            label="Tanggal Reservasi"
            required
            error={errors.date}
            hint="Waktu mengikuti Asia/Jakarta (WIB)."
          >
            <Input
              id="date"
              name="date"
              type="date"
              min={today}
              value={form.date}
              onChange={update("date")}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={describedBy("date", errors.date, "hint")}
              required
            />
          </FormField>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="startTime" label="Jam Mulai" required error={errors.startTime}>
              <select
                id="startTime"
                name="startTime"
                value={form.startTime}
                onChange={update("startTime")}
                className={SELECT_CLASS}
                aria-invalid={Boolean(errors.startTime)}
                aria-describedby={describedBy("startTime", errors.startTime)}
                required
              >
                <option value="" disabled>
                  Pilih jam
                </option>
                {TIME_OPTIONS.map((time) => (
                  <option key={time} value={time}>
                    {time} WIB
                  </option>
                ))}
              </select>
            </FormField>
            <FormField
              id="endTime"
              label="Jam Selesai"
              required
              error={errors.endTime}
              hint="Harus setelah jam mulai."
            >
              <select
                id="endTime"
                name="endTime"
                value={form.endTime}
                onChange={update("endTime")}
                className={SELECT_CLASS}
                aria-invalid={Boolean(errors.endTime)}
                aria-describedby={describedBy("endTime", errors.endTime, "hint")}
                required
              >
                <option value="" disabled>
                  Pilih jam
                </option>
                {TIME_OPTIONS.filter((time) => !form.startTime || minutes(time) > minutes(form.startTime)).map(
                  (time) => (
                    <option key={time} value={time}>
                      {time} WIB
                    </option>
                  ),
                )}
              </select>
            </FormField>
          </div>

          <FormField
            id="participantCount"
            label="Jumlah Peserta"
            required
            error={errors.participantCount ?? (overCapacity ? `Melebihi kapasitas ruangan (maks. ${facility?.capacity} orang).` : undefined)}
            hint={facility ? `Maksimum ${facility.capacity} orang.` : undefined}
          >
            <Input
              id="participantCount"
              name="participantCount"
              type="number"
              inputMode="numeric"
              min={1}
              max={facility?.capacity}
              step={1}
              value={form.participantCount}
              onChange={update("participantCount")}
              placeholder="cth. 10"
              aria-invalid={Boolean(errors.participantCount || overCapacity)}
              aria-describedby={describedBy("participantCount", errors.participantCount || (overCapacity ? "x" : undefined), facility ? "hint" : undefined)}
              required
            />
          </FormField>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="purpose" className="text-sm font-medium text-foreground">
                Tujuan / Keperluan Reservasi<span className="text-danger" aria-hidden="true">*</span>
              </label>
              <span className="text-body-sm text-muted-foreground tabular-nums">
                {form.purpose.trim().length} / {PURPOSE_MAX}
              </span>
            </div>
            <Textarea
              id="purpose"
              name="purpose"
              rows={4}
              maxLength={PURPOSE_MAX}
              value={form.purpose}
              onChange={update("purpose")}
              placeholder={`Jelaskan agenda kegiatan secara ringkas (minimal ${PURPOSE_MIN} karakter).`}
              aria-invalid={Boolean(errors.purpose)}
              aria-describedby={errors.purpose ? "purpose-error" : undefined}
              required
            />
            {errors.purpose ? (
              <p id="purpose-error" className="text-body-sm text-danger">
                {errors.purpose}
              </p>
            ) : null}
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button asChild variant="outline" size="lg">
            <Link href="/dashboard/reservations">Kembali</Link>
          </Button>
          <SubmitButton disabled={Boolean(clash)} />
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24">
        <section className="rounded-xl border border-border bg-card p-5 shadow-card" aria-live="polite">
          <h2 className="mb-3 flex items-center gap-2 text-headline-sm text-foreground">
            <Clock className="size-5 text-primary" aria-hidden="true" />
            Ketersediaan
          </h2>
          {!availabilityKey ? (
            <p className="text-body-sm text-muted-foreground">Pilih fasilitas dan tanggal untuk melihat jam yang terpakai.</p>
          ) : !current ? (
            <p className="flex items-center gap-2 text-body-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Memeriksa jadwal...
            </p>
          ) : current.status === "error" ? (
            <p className="text-body-sm text-danger">Ketersediaan gagal dimuat. Sistem tetap memeriksa saat dikirim.</p>
          ) : (
            <div className="space-y-3">
              {slots.length === 0 ? (
                <p className="text-body-sm text-muted-foreground">Belum ada reservasi pada tanggal ini.</p>
              ) : (
                <ul className="space-y-2">
                  {slots.map((slot) => (
                    <li
                      key={`${slot.start}-${slot.end}`}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm",
                        clash === slot ? "border-danger bg-danger/5" : "border-border",
                      )}
                    >
                      <span className="font-medium tabular-nums">
                        {slot.start}–{slot.end}
                      </span>
                      <ReservationStatusBadge status={slot.status} />
                    </li>
                  ))}
                </ul>
              )}
              {timeChosen ? (
                clash ? (
                  <p className="flex items-start gap-2 rounded-lg bg-danger/10 p-3 text-body-sm text-danger">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    Jadwal {form.startTime}–{form.endTime} bentrok dengan reservasi {clash.start}–{clash.end}. Pilih waktu lain.
                  </p>
                ) : (
                  <p className="flex items-start gap-2 rounded-lg bg-success/10 p-3 text-body-sm text-success">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    Jadwal {form.startTime}–{form.endTime} tampak tersedia.
                  </p>
                )
              ) : null}
              <p className="text-body-sm text-muted-foreground">
                Slot terkunci untuk status Menunggu Persetujuan dan Disetujui. Pemeriksaan akhir dilakukan saat dikirim.
              </p>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-card">
          <h2 className="mb-4 flex items-center gap-2 text-headline-sm text-foreground">
            <CalendarCheck className="size-5 text-primary" aria-hidden="true" />
            Ringkasan Reservasi
          </h2>
          {facility ? (
            <FacilityImage
              key={facility.id}
              src={facility.image_url}
              alt={facility.name}
              sizes="(min-width: 1024px) 360px, 100vw"
              className="mb-4 aspect-video animate-fade-in rounded-lg"
            />
          ) : null}
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-label-sm text-muted-foreground uppercase">Fasilitas</dt>
              <dd className="mt-0.5 font-semibold text-foreground">{facility?.name ?? "—"}</dd>
              {facility ? (
                <dd className="mt-0.5 flex items-center gap-1 text-body-sm text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {facility.location}
                </dd>
              ) : null}
            </div>
            <div>
              <dt className="text-label-sm text-muted-foreground uppercase">Tanggal</dt>
              <dd className="mt-0.5 text-foreground">{form.date ? formatDateLong(form.date) : "—"}</dd>
            </div>
            <div>
              <dt className="text-label-sm text-muted-foreground uppercase">Waktu</dt>
              <dd className="mt-0.5 text-foreground">
                {timeChosen
                  ? `${form.startTime}–${form.endTime} WIB (${formatDuration(form.startTime, form.endTime)})`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-label-sm text-muted-foreground uppercase">Peserta</dt>
              <dd className="mt-0.5 flex items-center gap-1 text-foreground">
                <Users className="size-3.5 text-muted-foreground" aria-hidden="true" />
                {form.participantCount ? `${form.participantCount} orang` : "—"}
              </dd>
            </div>
          </dl>
          <p className="mt-4 border-t border-border pt-4 text-body-sm text-muted-foreground">
            Permintaan akan berstatus <span className="font-medium text-warning">Menunggu Persetujuan</span> sampai
            admin memutuskan.
          </p>
        </section>
      </aside>
    </form>
  );
}
