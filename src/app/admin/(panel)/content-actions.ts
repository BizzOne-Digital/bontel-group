"use server";

import { revalidatePath, updateTag } from "next/cache";
import { Types, type Model } from "mongoose";
import { z } from "zod";
import { adminAction } from "@/lib/auth/admin";
import { connectDB } from "@/lib/db/connect";
import { audit, sanitizeRichText } from "@/lib/security";
import { cleanupReplacedImages, collectUploadUrls, isUploadReferenced } from "@/lib/uploads/store";
import { parseUploadUrl } from "@/lib/uploads/validate";
import { ContactMessage, FAQ, Gallery, HomepageContent, Page, Service, SiteSettings, Testimonial } from "@/models/Content";
import { StoredUpload } from "@/models/Upload";
import { DEFAULT_HOME_SECTIONS, MANAGED_PAGES } from "@/lib/defaults";
import { ICON_NAMES } from "@/components/shared/Icon";
import { fieldErrors } from "@/validations";

const str = (max: number) => z.string().trim().max(max);
const img = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || v.startsWith("/api/uploads/") || v.startsWith("/images/") || v.startsWith("https://"), "Invalid image URL");
const icon = z.string().refine((v) => ICON_NAMES.includes(v), "Unknown icon");
const url = z.string().trim().max(300).refine((v) => v === "" || /^https:\/\//.test(v), "Must start with https://");

const SECTION_SCHEMAS = {
  brand: z.object({ name: str(80).min(1), tagline: str(80), logoUrl: img, logoDarkUrl: img, faviconUrl: img }),
  announcement: z.object({ enabled: z.boolean(), messages: z.array(z.object({ icon, text: str(120).min(1) })).max(4) }),
  hero: z.object({
    eyebrow: str(80),
    headingPrimary: str(40).min(1),
    headingAccent: str(40),
    description: str(400),
    searchPlaceholder: str(100),
    desktopImage: img,
    mobileImage: img,
    features: z.array(z.object({ icon, label: str(60).min(1) })).max(6),
  }),
  contact: z.object({ businessName: str(120), email: z.string().trim().email(), phone: str(40), website: str(120) }),
  footer: z.object({ description: str(500), social: z.array(z.object({ platform: str(40).min(1), url: url.refine((v) => v !== "", "Required") })).max(8) }),
  seo: z.object({
    defaultTitle: str(120).min(1),
    titleTemplate: str(80).refine((v) => v.includes("%s"), "Template must include %s"),
    description: str(300),
    ogImage: img,
  }),
  commerce: z.object({
    currency: z.enum(["CAD", "USD"]),
    taxRatePercent: z.number().min(0).max(30),
    taxLabel: str(40),
    shippingMethods: z
      .array(z.object({ id: z.string().regex(/^[a-z0-9-]{1,30}$/), label: str(80).min(1), priceCents: z.number().int().min(0).max(1_000_000), freeOverCents: z.number().int().min(0).optional() }))
      .min(1)
      .max(8),
    paymentMethodsShown: z.array(z.enum(["visa", "mastercard", "amex", "applepay", "googlepay"])).max(6),
    reservationMinutes: z.number().int().min(30).max(120),
  }),
  nav: z.object({ showPricing: z.boolean(), showTestimonials: z.boolean() }),
} as const;

export type SettingsSection = keyof typeof SECTION_SCHEMAS;

export async function saveSettingsSection(section: SettingsSection, raw: unknown) {
  return adminAction<undefined>(async (admin) => {
    const schema = SECTION_SCHEMAS[section];
    if (!schema) return { ok: false, error: "Unknown settings section" };
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid values", fieldErrors: fieldErrors(parsed.error) };
    await connectDB();
    const before = await SiteSettings.findOne({ key: "main" }).lean();
    const beforeSection = (before?.data as Record<string, unknown> | undefined)?.[section];
    await SiteSettings.updateOne({ key: "main" }, { $set: { [`data.${section}`]: parsed.data } }, { upsert: true });
    await cleanupReplacedImages(collectUploadUrls(beforeSection), collectUploadUrls(parsed.data));
    await audit(admin, "settings.update", "SiteSettings", section);
    updateTag("settings");
    revalidatePath("/", "layout");
    return { ok: true, message: "Settings saved." };
  });
}

const homeSectionSchema = z.array(
  z.object({
    key: z.enum(DEFAULT_HOME_SECTIONS.map((s) => s.key) as [string, ...string[]]),
    enabled: z.boolean(),
    order: z.number().int().min(0).max(100),
    content: z.record(z.string(), z.string().max(2000)),
  })
);

export async function saveHomeSections(raw: unknown) {
  return adminAction<undefined>(async (admin) => {
    const parsed = homeSectionSchema.safeParse(raw);
    if (!parsed.success) return { ok: false, error: "Invalid homepage sections" };
    for (const s of parsed.data) {
      if (s.content.image && !img.safeParse(s.content.image).success) return { ok: false, error: "Invalid image URL" };
    }
    await connectDB();
    const before = await HomepageContent.findOne({ key: "home" }).lean();
    await HomepageContent.updateOne({ key: "home" }, { sections: parsed.data }, { upsert: true });
    await cleanupReplacedImages(collectUploadUrls(before?.sections), collectUploadUrls(parsed.data));
    await audit(admin, "homepage.update", "HomepageContent", "home");
    updateTag("homepage");
    revalidatePath("/");
    return { ok: true, message: "Homepage saved." };
  });
}

const pageSchema = z.object({
  title: str(120).min(1),
  intro: str(400),
  body: z.string().max(200_000),
  bannerImage: img,
  status: z.enum(["draft", "published"]),
  seoTitle: str(120),
  seoDescription: str(300),
});

export async function savePage(slug: string, raw: unknown) {
  return adminAction<undefined>(async (admin) => {
    if (!MANAGED_PAGES.some((p) => p.slug === slug)) return { ok: false, error: "Unknown page" };
    const parsed = pageSchema.safeParse(raw);
    if (!parsed.success) return { ok: false, error: "Please check the page fields.", fieldErrors: fieldErrors(parsed.error) };
    await connectDB();
    const before = await Page.findOne({ slug }).lean();
    const data = { ...parsed.data, body: sanitizeRichText(parsed.data.body) };
    await Page.updateOne({ slug }, { ...data, slug }, { upsert: true, runValidators: true });
    await cleanupReplacedImages([before?.bannerImage, ...collectUploadUrls(before?.body)], [data.bannerImage, ...collectUploadUrls(data.body)]);
    await audit(admin, "page.update", "Page", slug, { status: data.status });
    updateTag("pages");
    updateTag(`page-${slug}`);
    revalidatePath(`/${slug}`);
    return { ok: true, message: data.status === "published" ? "Page published." : "Draft saved (not visible publicly)." };
  });
}

// ---------- Generic collections: services, testimonials, faqs, gallery ----------

const COLLECTIONS = {
  services: {
    model: Service as unknown as Model<Record<string, unknown>>,
    tag: "services",
    paths: ["/services"],
    images: ["image"],
    schema: z.object({ title: str(120).min(1), summary: str(400), body: str(5000), icon, image: img, order: z.number().int().min(0).max(1000), visible: z.boolean() }),
  },
  testimonials: {
    model: Testimonial as unknown as Model<Record<string, unknown>>,
    tag: "testimonials",
    paths: ["/testimonials", "/"],
    images: ["image"],
    schema: z.object({ name: str(120).min(1), role: str(120), quote: str(1500).min(5), image: img, verified: z.boolean(), visible: z.boolean(), order: z.number().int().min(0).max(1000) }),
  },
  faqs: {
    model: FAQ as unknown as Model<Record<string, unknown>>,
    tag: "faqs",
    paths: ["/faq", "/"],
    images: [],
    schema: z.object({ question: str(300).min(3), answer: str(4000).min(2), group: str(60), order: z.number().int().min(0).max(1000), visible: z.boolean() }),
  },
  gallery: {
    model: Gallery as unknown as Model<Record<string, unknown>>,
    tag: "gallery",
    paths: [],
    images: ["image"],
    schema: z.object({ title: str(120), image: img.refine((v) => v !== "", "Image required"), alt: str(200), order: z.number().int().min(0).max(1000), visible: z.boolean() }),
  },
} as const;

export type CollectionKind = keyof typeof COLLECTIONS;

export async function saveCollectionItem(kind: CollectionKind, id: string | null, raw: unknown) {
  return adminAction<undefined>(async (admin) => {
    const cfg = COLLECTIONS[kind];
    if (!cfg) return { ok: false, error: "Unknown collection" };
    const parsed = cfg.schema.safeParse(raw);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid values", fieldErrors: fieldErrors(parsed.error) };
    if (kind === "testimonials" && (parsed.data as { visible: boolean; verified: boolean }).visible && !(parsed.data as { verified: boolean }).verified) {
      return { ok: false, error: "Only testimonials confirmed as real (verified) can be published." };
    }
    await connectDB();
    if (id) {
      if (!Types.ObjectId.isValid(id)) return { ok: false, error: "Invalid id" };
      const before = await cfg.model.findById(id).lean();
      await cfg.model.updateOne({ _id: id }, parsed.data, { runValidators: true });
      await cleanupReplacedImages(cfg.images.map((k) => before?.[k] as string), cfg.images.map((k) => (parsed.data as unknown as Record<string, string>)[k]));
    } else {
      await cfg.model.create(parsed.data);
    }
    await audit(admin, `${kind}.save`, kind, id ?? "new");
    updateTag(cfg.tag);
    cfg.paths.forEach((p) => revalidatePath(p));
    revalidatePath(`/admin/${kind}`);
    return { ok: true, message: "Saved." };
  });
}

export async function deleteCollectionItem(kind: CollectionKind, id: string) {
  return adminAction<undefined>(async (admin) => {
    const cfg = COLLECTIONS[kind];
    if (!cfg || !Types.ObjectId.isValid(id)) return { ok: false, error: "Invalid request" };
    await connectDB();
    const doc = await cfg.model.findByIdAndDelete(id).lean();
    await cleanupReplacedImages(cfg.images.map((k) => doc?.[k] as string), []);
    await audit(admin, `${kind}.delete`, kind, id);
    updateTag(cfg.tag);
    cfg.paths.forEach((p) => revalidatePath(p));
    revalidatePath(`/admin/${kind}`);
    return { ok: true, message: "Deleted." };
  });
}

// ---------- Contact messages ----------

export async function setMessageStatus(id: string, status: "new" | "read" | "archived" | "delete") {
  return adminAction<undefined>(async (admin) => {
    if (!Types.ObjectId.isValid(id)) return { ok: false, error: "Invalid id" };
    await connectDB();
    if (status === "delete") {
      await ContactMessage.deleteOne({ _id: id });
      await audit(admin, "message.delete", "ContactMessage", id);
    } else await ContactMessage.updateOne({ _id: id }, { status });
    revalidatePath("/admin/messages");
    return { ok: true };
  });
}

// ---------- Media library ----------

export async function deleteMedia(url: string) {
  return adminAction<undefined>(async (admin) => {
    const parsed = parseUploadUrl(url);
    if (!parsed) return { ok: false, error: "Invalid media URL" };
    if (await isUploadReferenced(url)) return { ok: false, error: "This image is still used on the website. Remove it from content first." };
    await connectDB();
    await StoredUpload.deleteOne(parsed);
    await audit(admin, "upload.delete", "StoredUpload", parsed.filename);
    revalidatePath("/admin/media");
    return { ok: true, message: "Image deleted." };
  });
}
