import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format integer minor units (cents) as a currency string. */
export function formatMoney(cents: number, currency = "CAD") {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency }).format((cents || 0) / 100);
}

/** Parse a user-entered dollar amount into integer cents without float drift. */
export function toCents(value: string | number): number {
  const s = String(value).trim().replace(/[^0-9.]/g, "");
  if (!s) return 0;
  const [whole, frac = ""] = s.split(".");
  return Number(whole || 0) * 100 + Number((frac + "00").slice(0, 2));
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function escapeRegex(input: string) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("en-CA", { dateStyle: "medium" }).format(new Date(value));
}

export const PLACEHOLDER_IMAGE = "/images/placeholder-product.svg";

/** Only accept image URLs we can actually serve; legacy local upload paths fall back. */
export function safeImage(url?: string | null, fallback = PLACEHOLDER_IMAGE) {
  if (!url) return fallback;
  if (url.startsWith("/api/uploads/") || url.startsWith("/images/")) return url;
  if (url.startsWith("https://")) return url;
  return fallback;
}
