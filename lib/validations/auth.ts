/**
 * Server-side validation for auth forms (client checks are only a UX aid).
 * Messages are user-facing Bahasa Indonesia.
 */

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export type ValidationResult<T, K extends string> =
  | { ok: true; data: T }
  | { ok: false; fieldErrors: FieldErrors<K> };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_MIN_LENGTH = 8;
export const FULL_NAME_MIN_LENGTH = 3;
export const FULL_NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 150;
const PASSWORD_MAX_LENGTH = 72; // bcrypt limit used by Supabase Auth

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

export type LoginInput = { email: string; password: string };
type LoginField = keyof LoginInput;

export function validateLogin(raw: { email: unknown; password: unknown }): ValidationResult<LoginInput, LoginField> {
  const email = text(raw.email).trim().toLowerCase();
  const password = text(raw.password);
  const fieldErrors: FieldErrors<LoginField> = {};

  if (!email) fieldErrors.email = "Email wajib diisi.";
  else if (!EMAIL_PATTERN.test(email) || email.length > EMAIL_MAX_LENGTH) fieldErrors.email = "Format email tidak valid.";

  if (!password) fieldErrors.password = "Kata sandi wajib diisi.";

  return Object.keys(fieldErrors).length > 0 ? { ok: false, fieldErrors } : { ok: true, data: { email, password } };
}

export type RegisterInput = { fullName: string; email: string; password: string };
type RegisterField = keyof RegisterInput | "confirmPassword";

export function validateRegister(raw: {
  fullName: unknown;
  email: unknown;
  password: unknown;
  confirmPassword: unknown;
}): ValidationResult<RegisterInput, RegisterField> {
  const fullName = text(raw.fullName).trim().replace(/\s+/g, " ");
  const email = text(raw.email).trim().toLowerCase();
  const password = text(raw.password);
  const confirmPassword = text(raw.confirmPassword);
  const fieldErrors: FieldErrors<RegisterField> = {};

  if (!fullName) fieldErrors.fullName = "Nama lengkap wajib diisi.";
  else if (fullName.length < FULL_NAME_MIN_LENGTH)
    fieldErrors.fullName = `Nama lengkap minimal ${FULL_NAME_MIN_LENGTH} karakter.`;
  else if (fullName.length > FULL_NAME_MAX_LENGTH)
    fieldErrors.fullName = `Nama lengkap maksimal ${FULL_NAME_MAX_LENGTH} karakter.`;

  if (!email) fieldErrors.email = "Email wajib diisi.";
  else if (!EMAIL_PATTERN.test(email)) fieldErrors.email = "Format email tidak valid.";
  else if (email.length > EMAIL_MAX_LENGTH) fieldErrors.email = `Email maksimal ${EMAIL_MAX_LENGTH} karakter.`;

  if (!password) fieldErrors.password = "Kata sandi wajib diisi.";
  else if (password.length < PASSWORD_MIN_LENGTH)
    fieldErrors.password = `Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter.`;
  else if (password.length > PASSWORD_MAX_LENGTH)
    fieldErrors.password = `Kata sandi maksimal ${PASSWORD_MAX_LENGTH} karakter.`;

  if (!confirmPassword) fieldErrors.confirmPassword = "Konfirmasi kata sandi wajib diisi.";
  else if (confirmPassword !== password) fieldErrors.confirmPassword = "Konfirmasi kata sandi harus sama dengan kata sandi.";

  return Object.keys(fieldErrors).length > 0
    ? { ok: false, fieldErrors }
    : { ok: true, data: { fullName, email, password } };
}
