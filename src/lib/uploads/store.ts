import "server-only";
import { randomBytes } from "node:crypto";
import { connectDB } from "@/lib/db/connect";
import { StoredUpload } from "@/models/Upload";
import { Product } from "@/models/Product";
import { Category } from "@/models/Category";
import { Gallery, HomepageContent, Page, Service, SiteSettings, Testimonial } from "@/models/Content";
import { escapeRegex } from "@/utils";
import { parseUploadUrl, uploadUrl, validateImageBuffer, type UploadFolder } from "./validate";

export async function saveImage(buf: Buffer, folder: UploadFolder, uploadedBy: string, declaredMime?: string) {
  const check = validateImageBuffer(buf, declaredMime);
  if (!check.ok) return check;
  await connectDB();
  const filename = `${randomBytes(16).toString("hex")}.${check.ext}`;
  await StoredUpload.create({
    folder,
    filename,
    mimeType: check.mimeType,
    size: buf.length,
    width: check.width,
    height: check.height,
    data: buf,
    uploadedBy,
  });
  return { ok: true as const, url: uploadUrl(folder, filename), filename, size: buf.length, folder };
}

/** True when any content document still references this upload URL. */
export async function isUploadReferenced(url: string, ignore?: { model: string; id: string }) {
  await connectDB();
  const rx = new RegExp(escapeRegex(url));
  const not = (model: string) => (ignore?.model === model ? { _id: { $ne: ignore.id } } : {});
  const checks = await Promise.all([
    Product.exists({ ...not("Product"), $or: [{ image: url }, { gallery: url }, { description: rx }] }),
    Category.exists({ ...not("Category"), image: url }),
    Page.exists({ ...not("Page"), $or: [{ bannerImage: url }, { body: rx }] }),
    Service.exists({ ...not("Service"), image: url }),
    Testimonial.exists({ ...not("Testimonial"), image: url }),
    Gallery.exists({ ...not("Gallery"), image: url }),
  ]);
  if (checks.some(Boolean)) return true;
  // Settings and homepage store mixed JSON: check their serialized form.
  const [settings, home] = await Promise.all([
    ignore?.model === "SiteSettings" ? null : SiteSettings.findOne({ key: "main" }).lean(),
    ignore?.model === "HomepageContent" ? null : HomepageContent.findOne({ key: "home" }).lean(),
  ]);
  return JSON.stringify(settings ?? {}).includes(url) || JSON.stringify(home ?? {}).includes(url);
}

/** Delete an upload only if nothing references it. Call AFTER the referencing document was saved. */
export async function deleteUploadIfUnused(url: string | undefined | null) {
  if (!url) return false;
  const parsed = parseUploadUrl(url);
  if (!parsed) return false;
  if (await isUploadReferenced(url)) return false;
  await StoredUpload.deleteOne(parsed);
  return true;
}

/** After a document update, remove uploads that were dropped from it and are unused elsewhere. */
export async function cleanupReplacedImages(before: (string | undefined | null)[], after: (string | undefined | null)[]) {
  const keep = new Set(after.filter(Boolean));
  const removed = [...new Set(before.filter((u): u is string => Boolean(u) && !keep.has(u)))];
  for (const url of removed) {
    try {
      await deleteUploadIfUnused(url);
    } catch (err) {
      console.error("[uploads] cleanup failed", url, err);
    }
  }
}

/** Collect all /api/uploads URLs inside an arbitrary JSON value (for settings/homepage diffs). */
export function collectUploadUrls(value: unknown): string[] {
  const out = new Set<string>();
  const s = JSON.stringify(value ?? "");
  for (const m of s.matchAll(/\/api\/uploads\/[a-z]+\/[a-f0-9]{32}\.(?:jpg|png|webp|gif|avif)/g)) out.add(m[0]);
  return [...out];
}
