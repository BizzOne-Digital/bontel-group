import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clearDb, startDb, stopDb } from "./setup-db";
import { Product } from "@/models/Product";
import { InventoryReservation, Order } from "@/models/Order";
import {
  commitInventory,
  createPendingOrder,
  quoteCart,
  releaseExpiredReservations,
  releaseReservations,
  reserveStock,
} from "@/services/orders";

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

async function makeProduct(over: Record<string, unknown> = {}) {
  const n = Math.random().toString(36).slice(2, 8);
  return Product.create({ name: `Rotor ${n}`, slug: `rotor-${n}`, sku: `SKU-${n}`, priceCents: 5000, stock: 2, status: "published", ...over });
}

const address = { fullName: "Test Buyer", line1: "1 Main St", city: "Toronto", province: "ON", postalCode: "M1M1M1", country: "CA" };

describe("quoteCart (server-side pricing)", () => {
  it("ignores client prices and reports price changes", async () => {
    const p = await makeProduct({ priceCents: 7500 });
    const q = await quoteCart([{ productId: String(p._id), quantity: 1, priceCents: 1 }], "standard");
    expect(q.lines[0].unitPriceCents).toBe(7500);
    expect(q.issues.some((i) => i.type === "price_changed")).toBe(true);
    expect(q.totalCents).toBe(q.subtotalCents + q.shippingCents + q.taxCents);
  });

  it("removes unpublished/out-of-stock items and clamps quantities", async () => {
    const draft = await makeProduct({ status: "draft" });
    const empty = await makeProduct({ stock: 0 });
    const limited = await makeProduct({ stock: 2 });
    const q = await quoteCart([
      { productId: String(draft._id), quantity: 1 },
      { productId: String(empty._id), quantity: 1 },
      { productId: String(limited._id), quantity: 5 },
    ]);
    expect(q.lines).toHaveLength(1);
    expect(q.lines[0].quantity).toBe(2);
    expect(q.issues.map((i) => i.type).sort()).toEqual(["insufficient_stock", "unavailable", "unavailable"]);
  });
});

describe("stock reservations", () => {
  it("never oversells under concurrent checkouts", async () => {
    const p = await makeProduct({ stock: 3 });
    const attempts = await Promise.all(Array.from({ length: 10 }, () => reserveStock([{ productId: String(p._id), quantity: 1 }])));
    expect(attempts.filter((a) => a.ok)).toHaveLength(3);
    const after = await Product.findById(p._id).lean();
    expect(after!.reserved).toBe(3);
    expect(after!.stock).toBe(3);
  });

  it("rolls back earlier lines when a later line cannot be reserved", async () => {
    const a = await makeProduct({ stock: 5 });
    const b = await makeProduct({ stock: 1 });
    const r = await reserveStock([{ productId: String(a._id), quantity: 2 }, { productId: String(b._id), quantity: 2 }]);
    expect(r.ok).toBe(false);
    expect((await Product.findById(a._id).lean())!.reserved).toBe(0);
  });

  it("commits stock on payment and releases on cancellation exactly once", async () => {
    const p = await makeProduct({ stock: 4 });
    const quote = await quoteCart([{ productId: String(p._id), quantity: 2 }]);
    expect((await reserveStock(quote.lines)).ok).toBe(true);
    const order = await createPendingOrder({ quote, email: "a@b.ca", name: "A", shipping: address, billing: address, accessTokenHash: "x", reservationMinutes: 35 });

    await commitInventory(String(order._id));
    await commitInventory(String(order._id)); // idempotent
    const after = await Product.findById(p._id).lean();
    expect(after!.stock).toBe(2);
    expect(after!.reserved).toBe(0);

    await releaseReservations(String(order._id), "late cancel"); // nothing active anymore
    expect((await Product.findById(p._id).lean())!.reserved).toBe(0);
  });

  it("releases expired reservations and fails the pending order", async () => {
    const p = await makeProduct({ stock: 1 });
    const quote = await quoteCart([{ productId: String(p._id), quantity: 1 }]);
    await reserveStock(quote.lines);
    const order = await createPendingOrder({ quote, email: "a@b.ca", name: "A", shipping: address, billing: address, accessTokenHash: "x", reservationMinutes: 35 });
    await InventoryReservation.updateMany({ order: order._id }, { expiresAt: new Date(Date.now() - 1000) });

    expect(await releaseExpiredReservations()).toBe(1);
    expect((await Product.findById(p._id).lean())!.reserved).toBe(0);
    expect((await Order.findById(order._id).lean())!.paymentStatus).toBe("failed");
  });

  it("flags a stock conflict when payment arrives after the hold expired and the item sold", async () => {
    const p = await makeProduct({ stock: 1 });
    const quote = await quoteCart([{ productId: String(p._id), quantity: 1 }]);
    await reserveStock(quote.lines);
    const order = await createPendingOrder({ quote, email: "a@b.ca", name: "A", shipping: address, billing: address, accessTokenHash: "x", reservationMinutes: 35 });
    await releaseReservations(String(order._id), "expired");
    await Product.updateOne({ _id: p._id }, { stock: 0 }); // sold to someone else
    const ok = await commitInventory(String(order._id));
    expect(ok).toBe(false);
    const o = await Order.findById(order._id).lean();
    expect(o!.history.some((h) => h.message?.startsWith("STOCK CONFLICT"))).toBe(true);
    expect((await Product.findById(p._id).lean())!.stock).toBe(0);
  });
});
