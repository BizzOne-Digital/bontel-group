export type Role = "customer" | "admin";

export const CONDITIONS = ["new", "open-box", "like-new", "used", "refurbished", "not-specified"] as const;
export type ProductCondition = (typeof CONDITIONS)[number];

export const CONDITION_LABELS: Record<ProductCondition, string> = {
  new: "New",
  "open-box": "Open Box",
  "like-new": "Like New",
  used: "Used",
  refurbished: "Refurbished",
  "not-specified": "Condition Not Specified",
};

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "partially_refunded";
export type FulfillmentStatus = "unfulfilled" | "processing" | "shipped" | "delivered" | "cancelled";

export interface Compatibility {
  year?: number;
  yearFrom?: number;
  yearTo?: number;
  make: string;
  model: string;
  trim?: string;
  notes?: string;
}

export interface ProductDTO {
  _id: string;
  name: string;
  slug: string;
  sku: string;
  mpn?: string;
  brand?: string;
  category?: { _id: string; name: string; slug: string } | null;
  shortDescription?: string;
  description?: string;
  condition: ProductCondition;
  conditionNotes?: string;
  priceCents: number;
  currency: string;
  stock: number;
  lowStockThreshold: number;
  image?: string;
  gallery: string[];
  specifications: { label: string; value: string }[];
  compatibility: Compatibility[];
  packageContents?: string;
  weightKg?: number;
  dimensions?: string;
  featured: boolean;
  status: "draft" | "published" | "archived";
  isDemo?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: string;
  updatedAt: string;
}

export type ProductCardDTO = Pick<
  ProductDTO,
  "_id" | "name" | "slug" | "sku" | "mpn" | "brand" | "category" | "condition" | "priceCents" | "currency" | "stock" | "image"
>;

export interface CategoryDTO {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  order: number;
  visible: boolean;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  image?: string;
  priceCents: number;
  condition: ProductCondition;
  quantity: number;
  maxQuantity: number;
}

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };
