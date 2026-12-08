import { imageSize } from "image-size";

/** Pure upload validation helpers (unit tested). */

export const UPLOAD_FOLDERS = ["products", "gallery", "pages", "misc"] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
/** Stay well under Vercel's ~4.5 MB request body limit for single-request uploads. */
export const MAX_SINGLE_REQUEST_BYTES = 3.5 * 1024 * 1024;
export const CHUNK_BYTES = 2 * 1024 * 1024;
export const MAX_CHUNK_BYTES = CHUNK_BYTES + 64 * 1024;
export const MAX_CHUNKS = Math.ceil(MAX_UPLOAD_BYTES / CHUNK_BYTES);
export const MAX_DIMENSION = 12000;

export const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export function isUploadFolder(v: unknown): v is UploadFolder {
  return typeof v === "string" && (UPLOAD_FOLDERS as readonly string[]).includes(v);
}

const FILENAME_RE = /^[a-f0-9]{32}\.(jpg|png|webp|gif|avif)$/;

/** Strict filename check: rejects traversal, slashes, backslashes, encoded characters. */
export function isSafeFilename(name: unknown): name is string {
  return typeof name === "string" && name.length <= 40 && FILENAME_RE.test(name);
}

/** Detect the real image type from magic bytes — the client-declared MIME is never trusted. */
export function sniffImageType(buf: Uint8Array): string | null {
  if (buf.length < 12) return null;
  const ascii = (s: number, e: number) => String.fromCharCode(...buf.subarray(s, e));
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && ascii(1, 4) === "PNG" && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) return "image/png";
  if (ascii(0, 6) === "GIF87a" || ascii(0, 6) === "GIF89a") return "image/gif";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12);
    if (brand === "avif" || brand === "avis") return "image/avif";
  }
  return null;
}

export type ImageCheck =
  | { ok: true; mimeType: string; ext: string; width?: number; height?: number }
  | { ok: false; error: string };

export function validateImageBuffer(buf: Uint8Array, declaredMime?: string): ImageCheck {
  if (buf.length === 0) return { ok: false, error: "The file is empty." };
  if (buf.length > MAX_UPLOAD_BYTES) return { ok: false, error: "Images must be 8 MB or smaller." };
  const mime = sniffImageType(buf);
  if (!mime) return { ok: false, error: "Unsupported file. Upload a JPEG, PNG, WebP, GIF or AVIF image." };
  if (declaredMime && declaredMime !== mime && !(declaredMime === "image/jpg" && mime === "image/jpeg")) {
    return { ok: false, error: "The file contents do not match its type." };
  }
  let width: number | undefined;
  let height: number | undefined;
  try {
    const dim = imageSize(buf);
    width = dim.width;
    height = dim.height;
  } catch {
    if (mime !== "image/avif") return { ok: false, error: "The image data is invalid or corrupted." };
  }
  if (width !== undefined && height !== undefined) {
    if (width < 1 || height < 1) return { ok: false, error: "Invalid image dimensions." };
    if (width > MAX_DIMENSION || height > MAX_DIMENSION) return { ok: false, error: `Images must be at most ${MAX_DIMENSION}px on each side.` };
  }
  return { ok: true, mimeType: mime, ext: MIME_EXT[mime], width, height };
}

export function uploadUrl(folder: string, filename: string) {
  return `/api/uploads/${folder}/${filename}`;
}

export function parseUploadUrl(url: string): { folder: UploadFolder; filename: string } | null {
  const m = /^\/api\/uploads\/([a-z]+)\/([^/?#]+)$/.exec(url || "");
  if (!m || !isUploadFolder(m[1]) || !isSafeFilename(m[2])) return null;
  return { folder: m[1], filename: m[2] };
}

/** Normalize Buffer / Uint8Array / BSON Binary (returned by .lean()) into a Node Buffer. */
export function toBuffer(v: unknown): Buffer {
  if (Buffer.isBuffer(v)) return v;
  if (v instanceof Uint8Array) return Buffer.from(v.buffer, v.byteOffset, v.byteLength);
  const b = v as { buffer?: Uint8Array; position?: number } | null;
  if (b?.buffer instanceof Uint8Array) {
    const len = typeof b.position === "number" ? b.position : b.buffer.byteLength;
    return Buffer.from(b.buffer.buffer, b.buffer.byteOffset, len);
  }
  throw new Error("Unsupported binary value");
}
