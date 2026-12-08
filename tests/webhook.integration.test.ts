import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import Stripe from "stripe";
import { clearDb, startDb, stopDb } from "./setup-db";
import { Product } from "@/models/Product";
import { Order, PaymentEvent } from "@/models/Order";
import { createPendingOrder, quoteCart, reserveStock } from "@/services/orders";

const SECRET = "whsec_test_secret";
process.env.STRIPE_SECRET_KEY = "sk_test_dummy";
process.env.STRIPE_WEBHOOK_SECRET = SECRET;

const stripe = new Stripe("sk_test_dummy");
const address = { fullName: "T", line1: "1 Main", city: "Toronto", province: "ON", postalCode: "M1M1M1", country: "CA" };

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

async function setupOrder() {
  const p = await Product.create({ name: "Pad", slug: `pad-${Date.now()}`, sku: `PAD-${Date.now()}`, priceCents: 4000, stock: 3, status: "published" });
  const quote = await quoteCart([{ productId: String(p._id), quantity: 1 }], "standard");
  await reserveStock(quote.lines);
  const order = await createPendingOrder({ quote, email: "buyer@example.com", name: "B", shipping: address, billing: address, accessTokenHash: "x", reservationMinutes: 35 });
  return { p, order };
}

function event(id: string, type: string, object: Record<string, unknown>) {
  return JSON.stringify({ id, object: "event", type, api_version: "2024-06-20", created: Math.floor(Date.now() / 1000), data: { object } });
}

async function send(body: string, sign = true) {
  const { POST } = await import("@/app/api/webhooks/stripe/route");
  const header = sign ? stripe.webhooks.generateTestHeaderString({ payload: body, secret: SECRET }) : "t=1,v1=bad";
  return POST(new Request("http://localhost/api/webhooks/stripe", { method: "POST", body, headers: { "stripe-signature": header } }));
}

describe("Stripe webhook", () => {
  it("rejects invalid signatures", async () => {
    const res = await send(event("evt_bad", "checkout.session.completed", {}), false);
    expect(res.status).toBe(400);
  });

  it("marks the order paid, commits stock, and ignores duplicate deliveries", async () => {
    const { p, order } = await setupOrder();
    const body = event("evt_paid_1", "checkout.session.completed", {
      id: "cs_test_1",
      object: "checkout.session",
      payment_status: "paid",
      amount_total: order.totalCents,
      currency: "cad",
      payment_intent: "pi_test_1",
      metadata: { orderId: String(order._id) },
    });
    expect((await send(body)).status).toBe(200);
    const dup = await send(body);
    expect(dup.status).toBe(200);
    expect(await dup.json()).toMatchObject({ duplicate: true });

    const o = await Order.findById(order._id).lean();
    expect(o!.paymentStatus).toBe("paid");
    expect(o!.inventoryCommitted).toBe(true);
    const prod = await Product.findById(p._id).lean();
    expect(prod!.stock).toBe(2);
    expect(prod!.reserved).toBe(0);
    expect(await PaymentEvent.countDocuments({ eventId: "evt_paid_1" })).toBe(1);
  });

  it("does not mark unpaid (async) sessions as paid", async () => {
    const { order } = await setupOrder();
    await send(event("evt_unpaid", "checkout.session.completed", { id: "cs_2", object: "checkout.session", payment_status: "unpaid", metadata: { orderId: String(order._id) } }));
    expect((await Order.findById(order._id).lean())!.paymentStatus).toBe("pending");
  });

  it("releases stock when the session expires", async () => {
    const { p, order } = await setupOrder();
    await send(event("evt_exp", "checkout.session.expired", { id: "cs_3", object: "checkout.session", metadata: { orderId: String(order._id) } }));
    expect((await Order.findById(order._id).lean())!.paymentStatus).toBe("failed");
    expect((await Product.findById(p._id).lean())!.reserved).toBe(0);
  });

  it("syncs partial and full refunds", async () => {
    const { order } = await setupOrder();
    await Order.updateOne({ _id: order._id }, { paymentStatus: "paid", stripePaymentIntentId: "pi_r" });
    await send(event("evt_r1", "charge.refunded", { id: "ch_1", object: "charge", payment_intent: "pi_r", amount_refunded: 1000 }));
    expect((await Order.findById(order._id).lean())!.paymentStatus).toBe("partially_refunded");
    await send(event("evt_r2", "charge.refunded", { id: "ch_1", object: "charge", payment_intent: "pi_r", amount_refunded: order.totalCents }));
    const o = await Order.findById(order._id).lean();
    expect(o!.paymentStatus).toBe("refunded");
    expect(o!.refundedCents).toBe(order.totalCents);
  });
});
