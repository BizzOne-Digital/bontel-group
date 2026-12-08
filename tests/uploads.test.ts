import { describe, expect, it } from "vitest";
import {
  MAX_UPLOAD_BYTES,
  isSafeFilename,
  isUploadFolder,
  parseUploadUrl,
  sniffImageType,
  validateImageBuffer,
} from "@/lib/uploads/validate";

// 1x1 PNG
const PNG = Buffer.from(
  "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6300010000000500010d0a2db40000000049454e44ae426082",
  "hex"
);
const GIF = Buffer.from("47494638396101000100800000000000ffffff21f90401000000002c00000000010001000002024401003b", "hex");

describe("upload validation", () => {
  it("whitelists folders", () => {
    expect(isUploadFolder("products")).toBe(true);
    expect(isUploadFolder("../products")).toBe(false);
    expect(isUploadFolder("public")).toBe(false);
  });

  it("rejects path traversal and unsafe filenames", () => {
    const good = `${"a".repeat(32)}.webp`;
    expect(isSafeFilename(good)).toBe(true);
    for (const bad of ["../etc/passwd", "..%2f..%2fsecret", `a/${good}`, `a\\${good}`, "x.svg", `${"A".repeat(32)}.png`, `${"a".repeat(32)}.png.exe`, ""]) {
      expect(isSafeFilename(bad)).toBe(false);
    }
  });

  it("detects real image types from magic bytes", () => {
    expect(sniffImageType(PNG)).toBe("image/png");
    expect(sniffImageType(GIF)).toBe("image/gif");
    expect(sniffImageType(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>"))).toBeNull();
    expect(sniffImageType(Buffer.from("%PDF-1.7 aaaaaaaa"))).toBeNull();
  });

  it("validates a real PNG and reads dimensions", () => {
    const r = validateImageBuffer(PNG, "image/png");
    expect(r).toMatchObject({ ok: true, mimeType: "image/png", ext: "png", width: 1, height: 1 });
  });

  it("rejects spoofed MIME types, empty and oversized files", () => {
    expect(validateImageBuffer(PNG, "image/jpeg").ok).toBe(false);
    expect(validateImageBuffer(Buffer.alloc(0)).ok).toBe(false);
    const big = Buffer.concat([PNG, Buffer.alloc(MAX_UPLOAD_BYTES)]);
    expect(validateImageBuffer(big).ok).toBe(false);
  });

  it("rejects corrupted image data with a valid signature", () => {
    const corrupt = Buffer.concat([PNG.subarray(0, 8), Buffer.from("garbage-data-here")]);
    expect(validateImageBuffer(corrupt).ok).toBe(false);
  });

  it("parses only valid upload URLs", () => {
    const f = `${"b".repeat(32)}.jpg`;
    expect(parseUploadUrl(`/api/uploads/gallery/${f}`)).toEqual({ folder: "gallery", filename: f });
    expect(parseUploadUrl(`/api/uploads/secret/${f}`)).toBeNull();
    expect(parseUploadUrl(`/api/uploads/gallery/../${f}`)).toBeNull();
  });
});
