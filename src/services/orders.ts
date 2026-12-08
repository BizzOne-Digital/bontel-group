import "server-only";
import { Types } from "mongoose";
import { revalidateTag } from "next/cache";
import { asFilter, connectDB, toPlain } from "@/lib/db/connect";
import { Product, type ProductDoc } from "@/models/Product";
import { Counter, InventoryReservation, Order, type OrderDoc } from "@/models/Order";
import { computeTotals, formatOrderNumber, type ShippingMethod } from "@/lib/payments/pricing";
import { demoFilter } from "./catalog";
import { getSettings } from "./content";
import type { ProductCondition } from "@/types";

export interface QuoteLine {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  image?: string;
  condition: ProductCondition;
  unitPriceCents: number;
  quantity: number;
  available: number;
  lineTotalCents: number;
}

export interface QuoteIssue {
  productId: string;
  name?: string;
  type: "unavailable" | "insufficient_stock" | "price_changed";
  message: string;
}

export interface Quote {
  lines: QuoteLine[];
  issues: QuoteIssue[];
  shippingMethods: ShippingMethod[];
  shippingMethod?: ShippingMethod;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  taxLabel: string;
  currency: string;
}

/**
 * Re-price a cart entirely from the database. Client-submitted prices are never trusted;
 * only product IDs and requested quantities are read from the client.
 */
export async function quoteCart(
  items: { productId: string; quantity: number; priceCents?: number }[],
  shippingMethodId?: string
): Promise<Quote> {
  await connectDB();
  const settings = await getSettings();
  const ids = [...new Set(items.map((i) => i.productId).filter((id) => Types.ObjectId.isValid(id)))];
  const products = await Product.find(asFilter<ProductDoc>({ _id: { $in: ids }, status: "published", ...demoFilter() }))
    .select("name slug sku image condition priceCents stock reserved")
    .lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const lines: QuoteLine[] = [];
  const issues: QuoteIssue[] = [];
  for (const item of items) {
    const p = byId.get(item.productId);
    if (!p) {
      issues.push({ productId: item.productId, type: "unavailable", message: "An item in your cart is no longer available and was removed." });
      continue;
    }
    const available = Math.max(0, p.stock - (p.reserved ?? 0));
    if (available <= 0) {
      issues.push({ productId: item.productId, name: p.name, type: "unavailable", message: `${p.name} is out of stock and was removed.` });
      continue;
    }
    let quantity = Math.max(1, Math.min(99, Math.floor(item.quantity)));
    if (quantity > available) {
      issues.push({ productId: item.productId, name: p.name, type: "insufficient_stock", message: `Only ${available} of ${p.name} available; quantity updated.` });
      quantity = available;
    }
    if (item.priceCents !== undefined && item.priceCents !== p.priceCents) {
      issues.push({ productId: item.productId, name: p.name, type: "price_changed", message: `The price of ${p.name} has changed.` });
    }
    lines.push({
      productId: String(p._id),
      slug: p.slug,
      name: p.name,
      sku: p.sku,
      image: p.image ?? undefined,
      condition: p.condition as ProductCondition,
      unitPriceCents: p.priceCents,
      quantity,
      available,
      lineTotalCents: p.priceCents * quantity,
    });
  }

  const methods = settings.commerce.shippingMethods;
  const shippingMethod = methods.find((m) => m.id === shippingMethodId) ?? methods[0];
  const totals = computeTotals(lines, lines.length ? shippingMethod : undefined, settings.commerce.taxRatePercent);
  return {
    lines,
    issues,
    shippingMethods: methods,
    shippingMethod,
    ...totals,
    taxLabel: settings.commerce.taxLabel,
    currency: settings.commerce.currency,
  };
}

