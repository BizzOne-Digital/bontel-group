import "server-only";
import { Types } from "mongoose";
import { asFilter, connectDB, toPlain, type Filter } from "@/lib/db/connect";
import { requireAdmin } from "@/lib/auth/session";
import { Product, type ProductDoc } from "@/models/Product";
import { Category } from "@/models/Category";
import { Order, type OrderDoc } from "@/models/Order";
import { User } from "@/models/User";
import { AuditLog, ContactMessage } from "@/models/Content";
import { escapeRegex } from "@/utils";
import type { ProductDTO } from "@/types";
import type { OrderDTO } from "./orders";

/** Admin reads are never publicly cached and always re-verify the session (pages render in parallel with layouts). */

export async function getDashboardStats() {
  await requireAdmin();
  await connectDB();
  const [total, published, orders, pending, lowStock, outOfStock, revenue, recentOrders, recentProducts, newMessages] = await Promise.all([
    Product.countDocuments({ status: { $ne: "archived" } }),
    Product.countDocuments({ status: "published" }),
    Order.countDocuments({ paymentStatus: { $ne: "failed" } }),
    Order.countDocuments({ paymentStatus: "paid", fulfillmentStatus: { $in: ["unfulfilled", "processing"] } }),
    Product.countDocuments(asFilter<ProductDoc>({ status: { $ne: "archived" }, stock: { $gt: 0 }, $expr: { $lte: ["$stock", "$lowStockThreshold"] } })),
    Product.countDocuments({ status: { $ne: "archived" }, stock: { $lte: 0 } }),
    Order.aggregate<{ total: number; refunded: number }>([
      { $match: { paymentStatus: { $in: ["paid", "partially_refunded", "refunded"] } } },
      { $group: { _id: null, total: { $sum: "$totalCents" }, refunded: { $sum: "$refundedCents" } } },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(6).select("orderNumber email totalCents currency paymentStatus fulfillmentStatus createdAt").lean(),
    Product.find().sort({ updatedAt: -1 }).limit(6).select("name sku status stock updatedAt").lean(),
    ContactMessage.countDocuments({ status: "new" }),
  ]);
  const r = revenue[0] ?? { total: 0, refunded: 0 };
  return {
    total,
    published,
    orders,
    pending,
    lowStock,
    outOfStock,
    revenueCents: r.total - r.refunded,
    recentOrders: toPlain<(OrderDTO & { createdAt: string })[]>(recentOrders),
    recentProducts: toPlain<{ _id: string; name: string; sku: string; status: string; stock: number; updatedAt: string }[]>(recentProducts),
    newMessages,
  };
}

export interface AdminProductQuery {
  q?: string;
  status?: string;
  category?: string;
  stock?: string;
  page?: number;
}

export async function listAdminProducts(query: AdminProductQuery) {
  await requireAdmin();
  await connectDB();
  const f: Filter = {};
  if (query.status && ["draft", "published", "archived"].includes(query.status)) f.status = query.status;
  else f.status = { $ne: "archived" };
  if (query.category && Types.ObjectId.isValid(query.category)) f.category = query.category;
  if (query.stock === "low") f.$expr = { $and: [{ $gt: ["$stock", 0] }, { $lte: ["$stock", "$lowStockThreshold"] }] };
  if (query.stock === "out") f.stock = { $lte: 0 };
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q.slice(0, 80)), "i");
    f.$or = [{ name: rx }, { sku: rx }, { mpn: rx }, { brand: rx }];
  }
  const page = Math.max(1, query.page ?? 1);
  const limit = 20;
  const [items, total] = await Promise.all([
    Product.find(asFilter<ProductDoc>(f))
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("name slug sku brand category priceCents stock reserved lowStockThreshold status featured image isDemo updatedAt")
      .populate("category", "name")
      .lean(),
    Product.countDocuments(asFilter<ProductDoc>(f)),
  ]);
  return { items: toPlain<(ProductDTO & { reserved: number })[]>(items), total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

export async function getAdminProduct(id: string) {
  await requireAdmin();
  if (!Types.ObjectId.isValid(id)) return null;
  await connectDB();
  const p = await Product.findById(id).lean();
  return p ? toPlain<ProductDTO & { category?: string; reserved: number }>(p) : null;
}

export async function getAllCategoriesAdmin() {
  await requireAdmin();
  await connectDB();
  const cats = await Category.find().sort({ order: 1, name: 1 }).lean();
  const counts = await Product.aggregate<{ _id: Types.ObjectId; n: number }>([
    { $match: { status: { $ne: "archived" } } },
    { $group: { _id: "$category", n: { $sum: 1 } } },
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.n]));
  return toPlain<{ _id: string; name: string; slug: string; description?: string; image?: string; order: number; visible: boolean }[]>(cats).map((c) => ({
    ...c,
    productCount: byId.get(c._id) ?? 0,
  }));
}

