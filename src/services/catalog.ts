import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { asFilter, connectDB, toPlain, type Filter } from "@/lib/db/connect";
import { Product, type ProductDoc } from "@/models/Product";
const F = (f: Filter) => asFilter<ProductDoc>(f);
import { Category } from "@/models/Category";
import { escapeRegex } from "@/utils";
import type { CategoryDTO, ProductCardDTO, ProductDTO } from "@/types";

export const CARD_FIELDS =
  "name slug sku mpn brand category condition priceCents currency stock reserved image";

/** Demo/seed products are visible only outside production unless explicitly enabled for a preview deployment. */
export function demoFilter(): Filter {
  const show = process.env.NODE_ENV !== "production" || process.env.SHOW_DEMO_PRODUCTS === "true";
  return show ? {} : { isDemo: { $ne: true } };
}

function logDb(where: string, err: unknown) {
  console.error(`[catalog:${where}]`, err instanceof Error ? err.message : err);
}

type RawCard = ProductCardDTO & { reserved?: number };
function toCard(p: RawCard): ProductCardDTO {
  const { reserved = 0, ...rest } = p;
  return { ...rest, stock: Math.max(0, (rest.stock ?? 0) - reserved) };
}

export async function getCategories(includeHidden = false): Promise<CategoryDTO[]> {
  "use cache";
  cacheTag("categories");
  try {
    await connectDB();
    const docs = await Category.find(includeHidden ? {} : { visible: true })
      .sort({ order: 1, name: 1 })
      .select("name slug description image order visible")
      .lean();
    cacheLife("hours");
    return toPlain<CategoryDTO[]>(docs);
  } catch (err) {
    logDb("categories", err);
    cacheLife("minutes");
    return [];
  }
}

export async function getCategoryBySlug(slug: string): Promise<CategoryDTO | null> {
  const all = await getCategories();
  return all.find((c) => c.slug === slug) ?? null;
}

export async function getProductList(
  kind: "featured" | "new" | "all",
  limit = 8
): Promise<ProductCardDTO[]> {
  "use cache";
  cacheTag("products");
  try {
    await connectDB();
    const q: Filter = { status: "published", ...demoFilter() };
    if (kind === "featured") q.featured = true;
    const docs = await Product.find(F(q))
      .sort({ createdAt: -1 })
      .limit(limit)
      .select(CARD_FIELDS)
      .populate("category", "name slug")
      .lean();
    cacheLife("hours");
    return toPlain<RawCard[]>(docs).map(toCard);
  } catch (err) {
    logDb("list", err);
    cacheLife("minutes");
    return [];
  }
}

export interface ShopQuery {
  q?: string;
  category?: string;
  brand?: string;
  min?: string;
  max?: string;
  condition?: string;
  availability?: string;
  year?: string;
  make?: string;
  model?: string;
  sort?: string;
  page?: string;
}

export const PAGE_SIZE = 12;

export interface ShopResult {
  items: ProductCardDTO[];
  total: number;
  page: number;
  pages: number;
}

async function buildFilter(query: ShopQuery): Promise<Filter> {
  const f: Filter = { status: "published", ...demoFilter() };
  const and: Filter[] = [];

  if (query.category) {
    const cat = await Category.findOne({ slug: String(query.category).slice(0, 100) }).select("_id").lean();
    f.category = cat?._id ?? null;
  }
  if (query.brand) f.brand = { $in: String(query.brand).split(",").slice(0, 20) };
  if (query.condition) f.condition = { $in: String(query.condition).split(",").slice(0, 10) };

  const min = Number(query.min);
  const max = Number(query.max);
  if (Number.isFinite(min) && min > 0) f.priceCents = { ...(f.priceCents as object), $gte: Math.round(min * 100) };
  if (Number.isFinite(max) && max > 0) f.priceCents = { ...(f.priceCents as object), $lte: Math.round(max * 100) };
  if (query.availability === "in-stock") and.push({ $expr: { $gt: ["$stock", { $ifNull: ["$reserved", 0] }] } });
  if (query.availability === "out-of-stock") and.push({ $expr: { $lte: ["$stock", { $ifNull: ["$reserved", 0] }] } });

  if (query.make || query.model || query.year) {
    const elem: Record<string, unknown> = {};
    if (query.make) elem.make = new RegExp(`^${escapeRegex(String(query.make).slice(0, 60))}$`, "i");
    if (query.model) elem.model = new RegExp(`^${escapeRegex(String(query.model).slice(0, 60))}$`, "i");
    const year = Number(query.year);
    if (Number.isInteger(year)) {
      elem.yearFrom = { $lte: year };
      elem.yearTo = { $gte: year };
    }
    f.compatibility = { $elemMatch: elem };
  }

  const text = String(query.q ?? "").trim().slice(0, 100);
  if (text) {
    const rx = new RegExp(escapeRegex(text), "i");
    const cats = await Category.find({ name: rx }).select("_id").lean();
    and.push({
      $or: [
        { name: rx },
        { brand: rx },
        { sku: rx },
        { mpn: rx },
        { "compatibility.make": rx },
        { "compatibility.model": rx },
        ...(cats.length ? [{ category: { $in: cats.map((c) => c._id) } }] : []),
      ],
    });
  }
  if (and.length) f.$and = and;
  return f;
}

const SORTS: Record<string, Record<string, 1 | -1>> = {
  newest: { createdAt: -1 },
  "price-asc": { priceCents: 1 },
  "price-desc": { priceCents: -1 },
  "name-asc": { name: 1 },
  "name-desc": { name: -1 },
};

