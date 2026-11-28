import { describe, expect, it } from "vitest";
import { validateLogin, validateRegister } from "./auth";

const validRegister = {
  fullName: "  Ridho   Pratama ",
  email: " Ridho@Contoh.ac.id ",
  password: "rahasia123",
  confirmPassword: "rahasia123",
};

describe("validateRegister", () => {
  it("menormalkan input valid", () => {
    const result = validateRegister(validRegister);
    expect(result).toEqual({
      ok: true,
      data: { fullName: "Ridho Pratama", email: "ridho@contoh.ac.id", password: "rahasia123" },
    });
  });

  it("mengabaikan field role dari browser", () => {
    const result = validateRegister({ ...validRegister, role: "admin" } as typeof validRegister);
    expect(result.ok && "role" in result.data).toBe(false);
  });

  it("menolak nama pendek, email salah, sandi pendek, dan konfirmasi berbeda", () => {
    const result = validateRegister({ fullName: "Al", email: "bukan-email", password: "123", confirmPassword: "1234" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.fieldErrors).sort()).toEqual(["confirmPassword", "email", "fullName", "password"]);
    }
  });

  it("mewajibkan semua field", () => {
    const result = validateRegister({ fullName: "", email: "", password: "", confirmPassword: "" });
    expect(result.ok).toBe(false);
  });
});

describe("validateLogin", () => {
  it("menerima email dan sandi", () => {
    expect(validateLogin({ email: "A@B.co", password: "x" })).toEqual({ ok: true, data: { email: "a@b.co", password: "x" } });
  });

  it("menolak field kosong atau email salah", () => {
    const result = validateLogin({ email: "salah", password: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.fieldErrors).sort()).toEqual(["email", "password"]);
  });
});
