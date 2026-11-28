"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { describedBy, FormField } from "@/components/auth/form-field";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { InfoCallout } from "@/components/shared/info-callout";
import { Input } from "@/components/ui/input";
import { login, type AuthFormState } from "@/lib/auth/actions";

const REASON_MESSAGES: Record<string, { tone: "info" | "warning" | "danger"; title: string; body: string }> = {
  expired: {
    tone: "warning",
    title: "Sesi Anda telah berakhir",
    body: "Silakan masuk kembali untuk melanjutkan.",
  },
  profile: {
    tone: "danger",
    title: "Profil akun tidak ditemukan",
    body: "Akun Anda belum memiliki profil. Hubungi pengelola sistem.",
  },
  role: {
    tone: "danger",
    title: "Peran akun tidak valid",
    body: "Akun Anda tidak memiliki peran yang dikenali. Hubungi pengelola sistem.",
  },
};

const initialState: AuthFormState = { status: "idle" };

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";
  const reason = REASON_MESSAGES[searchParams.get("reason") ?? ""];
  const protectedRedirect = next !== "" && !reason;
  const [state, formAction] = useActionState(login, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} noValidate className="space-y-5">
      {state.message ? (
        <InfoCallout tone="danger" title="Gagal masuk">
          {state.message}
        </InfoCallout>
      ) : reason ? (
        <InfoCallout tone={reason.tone} title={reason.title}>
          {reason.body}
        </InfoCallout>
      ) : protectedRedirect ? (
        <InfoCallout title="Silakan masuk terlebih dahulu">
          Halaman yang Anda buka memerlukan akun Reservio.
        </InfoCallout>
      ) : null}

      <input type="hidden" name="next" value={next} />

      <FormField id="email" label="Email" error={errors.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nama@contoh.ac.id"
          defaultValue={state.values?.email}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={describedBy("email", errors.email)}
          required
        />
      </FormField>

      <FormField id="password" label="Kata sandi" error={errors.password}>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          placeholder="Masukkan kata sandi"
          aria-invalid={Boolean(errors.password)}
          aria-describedby={describedBy("password", errors.password)}
          required
        />
      </FormField>

      <div className="pt-2">
        <SubmitButton pendingLabel="Memproses…">Masuk</SubmitButton>
      </div>

      <p className="pt-4 text-center text-sm text-muted-foreground">
        Belum punya akun?{" "}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Daftar
        </Link>
      </p>
    </form>
  );
}
