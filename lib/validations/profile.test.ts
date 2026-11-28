import { describe, expect, it } from "vitest";
import { validateProfile } from "@/lib/validations/profile";

describe("validateProfile", () => {
  it("normalizes whitespace", () => {
    expect(validateProfile({ fullName: "  Budi   Santoso " })).toEqual({ ok: true, data: { fullName: "Budi Santoso" } });
  });
  it("rejects empty, short and long names", () => {
    expect(validateProfile({ fullName: "" }).ok).toBe(false);
    expect(validateProfile({ fullName: "Al" }).ok).toBe(false);
    expect(validateProfile({ fullName: "a".repeat(101) }).ok).toBe(false);
    expect(validateProfile({ fullName: 42 }).ok).toBe(false);
  });
});