export async function listAdminOrders(query: { q?: string; payment?: string; fulfillment?: string; page?: number }) {
  await requireAdmin();
  await connectDB();
  const f: Filter = {};
  if (query.payment) f.paymentStatus = query.payment;
  if (query.fulfillment) f.fulfillmentStatus = query.fulfillment;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q.slice(0, 80)), "i");
    f.$or = [{ orderNumber: rx }, { email: rx }, { "contact.name": rx }];
  }
  const page = Math.max(1, query.page ?? 1);
  const limit = 25;
  const [items, total] = await Promise.all([
    Order.find(asFilter<OrderDoc>(f)).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select("-history -items.image").lean(),
    Order.countDocuments(asFilter<OrderDoc>(f)),
  ]);
  return { items: toPlain<OrderDTO[]>(items), total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

export async function getAdminOrder(id: string) {
  await requireAdmin();
  if (!Types.ObjectId.isValid(id)) return null;
  await connectDB();
  const o = await Order.findById(id).populate("customer", "name email").lean();
  return o ? toPlain<OrderDTO & { customer?: { name: string; email: string } }>(o) : null;
}

export async function listCustomers(q?: string, page = 1) {
  await requireAdmin();
  await connectDB();
  const f: Filter = { role: "customer" };
  if (q) {
    const rx = new RegExp(escapeRegex(q.slice(0, 80)), "i");
    f.$or = [{ name: rx }, { email: rx }];
  }
  const limit = 25;
  const [users, total] = await Promise.all([
    User.find(f).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select("name email phone active createdAt lastLoginAt").lean(),
    User.countDocuments(f),
  ]);
  const ids = users.map((u) => u._id);
  const stats = await Order.aggregate<{ _id: Types.ObjectId; orders: number; spent: number }>([
    { $match: { customer: { $in: ids }, paymentStatus: { $in: ["paid", "partially_refunded"] } } },
    { $group: { _id: "$customer", orders: { $sum: 1 }, spent: { $sum: { $subtract: ["$totalCents", "$refundedCents"] } } } },
  ]);
  const byId = new Map(stats.map((s) => [String(s._id), s]));
  return {
    items: toPlain<{ _id: string; name: string; email: string; phone?: string; active: boolean; createdAt: string; lastLoginAt?: string }[]>(users).map((u) => ({
      ...u,
      orders: byId.get(u._id)?.orders ?? 0,
      spentCents: byId.get(u._id)?.spent ?? 0,
    })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function listAuditLog(page = 1) {
  await requireAdmin();
  await connectDB();
  const limit = 40;
  const [items, total] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    AuditLog.countDocuments(),
  ]);
  return {
    items: toPlain<{ _id: string; actorEmail?: string; action: string; entity?: string; entityId?: string; details?: unknown; createdAt: string }[]>(items),
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getSettingsForAdmin() {
  await requireAdmin();
  await connectDB();
  const { SiteSettings, HomepageContent } = await import("@/models/Content");
  const { mergeSettings, mergeHomeSections } = await import("@/lib/defaults");
  const [doc, home] = await Promise.all([SiteSettings.findOne({ key: "main" }).lean(), HomepageContent.findOne({ key: "home" }).lean()]);
  return { settings: mergeSettings(toPlain(doc?.data ?? {})), sections: mergeHomeSections(toPlain(home?.sections ?? [])) };
}

export async function getPageForAdmin(slug: string) {
  await requireAdmin();
  await connectDB();
  const { Page } = await import("@/models/Content");
  const p = await Page.findOne({ slug }).lean();
  return p ? toPlain<{ title: string; intro?: string; body?: string; bannerImage?: string; status: "draft" | "published"; seoTitle?: string; seoDescription?: string; updatedAt: string }>(p) : null;
}

export async function listPagesForAdmin() {
  await requireAdmin();
  await connectDB();
  const { Page } = await import("@/models/Content");
  const docs = await Page.find().select("slug status updatedAt").lean();
  return toPlain<{ slug: string; status: string; updatedAt: string }[]>(docs);
}

export async function listCollection(kind: "services" | "testimonials" | "faqs" | "gallery") {
  await requireAdmin();
  await connectDB();
  const m = await import("@/models/Content");
  const model = { services: m.Service, testimonials: m.Testimonial, faqs: m.FAQ, gallery: m.Gallery }[kind] as unknown as import("mongoose").Model<Record<string, unknown>>;
  const docs = await model.find().sort({ order: 1, createdAt: -1 }).lean();
  return toPlain<Record<string, unknown>[]>(docs);
}

export async function listMessages(status?: string) {
  await requireAdmin();
  await connectDB();
  const f: Filter = status && ["new", "read", "archived"].includes(status) ? { status } : { status: { $ne: "archived" } };
  const docs = await ContactMessage.find(f).sort({ createdAt: -1 }).limit(200).select("-ip").lean();
  return toPlain<{ _id: string; name: string; email: string; phone?: string; subject: string; partNumber?: string; message: string; status: string; createdAt: string }[]>(docs);
}

export async function listMedia(page = 1) {
  await requireAdmin();
  await connectDB();
  const { StoredUpload } = await import("@/models/Upload");
  const limit = 48;
  const [items, total] = await Promise.all([
    StoredUpload.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select("folder filename mimeType size width height createdAt").lean(),
    StoredUpload.countDocuments(),
  ]);
  return {
    items: toPlain<{ _id: string; folder: string; filename: string; mimeType: string; size: number; width?: number; height?: number; createdAt: string }[]>(items),
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    total,
  };
}
