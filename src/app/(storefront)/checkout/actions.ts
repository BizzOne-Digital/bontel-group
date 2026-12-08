"use server";

import { connectDB } from "@/lib/db/connect";
import { getClientIp, getCurrentUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/auth/rate-limit";
import { randomToken, sha256 } from "@/lib/auth/crypto";
import { getStripe, isStripeConfigured } from "@/lib/payments/stripe";
import { Order } from "@/models/Order";
import {
  createPendingOrder,
  quoteCart,
  releaseExpiredReservations,
  releaseReservations,
  reserveStock,
  type Quote,
} from "@/services/orders";
import { getSettings } from "@/services/content";
import { checkoutSchema, fieldErrors } from "@/validations";
import { siteUrl } from "@/utils";
import type { ActionResult } from "@/types";

export async function getQuote(
  items: { productId: string; quantity: number; priceCents?: number }[],
  shippingMethodId?: string
): Promise<ActionResult<Quote>> {
  try {
    if (!Array.isArray(items) || items.length > 50) return { ok: false, error: "Invalid cart" };
    const quote = await quoteCart(items, shippingMethodId);
    return { ok: true, data: quote };
  } catch (err) {
    console.error("[quote]", err);
    return { ok: false, error: "We couldn't load current prices. Please try again." };
  }
}

export async function startCheckout(input: unknown): Promise<ActionResult<{ url: string }>> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please complete the required fields.", fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;

  if (!isStripeConfigured()) {
    return { ok: false, error: "Online payments are not yet enabled. Please contact us to complete your order." };
  }

  try {
    const ip = await getClientIp();
    if (!(await rateLimit(`checkout:${ip}`, 15, 600))) return { ok: false, error: "Too many checkout attempts. Please wait a few minutes." };

    await connectDB();
    await releaseExpiredReservations(50);
    const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);

    // Re-price everything from the database.
    const quote = await quoteCart(d.items, d.shippingMethod);
    if (quote.issues.length || quote.lines.length === 0) {
      return { ok: false, error: quote.issues[0]?.message ?? "Your cart is empty. Please review your cart." };
    }

    const reserved = await reserveStock(quote.lines);
    if (!reserved.ok) {
      return { ok: false, error: "Another customer just purchased one of these items. Please review your cart." };
    }

    // Stripe requires a session expiry of at least 30 minutes; the stock hold outlives it slightly.
    const sessionMinutes = Math.max(30, settings.commerce.reservationMinutes);
    const accessToken = randomToken(24);
    const billing = d.billingSameAsShipping || !d.billing ? d.shipping : d.billing;
    const order = await createPendingOrder({
      quote,
      email: d.email,
      name: d.name,
      phone: d.phone,
      shipping: d.shipping,
      billing,
      customerId: user?.role === "customer" ? user.id : undefined,
      accessTokenHash: sha256(accessToken),
      reservationMinutes: sessionMinutes + 5,
    });

    try {
      const stripe = getStripe();
      const currency = quote.currency.toLowerCase();
      const base = siteUrl();
      const session = await stripe.checkout.sessions.create(
        {
          mode: "payment",
          customer_email: d.email,
          client_reference_id: String(order._id),
          metadata: { orderId: String(order._id), orderNumber: order.orderNumber },
          payment_intent_data: { metadata: { orderId: String(order._id), orderNumber: order.orderNumber } },
          expires_at: Math.floor(Date.now() / 1000) + sessionMinutes * 60,
          line_items: [
            ...quote.lines.map((l) => ({
              quantity: l.quantity,
              price_data: {
                currency,
                unit_amount: l.unitPriceCents,
                product_data: { name: l.name, metadata: { sku: l.sku, productId: l.productId } },
              },
            })),
            ...(quote.shippingCents > 0
              ? [{ quantity: 1, price_data: { currency, unit_amount: quote.shippingCents, product_data: { name: quote.shippingMethod?.label ?? "Shipping" } } }]
              : []),
            ...(quote.taxCents > 0
              ? [{ quantity: 1, price_data: { currency, unit_amount: quote.taxCents, product_data: { name: quote.taxLabel || "Tax" } } }]
              : []),
          ],
          success_url: `${base}/checkout/success?order=${order._id}&t=${accessToken}`,
          cancel_url: `${base}/checkout/cancel?order=${order._id}&t=${accessToken}`,
        },
        { idempotencyKey: `checkout-${order._id}` }
      );
      order.stripeSessionId = session.id;
      await order.save();
      if (!session.url) throw new Error("Stripe did not return a checkout URL");
      return { ok: true, data: { url: session.url } };
    } catch (err) {
      console.error("[checkout:stripe]", err);
      await releaseReservations(String(order._id), "payment session could not be created");
      await Order.updateOne({ _id: order._id }, { paymentStatus: "failed" });
      return { ok: false, error: "We couldn't start the secure payment. Please try again." };
    }
  } catch (err) {
    console.error("[checkout]", err);
    return { ok: false, error: "Checkout is temporarily unavailable. Please try again." };
  }
}

/** Customer cancelled on Stripe: expire the session and release the stock hold so they can retry. */
export async function cancelCheckout(orderId: string, token: string): Promise<ActionResult> {
  try {
    await connectDB();
    const order = await Order.findOne({ _id: orderId, accessTokenHash: sha256(token) }).select("+accessTokenHash");
    if (!order || order.paymentStatus !== "pending") return { ok: true };
    if (order.stripeSessionId && isStripeConfigured()) {
      try {
        const s = await getStripe().checkout.sessions.retrieve(order.stripeSessionId);
        if (s.status === "complete") return { ok: true };
        if (s.status === "open") await getStripe().checkout.sessions.expire(order.stripeSessionId);
      } catch (err) {
        console.error("[cancel:expire]", err);
      }
    }
    await releaseReservations(String(order._id), "checkout cancelled by customer");
    await Order.updateOne(
      { _id: order._id, paymentStatus: "pending" },
      { paymentStatus: "failed", $push: { history: { by: "customer", message: "Checkout cancelled" } } }
    );
    return { ok: true };
  } catch (err) {
    console.error("[cancel]", err);
    return { ok: false, error: "Could not update the order." };
  }
}
