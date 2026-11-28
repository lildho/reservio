/** Maps Supabase Auth errors to safe, localized messages (no internal detail). */
export function authErrorMessage(error: { code?: string; status?: number; message?: string } | null | undefined): string {
  switch (error?.code) {
    case "invalid_credentials":
      return "Email atau kata sandi salah.";
    case "user_already_exists":
    case "email_exists":
      return "Email sudah terdaftar. Silakan masuk.";
    case "weak_password":
      return "Kata sandi terlalu lemah. Gunakan kombinasi yang lebih kuat.";
    case "email_address_invalid":
      return "Alamat email tidak dapat digunakan.";
    case "email_not_confirmed":
      return "Email belum dikonfirmasi.";
    case "signup_disabled":
      return "Pendaftaran akun sedang dinonaktifkan.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
  }
  if (error?.status === 429) return "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
  return "Terjadi kesalahan saat memproses permintaan. Silakan coba lagi.";
}
