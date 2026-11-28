"use client";

import { useActionState, useEffect } from "react";
import { Loader2, Lock, Save } from "lucide-react";
import { toast } from "sonner";
import { describedBy, FormField } from "@/components/auth/form-field";
import { InfoCallout } from "@/components/shared/info-callout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateProfile, type ProfileFormState } from "@/lib/profile/actions";
import { FULL_NAME_MAX_LENGTH } from "@/lib/validations/auth";

const initialState: ProfileFormState = { status: "idle" };

/** Edit full name only; email and role are shown read-only (prd.md §5, RLS column grant). */
export function ProfileForm({ fullName, email, roleLabel }: { fullName: string; email: string; roleLabel: string }) {
  const [state, formAction, pending] = useActionState(updateProfile, initialState);
  const error = state.fieldErrors?.fullName;

  useEffect(() => {
    if (state.status === "success" && state.message) toast.success(state.message);
  }, [state]);

  return (
    <form action={formAction} noValidate className="space-y-5">
      {state.status === "error" && state.message ? (
        <InfoCallout tone="danger" title="Profil belum tersimpan">
          {state.message}
        </InfoCallout>
      ) : null}
      <FormField id="fullName" label="Nama lengkap" required error={error}>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          defaultValue={state.values?.fullName ?? fullName}
          maxLength={FULL_NAME_MAX_LENGTH}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy("fullName", error)}
        />
      </FormField>
      <FormField id="email" label="Email" hint="Email akun tidak dapat diubah.">
        <div className="relative">
          <Input id="email" value={email} readOnly disabled className="pr-10" aria-describedby="email-hint" />
          <Lock
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
      </FormField>
      <FormField id="role" label="Peran" hint="Peran ditentukan oleh sistem.">
        <div className="relative">
          <Input id="role" value={roleLabel} readOnly disabled className="pr-10" aria-describedby="role-hint" />
          <Lock
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
      </FormField>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <Save data-icon="inline-start" />}
          {pending ? "Menyimpan…" : "Simpan Perubahan"}
        </Button>
      </div>
    </form>
  );
}
