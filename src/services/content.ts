import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connectDB, toPlain } from "@/lib/db/connect";
import { FAQ, HomepageContent, Page, Service, SiteSettings, Testimonial, Gallery } from "@/models/Content";
import {
  DEFAULT_SETTINGS,
  mergeHomeSections,
  mergeSettings,
  DEFAULT_HOME_SECTIONS,
  type HomeSection,
  type SiteSettingsData,
} from "@/lib/defaults";

function logDb(where: string, err: unknown) {
  console.error(`[content:${where}]`, err instanceof Error ? err.message : err);
}

export async function getSettings(): Promise<SiteSettingsData> {
  "use cache";
  cacheTag("settings");
  try {
    await connectDB();
    const doc = await SiteSettings.findOne({ key: "main" }).lean();
    cacheLife("days");
    return mergeSettings(toPlain(doc?.data ?? {}));
  } catch (err) {
    logDb("settings", err);
    cacheLife("minutes");
    return DEFAULT_SETTINGS;
  }
}

export async function getHomeSections(): Promise<HomeSection[]> {
  "use cache";
  cacheTag("homepage");
  try {
    await connectDB();
    const doc = await HomepageContent.findOne({ key: "home" }).lean();
    cacheLife("days");
    return mergeHomeSections(toPlain(doc?.sections ?? []));
  } catch (err) {
    logDb("home", err);
    cacheLife("minutes");
    return DEFAULT_HOME_SECTIONS;
  }
}

export interface PageDTO {
  slug: string;
  title: string;
  intro?: string;
  body?: string;
  bannerImage?: string;
  status: "draft" | "published";
  seoTitle?: string;
  seoDescription?: string;
  updatedAt?: string;
}

/** Only published pages are returned to the storefront. */
export async function getPublishedPage(slug: string): Promise<PageDTO | null> {
  "use cache";
  cacheTag("pages", `page-${slug}`);
  try {
    await connectDB();
    const doc = await Page.findOne({ slug, status: "published" }).lean();
    cacheLife("days");
    return doc ? toPlain<PageDTO>(doc) : null;
  } catch (err) {
    logDb("page", err);
    cacheLife("minutes");
    return null;
  }
}

export interface FaqDTO {
  _id: string;
  question: string;
  answer: string;
  group: string;
}
export async function getFaqs(): Promise<FaqDTO[]> {
  "use cache";
  cacheTag("faqs");
  try {
    await connectDB();
    const docs = await FAQ.find({ visible: true }).sort({ order: 1, createdAt: 1 }).select("question answer group").lean();
    cacheLife("days");
    return toPlain(docs);
  } catch (err) {
    logDb("faqs", err);
    cacheLife("minutes");
    return [];
  }
}

export interface TestimonialDTO {
  _id: string;
  name: string;
  role?: string;
  quote: string;
  image?: string;
}
/** Only testimonials marked verified AND visible by an admin are published. */
export async function getTestimonials(): Promise<TestimonialDTO[]> {
  "use cache";
  cacheTag("testimonials");
  try {
    await connectDB();
    const docs = await Testimonial.find({ visible: true, verified: true })
      .sort({ order: 1, createdAt: -1 })
      .select("name role quote image")
      .lean();
    cacheLife("days");
    return toPlain(docs);
  } catch (err) {
    logDb("testimonials", err);
    cacheLife("minutes");
    return [];
  }
}

export interface ServiceDTO {
  _id: string;
  title: string;
  summary?: string;
  body?: string;
  icon: string;
  image?: string;
}
export async function getServices(): Promise<ServiceDTO[]> {
  "use cache";
  cacheTag("services");
  try {
    await connectDB();
    const docs = await Service.find({ visible: true }).sort({ order: 1 }).select("title summary body icon image").lean();
    cacheLife("days");
    return toPlain(docs);
  } catch (err) {
    logDb("services", err);
    cacheLife("minutes");
    return [];
  }
}

export interface GalleryDTO {
  _id: string;
  title?: string;
  image: string;
  alt?: string;
}
export async function getGallery(): Promise<GalleryDTO[]> {
  "use cache";
  cacheTag("gallery");
  try {
    await connectDB();
    const docs = await Gallery.find({ visible: true }).sort({ order: 1 }).select("title image alt").lean();
    cacheLife("days");
    return toPlain(docs);
  } catch (err) {
    logDb("gallery", err);
    cacheLife("minutes");
    return [];
  }
}
