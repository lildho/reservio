import { describe, expect, it } from "vitest";
import { authErrorMessage } from "@/lib/auth/errors";
import { postLoginPath } from "@/lib/auth/redirects";
import { TEST_ACCOUNTS, anonClient, signedInClient } from "./helpers";

/** TC-03 / TC-04 (prd.md §14) against Supabase Auth of the dev project. */

describe("login", () => {
  it("kredensial valid menghasilkan sesi dan tujuan sesuai role (TC-03)", async () => {
    for (const [account, home] of [
      [TEST_ACCOUNTS.userA, "/dashboard"],
      [TEST_ACCOUNTS.admin, "/admin"],
    ] as const) {
      const { client, userId } = await signedInClient(account);
      const { data: profile } = await client.from("profiles").select("role").eq("id", userId).single();
      expect(profile?.role === "admin" || profile?.role === "user").toBe(true);
      expect(postLoginPath(profile!.role as "user" | "admin", null)).toBe(home);
    }
  });

  it("password salah ditolak dengan pesan aman dan tanpa sesi (TC-04)", async () => {
    const client = anonClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: TEST_ACCOUNTS.userA.email,
      password: "password-salah-untuk-uji-tc04",
    });
    expect(data.session).toBeNull();
    expect(error?.code).toBe("invalid_credentials");
    expect(authErrorMessage(error)).toBe("Email atau kata sandi salah.");
    expect((await client.auth.getSession()).data.session).toBeNull();
  });
});
