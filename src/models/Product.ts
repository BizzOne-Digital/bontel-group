import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

import { CONDITIONS } from "@/types";
export { CONDITIONS };

const CompatibilitySchema = new Schema(
  {
    yearFrom: { type: Number, min: 1900, max: 2100 },
    yearTo: { type: Number, min: 1900, max: 2100 },
    make: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    trim: String,
    notes: String,
  },
  { _id: false }
);

const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    mpn: { type: String, trim: true, index: true },
    brand: { type: String, trim: true, index: true },
    category: { type: Schema.Types.ObjectId, ref: "Category", index: true },
    shortDescription: { type: String, maxlength: 500 },
    description: String,
    condition: { type: String, enum: CONDITIONS, default: "not-specified", index: true },
    conditionNotes: String,
    priceCents: { type: Number, required: true, min: 0, index: true },
    currency: { type: String, default: "CAD" },
    stock: { type: Number, required: true, min: 0, default: 0 },
    reserved: { type: Number, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 2 },
    image: String,
    gallery: [String],
    specifications: [{ label: String, value: String, _id: false }],
    compatibility: [CompatibilitySchema],
    packageContents: String,
    weightKg: Number,
    dimensions: String,
    featured: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
    isDemo: { type: Boolean, default: false, index: true },
    seoTitle: String,
    seoDescription: String,
  },
  { timestamps: true }
);

ProductSchema.index({ createdAt: -1 });
ProductSchema.index({ status: 1, category: 1, priceCents: 1 });
ProductSchema.index({ "compatibility.make": 1, "compatibility.model": 1 });
ProductSchema.index(
  { name: "text", brand: "text", sku: "text", mpn: "text", shortDescription: "text" },
  { weights: { name: 10, sku: 8, mpn: 8, brand: 5, shortDescription: 1 }, name: "product_text" }
);

export type ProductDoc = InferSchemaType<typeof ProductSchema>;
export const Product: Model<ProductDoc> =
  (models.Product as Model<ProductDoc>) || model<ProductDoc>("Product", ProductSchema);