/** Server-side filtered, sorted, paginated catalog query. */
export async function searchProducts(query: ShopQuery): Promise<ShopResult> {
  "use cache";
  cacheTag("products", "categories");
  cacheLife("minutes");
  try {
    await connectDB();
    const filter = await buildFilter(query);
    const page = Math.max(1, Math.min(500, Number(query.page) || 1));
    const sort = SORTS[query.sort ?? "newest"] ?? SORTS.newest;
    const [docs, total] = await Promise.all([
      Product.find(F(filter))
        .sort({ ...sort, _id: 1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .select(CARD_FIELDS)
        .populate("category", "name slug")
        .lean(),
      Product.countDocuments(F(filter)),
    ]);
    return {
      items: toPlain<RawCard[]>(docs).map(toCard),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    };
  } catch (err) {
    logDb("search", err);
    return { items: [], total: 0, page: 1, pages: 1 };
  }
}

export interface Facets {
  brands: string[];
  conditions: string[];
  makes: string[];
  models: { make: string; model: string }[];
  years: number[];
}

export async function getFacets(): Promise<Facets> {
  "use cache";
  cacheTag("products");
  try {
    await connectDB();
    const base = { status: "published", ...demoFilter() };
    const [brands, conditions, fitment] = await Promise.all([
      Product.distinct("brand", F(base)),
      Product.distinct("condition", F(base)),
      Product.aggregate<{ make: string; model: string; yearFrom?: number; yearTo?: number }>([
        { $match: base as Record<string, unknown> },
        { $unwind: "$compatibility" },
        {
          $group: {
            _id: { make: "$compatibility.make", model: "$compatibility.model" },
            yearFrom: { $min: "$compatibility.yearFrom" },
            yearTo: { $max: "$compatibility.yearTo" },
          },
        },
        { $project: { _id: 0, make: "$_id.make", model: "$_id.model", yearFrom: 1, yearTo: 1 } },
        { $sort: { make: 1, model: 1 } },
        { $limit: 2000 },
      ]),
    ]);
    const years = new Set<number>();
    for (const f of fitment) {
      if (f.yearFrom && f.yearTo && f.yearTo - f.yearFrom < 80) {
        for (let y = f.yearFrom; y <= f.yearTo; y++) years.add(y);
      }
    }
    cacheLife("hours");
    return {
      brands: (brands as string[]).filter(Boolean).sort(),
      conditions: (conditions as string[]).filter(Boolean),
      makes: [...new Set(fitment.map((f) => f.make))],
      models: fitment.map((f) => ({ make: f.make, model: f.model })),
      years: [...years].sort((a, b) => b - a),
    };
  } catch (err) {
    logDb("facets", err);
    cacheLife("minutes");
    return { brands: [], conditions: [], makes: [], models: [], years: [] };
  }
}

export async function getProductBySlug(slug: string): Promise<ProductDTO | null> {
  "use cache";
  cacheTag("products", `product-slug-${slug}`);
  try {
    await connectDB();
    const doc = await Product.findOne(F({ slug, status: "published", ...demoFilter() }))
      .populate("category", "name slug")
      .lean();
    if (doc) cacheTag(`product-${String(doc._id)}`);
    cacheLife("hours");
    if (!doc) return null;
    const p = toPlain<ProductDTO & { reserved?: number }>(doc);
    const { reserved = 0, ...rest } = p;
    return { ...rest, stock: Math.max(0, rest.stock - reserved) };
  } catch (err) {
    logDb("product", err);
    cacheLife("minutes");
    return null;
  }
}

export async function getRelatedProducts(productId: string, categoryId?: string): Promise<ProductCardDTO[]> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  try {
    if (!categoryId) return [];
    await connectDB();
    const docs = await Product.find(F({ category: categoryId, _id: { $ne: productId }, status: "published", ...demoFilter() }))
      .sort({ createdAt: -1 })
      .limit(4)
      .select(CARD_FIELDS)
      .populate("category", "name slug")
      .lean();
    return toPlain<RawCard[]>(docs).map(toCard);
  } catch (err) {
    logDb("related", err);
    return [];
  }
}

export interface Suggestion {
  type: "product" | "category" | "brand";
  label: string;
  href: string;
  meta?: string;
}

export async function getSuggestions(q: string): Promise<Suggestion[]> {
  "use cache";
  cacheTag("products", "categories");
  cacheLife("minutes");
  const text = q.trim().slice(0, 60);
  if (text.length < 2) return [];
  try {
    await connectDB();
    const rx = new RegExp(escapeRegex(text), "i");
    const [cats, products, brands] = await Promise.all([
      Category.find({ name: rx, visible: true }).limit(3).select("name slug").lean(),
      Product.find(
        F({
          status: "published",
          ...demoFilter(),
          $or: [{ name: rx }, { sku: rx }, { mpn: rx }, { brand: rx }, { "compatibility.model": rx }],
        })
      )
        .limit(6)
        .select("name slug sku brand")
        .lean(),
      Product.distinct("brand", F({ brand: rx, status: "published", ...demoFilter() })),
    ]);
    return [
      ...cats.map((c) => ({ type: "category" as const, label: c.name, href: `/shop/${c.slug}` })),
      ...(brands as string[]).slice(0, 3).map((b) => ({
        type: "brand" as const,
        label: b,
        href: `/shop?brand=${encodeURIComponent(b)}`,
      })),
      ...products.map((p) => ({
        type: "product" as const,
        label: p.name,
        href: `/product/${p.slug}`,
        meta: [p.brand, p.sku].filter(Boolean).join(" · "),
      })),
    ];
  } catch (err) {
    logDb("suggest", err);
    return [];
  }
}

export async function getSitemapProducts(): Promise<{ slug: string; updatedAt: string }[]> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  try {
    await connectDB();
    const docs = await Product.find(F({ status: "published", ...demoFilter() })).select("slug updatedAt").limit(5000).lean();
    return toPlain(docs);
  } catch {
    return [];
  }
}
