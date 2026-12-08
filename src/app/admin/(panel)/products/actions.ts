"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { adminAction } from "@/lib/auth/admin";
import { connectDB } from "@/lib/db/connect";
import { audit } from "@/lib/security";
import { cleanupReplacedImages } from "@/lib/uploads/store";
import { Product } from "@/models/Product";
import { Category } from "@/models/Category";
import { Order } from "@/models/Order";
import { productSchema, fieldErrors, type ProductInput } from "@/validations";
import { parseCsv, toCsv } from "@/utils/csv";
import { slugify, toCents } from "@/utils";
import { CONDITIONS } from "@/types";

function refreshCatalog(id?: string) {
  updateTag("products");
  if (id) updateTag(`product-${id}`);
  revalidatePath("/admin/products");
}

async function uniqueSlug(base: string, excludeId?: string) {
  const root = slugify(base) || `part-${randomBytes(3).toString("hex")}`;
  let slug = root;
  for (let i = 2; await Product.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }); i++) slug = `${root}-${i}`;
  return slug;
}

function clean(input: ProductInput) {
  return {
    ...input,
    category: input.category || undefined,
    sku: input.sku.toUpperCase(),
    compatibility: input.compatibility.map((c) => ({ ...c, yearTo: c.yearTo ?? c.yearFrom, yearFrom: c.yearFrom ?? c.yearTo })),
  };
}

export async function saveProduct(id: string | null, raw: unknown) {
  return adminAction<{ id: string }>(async (admin) => {
    const parsed = productSchema.safeParse(raw);
    if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    await connectDB();
    const data = clean(parsed.data);
    if (data.category && !(await Category.exists({ _id: data.category }))) return { ok: false, error: "Selected category no longer exists." };

    if (id) {
      if (!Types.ObjectId.isValid(id)) return { ok: false, error: "Invalid product" };
      const before = await Product.findById(id).select("image gallery reserved").lean();
      if (!before) return { ok: false, error: "Product not found" };
      if (data.stock < (before.reserved ?? 0)) {
        return { ok: false, error: `Stock cannot be lower than ${before.reserved} units currently reserved by checkouts in progress.` };
      }
      const slug = await uniqueSlug(data.slug || data.name, id);
      await Product.updateOne({ _id: id }, { ...data, slug }, { runValidators: true });
      await cleanupReplacedImages([before.image, ...(before.gallery ?? [])], [data.image, ...data.gallery]);
      await audit(admin, "product.update", "Product", id, { sku: data.sku, status: data.status, priceCents: data.priceCents, stock: data.stock });
      refreshCatalog(id);
      return { ok: true, data: { id }, message: "Product saved." };
    }
    const slug = await uniqueSlug(data.slug || data.name);
    const created = await Product.create({ ...data, slug });
    await audit(admin, "product.create", "Product", String(created._id), { sku: data.sku });
    refreshCatalog(String(created._id));
    return { ok: true, data: { id: String(created._id) }, message: "Product created." };
  });
}

export async function duplicateProduct(id: string) {
  return adminAction<{ id: string }>(async (admin) => {
    await connectDB();
    const p = await Product.findById(id).lean();
    if (!p) return { ok: false, error: "Product not found" };
    const { _id, createdAt, updatedAt, ...rest } = p as typeof p & { createdAt?: Date; updatedAt?: Date };
    void _id; void createdAt; void updatedAt;
    const suffix = randomBytes(2).toString("hex").toUpperCase();
    const copy = await Product.create({
      ...rest,
      name: `${p.name} (Copy)`,
      sku: `${p.sku}-COPY-${suffix}`.slice(0, 60),
      slug: await uniqueSlug(`${p.slug}-copy`),
      status: "draft",
      featured: false,
      reserved: 0,
      isDemo: false,
    });
    await audit(admin, "product.duplicate", "Product", String(copy._id), { from: id });
    refreshCatalog();
    return { ok: true, data: { id: String(copy._id) }, message: "Product duplicated as a draft." };
  });
}