async function nextOrderNumber() {
  const c = await Counter.findOneAndUpdate({ _id: "order" }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" }).lean();
  return formatOrderNumber(c!.seq);
}

/**
 * Atomically reserve stock for each line. Each increment only succeeds when
 * (stock - reserved) >= quantity, so concurrent checkouts can never oversell.
 * On any failure, previously reserved lines are rolled back.
 */
export async function reserveStock(lines: { productId: string; quantity: number }[]) {
  const done: { productId: string; quantity: number }[] = [];
  for (const l of lines) {
    const res = await Product.updateOne(
      asFilter<ProductDoc>({
        _id: l.productId,
        status: "published",
        $expr: { $gte: [{ $subtract: ["$stock", { $ifNull: ["$reserved", 0] }] }, l.quantity] },
      }),
      { $inc: { reserved: l.quantity } }
    );
    if (res.modifiedCount !== 1) {
      for (const d of done) {
        await Product.updateOne({ _id: d.productId }, { $inc: { reserved: -d.quantity } });
      }
      return { ok: false as const, failedProductId: l.productId };
    }
    done.push(l);
  }
  return { ok: true as const };
}

export async function createPendingOrder(input: {
  quote: Quote;
  email: string;
  name: string;
  phone?: string;
  shipping: Record<string, string | undefined>;
  billing: Record<string, string | undefined>;
  customerId?: string;
  accessTokenHash: string;
  reservationMinutes: number;
}) {
  const { quote } = input;
  const orderNumber = await nextOrderNumber();
  const reservationExpiresAt = new Date(Date.now() + input.reservationMinutes * 60_000);
  const order = await Order.create({
    orderNumber,
    customer: input.customerId,
    email: input.email,
    contact: { name: input.name, phone: input.phone },
    shippingAddress: input.shipping,
    billingAddress: input.billing,
    items: quote.lines.map((l) => ({
      product: l.productId,
      name: l.name,
      sku: l.sku,
      slug: l.slug,
      image: l.image,
      condition: l.condition,
      unitPriceCents: l.unitPriceCents,
      quantity: l.quantity,
      lineTotalCents: l.lineTotalCents,
    })),
    currency: quote.currency,
    subtotalCents: quote.subtotalCents,
    shippingCents: quote.shippingCents,
    taxCents: quote.taxCents,
    totalCents: quote.totalCents,
    shippingMethod: { id: quote.shippingMethod?.id, label: quote.shippingMethod?.label },
    accessTokenHash: input.accessTokenHash,
    reservationExpiresAt,
    history: [{ by: "system", message: "Order created; awaiting payment" }],
  });
  await InventoryReservation.insertMany(
    quote.lines.map((l) => ({ order: order._id, product: l.productId, quantity: l.quantity, expiresAt: reservationExpiresAt }))
  );
  return order;
}

/** Release active reservations for an order (idempotent: only 'active' rows are touched). */
export async function releaseReservations(orderId: string, reason: string) {
  await connectDB();
  const active = await InventoryReservation.find({ order: orderId, status: "active" }).lean();
  for (const r of active) {
    const claimed = await InventoryReservation.updateOne({ _id: r._id, status: "active" }, { status: "released" });
    if (claimed.modifiedCount === 1) {
      await Product.updateOne({ _id: r.product, reserved: { $gte: r.quantity } }, { $inc: { reserved: -r.quantity } });
    }
  }
  if (active.length) {
    await Order.updateOne(
      { _id: orderId },
      { inventoryReleased: true, $push: { history: { by: "system", message: `Stock reservation released: ${reason}` } } }
    );
    revalidateTag("products", "max");
  }
}

/**
 * Convert reservations into a permanent stock decrement after verified payment.
 * Returns false when stock could not be committed (requires admin review/refund).
 */
export async function commitInventory(orderId: string) {
  await connectDB();
  const order = await Order.findById(orderId);
  if (!order || order.inventoryCommitted) return true;
  let ok = true;
  for (const item of order.items) {
    const reservation = await InventoryReservation.findOneAndUpdate(
      { order: order._id, product: item.product, status: "active" },
      { status: "committed" }
    );
    if (reservation) {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: -item.quantity, reserved: -item.quantity } });
    } else {
      // Reservation expired before payment completed: take stock only if still available.
      const res = await Product.updateOne(
        asFilter<ProductDoc>({
          _id: item.product,
          $expr: { $gte: [{ $subtract: ["$stock", { $ifNull: ["$reserved", 0] }] }, item.quantity] },
        }),
        { $inc: { stock: -item.quantity } }
      );
      if (res.modifiedCount !== 1) ok = false;
    }
  }
  order.inventoryCommitted = true;
  if (!ok) {
    order.history.push({ at: new Date(), by: "system", message: "STOCK CONFLICT: paid after reservation expired and stock was no longer available. Review and refund if needed." });
  }
  await order.save();
  revalidateTag("products", "max");
  return ok;
}

/** Release reservations whose hold time has passed. Safe to call frequently (cron + checkout). */
export async function releaseExpiredReservations(limit = 200) {
  await connectDB();
  const expired = await InventoryReservation.find({ status: "active", expiresAt: { $lt: new Date() } })
    .select("order")
    .limit(limit)
    .lean();
  const orderIds = [...new Set(expired.map((r) => String(r.order)))];
  for (const id of orderIds) {
    await releaseReservations(id, "reservation expired");
    await Order.updateOne({ _id: id, paymentStatus: "pending" }, { paymentStatus: "failed", $push: { history: { by: "system", message: "Checkout expired without payment" } } });
  }
  return orderIds.length;
}

export type OrderDTO = Omit<OrderDoc, "customer" | "items"> & {
  _id: string;
  customer?: string;
  items: (OrderDoc["items"][number] & { product: string })[];
  createdAt: string;
  updatedAt: string;
};

export async function getOrderForCustomer(orderId: string, customerId: string): Promise<OrderDTO | null> {
  if (!Types.ObjectId.isValid(orderId)) return null;
  await connectDB();
  const order = await Order.findOne({ _id: orderId, customer: customerId }).select("-internalNotes").lean();
  return order ? toPlain<OrderDTO>(order) : null;
}

export async function listOrdersForCustomer(customerId: string): Promise<OrderDTO[]> {
  await connectDB();
  const orders = await Order.find({ customer: customerId }).sort({ createdAt: -1 }).limit(100).select("-internalNotes -history").lean();
  return toPlain<OrderDTO[]>(orders);
}
