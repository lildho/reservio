import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TEST_ACCOUNTS, anonClient, signedInClient, type DbClient } from "./helpers";

/**
 * Storage policies for bucket `facility-images`
 * (supabase/migrations/20261128000100_facility_images_storage.sql).
 */

const BUCKET = "facility-images";
// 1×1 transparent PNG.
const PNG = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="),
  (char) => char.charCodeAt(0),
);

let anon: DbClient;
let user: DbClient;
let admin: DbClient;
const uploaded: string[] = [];
const testPath = (label: string) => `rls-test/${label}-${crypto.randomUUID()}.png`;

beforeAll(async () => {
  anon = anonClient();
  ({ client: user } = await signedInClient(TEST_ACCOUNTS.userA));
  ({ client: admin } = await signedInClient(TEST_ACCOUNTS.admin));
  const { data: isAdmin } = await admin.rpc("is_admin");
  if (isAdmin !== true) throw new Error(`Akun ${TEST_ACCOUNTS.admin.email} belum admin.`);
});

afterAll(async () => {
  if (uploaded.length > 0) await admin.storage.from(BUCKET).remove(uploaded);
});

describe("storage facility-images", () => {
  it("anon dan user tidak dapat mengunggah foto", async () => {
    for (const client of [anon, user]) {
      const { data, error } = await client.storage.from(BUCKET).upload(testPath("denied"), PNG, {
        contentType: "image/png",
      });
      expect(data).toBeNull();
      expect(error).not.toBeNull();
    }
  });

  it("admin dapat mengunggah, file dapat dibaca publik, lalu dihapus", async () => {
    const path = testPath("admin");
    const { error } = await admin.storage.from(BUCKET).upload(path, PNG, { contentType: "image/png" });
    expect(error).toBeNull();
    uploaded.push(path);

    const { data } = anon.storage.from(BUCKET).getPublicUrl(path);
    const response = await fetch(data.publicUrl);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("image/png");

    const removed = await admin.storage.from(BUCKET).remove([path]);
    expect(removed.error).toBeNull();
    expect(removed.data).toHaveLength(1);
    uploaded.splice(uploaded.indexOf(path), 1);
  });

  it("user tidak dapat menghapus atau me-list foto milik admin", async () => {
    const path = testPath("protected");
    const { error } = await admin.storage.from(BUCKET).upload(path, PNG, { contentType: "image/png" });
    expect(error).toBeNull();
    uploaded.push(path);

    const removed = await user.storage.from(BUCKET).remove([path]);
    // RLS hides the row: the API reports success with zero deleted objects.
    expect(removed.data ?? []).toHaveLength(0);
    const listed = await user.storage.from(BUCKET).list("rls-test");
    expect(listed.data ?? []).toHaveLength(0);

    const stillThere = await fetch(anon.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
    expect(stillThere.status).toBe(200);
  });

  it("bucket menolak tipe file selain PNG/JPEG/WebP", async () => {
    const path = `rls-test/${crypto.randomUUID()}.svg`;
    const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>");
    const { data, error } = await admin.storage.from(BUCKET).upload(path, svg, { contentType: "image/svg+xml" });
    if (data) uploaded.push(path);
    expect(error).not.toBeNull();
  });
});