/** Products that appear in orders are archived, never hard-deleted, so order history stays intact. */
async function removeOne(id: string) {
  const inOrders = await Order.exists({ "items.product": id });
  if (inOrders) {
    await Product.updateOne({ _id: id }, { status: "archived", featured: false });
    return "archived" as const;
  }
  const p = await Product.findByIdAndDelete(id).lean();
  if (p) await cleanupReplacedImages([p.image, ...(p.gallery ?? [])], []);
  return "deleted" as const;
}

export async function deleteProduct(id: string) {
  return adminAction<undefined>(async (admin) => {
    if (!Types.ObjectId.isValid(id)) return { ok: false, error: "Invalid product" };
    await connectDB();
    const result = await removeOne(id);
    await audit(admin, `product.${result}`, "Product", id);
    refreshCatalog(id);
    return { ok: true, message: result === "archived" ? "Product has order history, so it was archived instead of deleted." : "Product deleted." };
  });
}

const BULK_OPS = ["publish", "unpublish", "archive", "feature", "unfeature", "delete"] as const;

export async function bulkProducts(ids: string[], op: (typeof BULK_OPS)[number]) {
  return adminAction<undefined>(async (admin) => {
    const valid = z.array(z.string().regex(/^[a-f0-9]{24}$/)).max(200).safeParse(ids);
    if (!valid.success || !BULK_OPS.includes(op)) return { ok: false, error: "Invalid selection" };
    await connectDB();
    const filter = { _id: { $in: valid.data } };
    if (op === "publish") await Product.updateMany(filter, { status: "published" });
    if (op === "unpublish") await Product.updateMany(filter, { status: "draft" });
    if (op === "archive") await Product.updateMany(filter, { status: "archived", featured: false });
    if (op === "feature") await Product.updateMany(filter, { featured: true });
    if (op === "unfeature") await Product.updateMany(filter, { featured: false });
    let archived = 0;
    if (op === "delete") for (const id of valid.data) if ((await removeOne(id)) === "archived") archived++;
    await audit(admin, `product.bulk.${op}`, "Product", undefined, { count: valid.data.length });
    for (const id of valid.data) updateTag(`product-${id}`);
    refreshCatalog();
    return { ok: true, message: `${valid.data.length} product(s) updated${archived ? ` (${archived} archived because they have orders)` : ""}.` };
  });
}

export async function adjustStock(id: string, mode: "set" | "add", amount: number, reason: string) {
  return adminAction<undefined>(async (admin) => {
    if (!Types.ObjectId.isValid(id) || !Number.isInteger(amount) || Math.abs(amount) > 1_000_000) return { ok: false, error: "Invalid stock value" };
    await connectDB();
    const p = await Product.findById(id).select("stock reserved sku");
    if (!p) return { ok: false, error: "Product not found" };
    const next = mode === "set" ? amount : p.stock + amount;
    if (next < 0) return { ok: false, error: "Stock cannot be negative." };
    if (next < (p.reserved ?? 0)) return { ok: false, error: `${p.reserved} unit(s) are reserved by checkouts in progress.` };
    // Conditional update guards against a concurrent checkout changing stock in between.
    const res = await Product.updateOne({ _id: id, stock: p.stock }, { stock: next });
    if (res.modifiedCount !== 1 && next !== p.stock) return { ok: false, error: "Stock changed meanwhile. Refresh and try again." };
    await audit(admin, "product.stock", "Product", id, { sku: p.sku, from: p.stock, to: next, reason: reason.slice(0, 200) });
    refreshCatalog(id);
    revalidatePath("/admin/inventory");
    return { ok: true, message: `Stock updated to ${next}.` };
  });
}

const CSV_COLUMNS = [
  "sku", "name", "slug", "mpn", "brand", "category", "condition", "price", "stock", "lowStockThreshold",
  "shortDescription", "description", "conditionNotes", "image", "gallery", "featured", "status", "weightKg", "dimensions", "packageContents",
] as const;

