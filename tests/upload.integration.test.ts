import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDb, startDb, stopDb } from "./setup-db";
import { StoredUpload, UploadChunk, UploadSession } from "@/models/Upload";
import { Product } from "@/models/Product";

const admin = { id: "64b000000000000000000001", email: "admin@test.ca", name: "Admin", role: "admin" as const };
let currentAdmin: typeof admin | null = admin;
vi.mock("@/lib/auth/session", () => ({ getAdminOrNull: async () => currentAdmin, getCurrentUser: async () => currentAdmin }));
vi.mock("@/lib/auth/rate-limit", () => ({ rateLimit: async () => true }));

const PNG = Buffer.from(
  "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6300010000000500010d0a2db40000000049454e44ae426082",
  "hex"
);

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  currentAdmin = admin;
  await clearDb();
});

async function upload(form: FormData, origin = "http://localhost") {
  const { POST } = await import("@/app/api/upload/route");
  return POST(new Request("http://localhost/api/upload", { method: "POST", body: form, headers: { origin, host: "localhost" } }));
}
async function serve(folder: string, filename: string, headers: Record<string, string> = {}) {
  const { GET } = await import("@/app/api/uploads/[folder]/[filename]/route");
  return GET(new Request(`http://localhost/api/uploads/${folder}/${filename}`, { headers }), { params: Promise.resolve({ folder, filename }) } as never);
}
function fd(fields: Record<string, string | Blob>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.append(k, v);
  return f;
}

describe("POST /api/upload", () => {
  it("stores a valid image in MongoDB and serves it with caching headers", async () => {
    const res = await upload(fd({ file: new Blob([PNG], { type: "image/png" }), folder: "products" }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toMatchObject({ success: true, folder: "products", size: PNG.length });
    expect(json.url).toMatch(/^\/api\/uploads\/products\/[a-f0-9]{32}\.png$/);

    const got = await serve("products", json.filename);
    expect(got.status).toBe(200);
    expect(got.headers.get("content-type")).toBe("image/png");
    expect(got.headers.get("cache-control")).toContain("immutable");
    expect(Buffer.from(await got.arrayBuffer()).equals(PNG)).toBe(true);
    const etag = got.headers.get("etag")!;
    expect((await serve("products", json.filename, { "if-none-match": etag })).status).toBe(304);
  });

  it("rejects unauthorized, cross-origin, invalid folder, wrong type and spoofed files", async () => {
    currentAdmin = null;
    expect((await upload(fd({ file: new Blob([PNG]), folder: "products" }))).status).toBe(401);
    currentAdmin = admin;
    expect((await upload(fd({ file: new Blob([PNG]), folder: "products" }), "https://evil.example")).status).toBe(403);
    expect((await upload(fd({ file: new Blob([PNG]), folder: "../public" }))).status).toBe(400);
    const svg = new Blob(["<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>"], { type: "image/svg+xml" });
    expect((await upload(fd({ file: svg, folder: "misc" }))).status).toBe(415);
    expect((await upload(fd({ file: new Blob([PNG], { type: "image/jpeg" }), folder: "misc" }))).status).toBe(415);
    expect(await StoredUpload.countDocuments()).toBe(0);
  });

  it("rejects oversized single requests", async () => {
    const big = new Blob([PNG, new Uint8Array(4 * 1024 * 1024)], { type: "image/png" });
    expect((await upload(fd({ file: big, folder: "products" }))).status).toBe(413);
  });

  it("reassembles chunked uploads, validates the result and cleans up chunks", async () => {
    const whole = PNG; // split a valid image into 3 tiny chunks
    const parts = [whole.subarray(0, 20), whole.subarray(20, 40), whole.subarray(40)];
    const base = { folder: "gallery", uploadId: "upload-1234567890abcdef", totalChunks: "3", totalSize: String(whole.length) };
    let last: Response | null = null;
    for (const [i, part] of parts.entries()) {
      last = await upload(fd({ ...base, chunkIndex: String(i), file: new Blob([part]) }));
      expect(last.status).toBe(200);
    }
    const json = await last!.json();
    expect(json).toMatchObject({ success: true, complete: true, folder: "gallery" });
    expect(await UploadChunk.countDocuments()).toBe(0);
    expect(await UploadSession.countDocuments()).toBe(0);
    expect(await StoredUpload.countDocuments()).toBe(1);
  });

  it("rejects conflicting duplicate chunks and chunks from another admin", async () => {
    const base = { folder: "gallery", uploadId: "upload-abcdef1234567890", totalChunks: "2", totalSize: "100" };
    expect((await upload(fd({ ...base, chunkIndex: "0", file: new Blob([Buffer.alloc(50, 1)]) }))).status).toBe(200);
    expect((await upload(fd({ ...base, chunkIndex: "0", file: new Blob([Buffer.alloc(50, 2)]) }))).status).toBe(409);
    currentAdmin = { ...admin, id: "64b000000000000000000002" };
    expect((await upload(fd({ ...base, chunkIndex: "1", file: new Blob([Buffer.alloc(50, 1)]) }))).status).toBe(403);
  });

  it("rejects chunk totals above 8 MB", async () => {
    const res = await upload(fd({ folder: "gallery", uploadId: "upload-9999999999999999", totalChunks: "4", totalSize: String(9 * 1024 * 1024), chunkIndex: "0", file: new Blob([PNG]) }));
    expect(res.status).toBe(400);
  });
});

describe("GET /api/uploads", () => {
  it("returns 404 for traversal attempts, bad folders and missing files", async () => {
    expect((await serve("products", "../../.env")).status).toBe(404);
    expect((await serve("products", "..%2F..%2Fsecret")).status).toBe(404);
    expect((await serve("secrets", `${"a".repeat(32)}.png`)).status).toBe(404);
    expect((await serve("products", `${"a".repeat(32)}.png`)).status).toBe(404);
  });
});

describe("image reference safety", () => {
  it("only deletes uploads that nothing references", async () => {
    const { saveImage, deleteUploadIfUnused, cleanupReplacedImages } = await import("@/lib/uploads/store");
    const a = await saveImage(PNG, "products", admin.id);
    const b = await saveImage(PNG, "products", admin.id);
    if (!a.ok || !b.ok) throw new Error("save failed");
    await Product.create({ name: "X", slug: "x", sku: "X1", priceCents: 1, stock: 1, image: a.url, gallery: [b.url] });
    await Product.create({ name: "Y", slug: "y", sku: "Y1", priceCents: 1, stock: 1, image: b.url });

    expect(await deleteUploadIfUnused(a.url)).toBe(false); // still used by X
    await Product.updateOne({ sku: "X1" }, { image: "", gallery: [] });
    await cleanupReplacedImages([a.url, b.url], []);
    expect(await StoredUpload.countDocuments({ filename: a.filename })).toBe(0); // unused -> deleted
    expect(await StoredUpload.countDocuments({ filename: b.filename })).toBe(1); // shared with Y -> kept
  });
});
