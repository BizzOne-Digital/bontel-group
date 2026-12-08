import { z } from "zod";
import { CONDITIONS } from "@/types";

const trimmed = (max: number) => z.string().trim().max(max);

export const contactSchema = z.object({
  name: trimmed(120).min(2, "Please enter your full name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(200),
  phone: trimmed(40).optional().or(z.literal("")),
  subject: trimmed(160).min(2, "Please add a subject"),
  partNumber: trimmed(120).optional().or(z.literal("")),
  message: trimmed(5000).min(10, "Please include a few details (10+ characters)"),
  website: z.string().max(0).optional().or(z.literal("")), // honeypot
  startedAt: z.coerce.number().optional(),
});

export const registerSchema = z.object({
  name: trimmed(120).min(2, "Enter your name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(200),
  password: z
    .string()
    .min(10, "Use at least 10 characters")
    .max(200)
    .regex(/[A-Za-z]/, "Include a letter")
    .regex(/[0-9]/, "Include a number"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password").max(200),
});

export const addressSchema = z.object({
  fullName: trimmed(120).min(2, "Required"),
  phone: trimmed(40).optional().or(z.literal("")),
  line1: trimmed(200).min(3, "Required"),
  line2: trimmed(200).optional().or(z.literal("")),
  city: trimmed(100).min(2, "Required"),
  province: trimmed(60).min(2, "Required"),
  postalCode: trimmed(20).min(3, "Required"),
  country: trimmed(2).default("CA"),
});

export const checkoutSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  name: trimmed(120).min(2, "Required"),
  phone: trimmed(40).optional().or(z.literal("")),
  shipping: addressSchema,
  billingSameAsShipping: z.boolean().default(true),
  billing: addressSchema.optional(),
  shippingMethod: z.string().min(1).max(40),
  items: z
    .array(z.object({ productId: z.string().regex(/^[a-f0-9]{24}$/i), quantity: z.number().int().min(1).max(99) }))
    .min(1, "Your cart is empty")
    .max(50),
});

const objectId = z.string().regex(/^[a-f0-9]{24}$/i);
const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || v.startsWith("/api/uploads/") || v.startsWith("/images/") || v.startsWith("https://"), "Invalid image URL");

export const productSchema = z
  .object({
    name: trimmed(200).min(2, "Name is required"),
    slug: trimmed(120).regex(/^[a-z0-9-]*$/, "Lowercase letters, numbers and dashes only").optional().or(z.literal("")),
    sku: trimmed(60).min(1, "SKU is required").regex(/^[A-Za-z0-9._-]+$/, "Letters, numbers, dot, dash, underscore"),
    mpn: trimmed(80).optional().or(z.literal("")),
    brand: trimmed(80).optional().or(z.literal("")),
    category: objectId.optional().or(z.literal("")),
    shortDescription: trimmed(500).optional().or(z.literal("")),
    description: trimmed(20000).optional().or(z.literal("")),
    condition: z.enum(CONDITIONS),
    conditionNotes: trimmed(3000).optional().or(z.literal("")),
    priceCents: z.number().int().min(0).max(100_000_000),
    stock: z.number().int().min(0).max(1_000_000),
    lowStockThreshold: z.number().int().min(0).max(10000).default(2),
    image: imageUrl.optional().or(z.literal("")),
    gallery: z.array(imageUrl).max(20).default([]),
    specifications: z.array(z.object({ label: trimmed(80).min(1), value: trimmed(300).min(1) })).max(60).default([]),
    compatibility: z
      .array(
        z.object({
          yearFrom: z.number().int().min(1900).max(2100).optional(),
          yearTo: z.number().int().min(1900).max(2100).optional(),
          make: trimmed(60).min(1),
          model: trimmed(80).min(1),
          trim: trimmed(80).optional().or(z.literal("")),
          notes: trimmed(300).optional().or(z.literal("")),
        })
      )
      .max(200)
      .default([]),
    packageContents: trimmed(2000).optional().or(z.literal("")),
    weightKg: z.number().min(0).max(10000).optional(),
    dimensions: trimmed(120).optional().or(z.literal("")),
    featured: z.boolean().default(false),
    status: z.enum(["draft", "published", "archived"]),
    seoTitle: trimmed(120).optional().or(z.literal("")),
    seoDescription: trimmed(300).optional().or(z.literal("")),
  })
  .refine((p) => p.compatibility.every((c) => !c.yearFrom || !c.yearTo || c.yearFrom <= c.yearTo), {
    message: "Compatibility 'year from' must be before 'year to'",
    path: ["compatibility"],
  });

export type ProductInput = z.infer<typeof productSchema>;

export const categorySchema = z.object({
  name: trimmed(80).min(2),
  slug: trimmed(90).regex(/^[a-z0-9-]*$/).optional().or(z.literal("")),
  description: trimmed(500).optional().or(z.literal("")),
  image: imageUrl.optional().or(z.literal("")),
  order: z.number().int().min(0).max(1000).default(0),
  visible: z.boolean().default(true),
});

export function fieldErrors(err: z.ZodError) {
  const out: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
