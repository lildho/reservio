"use client";

import Link from "next/link";
import { useActionState } from "react";
import { describedBy, FormField } from "@/components/auth/form-field";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { InfoCallout } from "@/components/shared/info-callout";
import { Input } from "@/components/ui/input";
import { register, type AuthFormState } from "@/lib/auth/actions";
import { EMAIL_MAX_LENGTH, FULL_NAME_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/validations/auth";

const initialState: AuthFormState = { status: "idle" };

export function RegisterForm() {
  const [state, formAction] = useActionState(register, initialState);
  const errors = state.fieldErrors ?? {};
  const hasFieldErrors = Object.keys(errors).length > 0;
  const passwordHint = `Minimal ${PASSWORD_MIN_LENGTH} karakter.`;

  return (
    <form action={formAction} noValidate className="space-y-5">
      {state.message ? (
        <InfoCallout tone="danger" title="Pendaftaran gagal">
          {state.message}
        </InfoCallout>
      ) : hasFieldErrors ? (
        <InfoCallout tone="danger" title="Terdapat data yang belum sesuai">
          Lengkapi semua bidang bertanda wajib dengan benar.
        </InfoCallout>
      ) : null}

      <FormField id="fullName" label="Nama lengkap" required error={errors.fullName}>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          placeholder="cth. Ridho Pratama"
          maxLength={FULL_NAME_MAX_LENGTH}
          defaultValue={state.values?.fullName}
          aria-invalid={Boolean(errors.fullName)}
          aria-describedby={describedBy("fullName", errors.fullName)}
          required
        />
      </FormField>

      <FormField id="email" label="Email" required error={errors.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nama@contoh.ac.id"
          maxLength={EMAIL_MAX_LENGTH}
          defaultValue={state.values?.email}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={describedBy("email", errors.email)}
          required
        />
      </FormField>

      <FormField id="password" label="Kata sandi" required error={errors.password} hint={passwordHint}>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          placeholder={`Minimal ${PASSWORD_MIN_LENGTH} karakter`}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={describedBy("password", errors.password, passwordHint)}
          required
        />
      </FormField>

      <FormField id="confirmPassword" label="Konfirmasi kata sandi" required error={errors.confirmPassword}>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Ulangi kata sandi Anda"
          aria-invalid={Boolean(errors.confirmPassword)}
          aria-describedby={describedBy("confirmPassword", errors.confirmPassword)}
          required
        />
      </FormField>

      <div className="pt-2">
        <SubmitButton pendingLabel="Membuat akun…">Buat Akun</SubmitButton>
      </div>

      <p className="pt-4 text-center text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Masuk
        </Link>
      </p>
    </form>
  );
}
