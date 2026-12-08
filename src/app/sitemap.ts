import type { MetadataRoute } from "next";
import { getCategories, getSitemapProducts } from "@/services/catalog";
import { siteUrl } from "@/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [categories, products] = await Promise.all([getCategories(), getSitemapProducts()]);
  const staticRoutes = ["", "/about", "/services", "/shop", "/pricing", "/testimonials", "/faq", "/contact"];
  return [
    ...staticRoutes.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...categories.map((c) => ({ url: `${base}/shop/${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "daily" as const, priority: 0.6 })),
  ];
}