export async function exportProductsCsv() {
  return adminAction<{ csv: string }>(async () => {
    await connectDB();
    const products = await Product.find({ status: { $ne: "archived" } }).populate("category", "slug").lean();
    const rows = products.map((p) => ({
      sku: p.sku,
      name: p.name,
      slug: p.slug,
      mpn: p.mpn ?? "",
      brand: p.brand ?? "",
      category: (p.category as unknown as { slug?: string } | null)?.slug ?? "",
      condition: p.condition,
      price: (p.priceCents / 100).toFixed(2),
      stock: String(p.stock),
      lowStockThreshold: String(p.lowStockThreshold ?? 2),
      shortDescription: p.shortDescription ?? "",
      description: p.description ?? "",
      conditionNotes: p.conditionNotes ?? "",
      image: p.image ?? "",
      gallery: (p.gallery ?? []).join("|"),
      featured: p.featured ? "true" : "false",
      status: p.status,
      weightKg: p.weightKg != null ? String(p.weightKg) : "",
      dimensions: p.dimensions ?? "",
      packageContents: p.packageContents ?? "",
    }));
    return { ok: true, data: { csv: toCsv([...CSV_COLUMNS], rows) } };
  });
}

/** Validate every row first; nothing is written unless the whole file is valid (or dryRun). */
export async function importProductsCsv(text: string, dryRun: boolean) {
  return adminAction<{ created: number; updated: number; errors: { row: number; error: string }[] }>(async (admin) => {
    if (typeof text !== "string" || text.length > 5_000_000) return { ok: false, error: "File too large (max 5 MB)." };
    const rows = parseCsv(text);
    if (rows.length === 0) return { ok: false, error: "The CSV has no data rows." };
    if (rows.length > 2000) return { ok: false, error: "Import up to 2,000 rows at a time." };
    await connectDB();
    const cats = await Category.find().select("slug").lean();
    const catBySlug = new Map(cats.map((c) => [c.slug, String(c._id)]));
    const errors: { row: number; error: string }[] = [];
    const valid: ProductInput[] = [];
    const seen = new Set<string>();
    rows.forEach((r, i) => {
      const rowNo = i + 2;
      const sku = (r.sku ?? "").trim().toUpperCase();
      if (seen.has(sku)) return errors.push({ row: rowNo, error: `Duplicate SKU ${sku} in file` });
      seen.add(sku);
      if (r.category && !catBySlug.has(r.category.trim())) return errors.push({ row: rowNo, error: `Unknown category slug "${r.category}"` });
      const parsed = productSchema.safeParse({
        name: r.name,
        slug: r.slug ? slugify(r.slug) : "",
        sku,
        mpn: r.mpn,
        brand: r.brand,
        category: r.category ? catBySlug.get(r.category.trim()) : "",
        shortDescription: r.shortDescription,
        description: r.description,
        condition: CONDITIONS.includes((r.condition || "not-specified") as (typeof CONDITIONS)[number]) ? r.condition || "not-specified" : "__invalid",
        conditionNotes: r.conditionNotes,
        priceCents: toCents(r.price ?? ""),
        stock: Number.parseInt(r.stock ?? "0", 10),
        lowStockThreshold: Number.parseInt(r.lowStockThreshold || "2", 10),
        image: r.image ?? "",
        gallery: (r.gallery ?? "").split("|").map((s) => s.trim()).filter(Boolean),
        featured: r.featured?.toLowerCase() === "true",
        status: r.status || "draft",
        weightKg: r.weightKg ? Number(r.weightKg) : undefined,
        dimensions: r.dimensions,
        packageContents: r.packageContents,
      });
      if (!parsed.success) return errors.push({ row: rowNo, error: parsed.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ") });
      valid.push(parsed.data);
    });
    if (errors.length || dryRun) {
      return { ok: true, data: { created: 0, updated: 0, errors }, message: errors.length ? "Fix the errors below and re-upload." : `${valid.length} row(s) are valid and ready to import.` };
    }
    let created = 0;
    let updated = 0;
    for (const input of valid) {
      const data = clean(input);
      const existing = await Product.findOne({ sku: data.sku }).select("_id reserved").lean();
      if (existing) {
        const { slug: _slug, ...rest } = data;
        void _slug;
        await Product.updateOne({ _id: existing._id }, { ...rest, stock: Math.max(rest.stock, existing.reserved ?? 0) });
        updated++;
      } else {
        await Product.create({ ...data, slug: await uniqueSlug(data.slug || data.name) });
        created++;
      }
    }
    await audit(admin, "product.import", "Product", undefined, { created, updated });
    refreshCatalog();
    return { ok: true, data: { created, updated, errors: [] }, message: `Imported: ${created} created, ${updated} updated.` };
  });
}
