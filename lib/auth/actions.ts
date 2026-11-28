"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { authErrorMessage } from "@/lib/auth/errors";
import { isAppRole, postLoginPath } from "@/lib/auth/redirects";
import { validateLogin, validateRegister } from "@/lib/validations/auth";

export type AuthFormState = {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Partial<Record<string, string>>;
  values?: Record<string, string>;
};

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = { email: field(formData, "email") };
  const parsed = validateLogin({ email: values.email, password: field(formData, "password") });
  if (!parsed.ok) return { status: "error", fieldErrors: parsed.fieldErrors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { status: "error", message: authErrorMessage(error), values };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (!profile || !isAppRole(profile.role)) {
    await supabase.auth.signOut();
    return {
      status: "error",
      message: "Profil akun tidak ditemukan atau tidak valid. Hubungi pengelola sistem.",
      values,
    };
  }

  redirect(postLoginPath(profile.role, field(formData, "next")));
}

export async function register(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  // Only these fields are read; any "role" sent by the browser is ignored and
  // the database trigger always creates role 'user' (prd.md §5).
  const values = { fullName: field(formData, "fullName"), email: field(formData, "email") };
  const parsed = validateRegister({
    ...values,
    password: field(formData, "password"),
    confirmPassword: field(formData, "confirmPassword"),
  });
  if (!parsed.ok) return { status: "error", fieldErrors: parsed.fieldErrors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.fullName } },
  });
  if (error) return { status: "error", message: authErrorMessage(error), values };

  if (!data.session) {
    // Email confirmation is still enabled in the Supabase project (decision D6).
    return {
      status: "error",
      message: "Akun dibuat, tetapi konfirmasi email masih aktif di Supabase. Nonaktifkan konfirmasi email lalu masuk.",
      values,
    };
  }

  redirect("/dashboard?auth=registered");
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login?auth=signed-out");
}
