import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { connectDB } from "@/lib/db/connect";
import { getStripe } from "@/lib/payments/stripe";
import { sendEmail } from "@/lib/email";
import { Order, PaymentEvent } from "@/models/Order";
import { commitInventory, releaseReservations } from "@/services/orders";
import { formatMoney } from "@/utils";

/**
 * Stripe webhook. The raw body is verified with STRIPE_WEBHOOK_SECRET; every event is
 * processed at most once (PaymentEvent has a unique eventId). Orders are only marked
 * paid here — never from the success page redirect.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });

  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(raw, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  await connectDB();

  // Idempotency: claim the event. Duplicate deliveries of a processed event are acknowledged.
  try {
    await PaymentEvent.create({ eventId: event.id, type: event.type, status: "processing" });
  } catch (err: unknown) {
    if ((err as { code?: number }).code === 11000) {
      const existing = await PaymentEvent.findOne({ eventId: event.id }).lean();
      if (existing?.status === "processed") return NextResponse.json({ received: true, duplicate: true });
      // A previous attempt failed or is mid-flight: only retry if it failed.
      const reclaimed = await PaymentEvent.updateOne({ eventId: event.id, status: "failed" }, { status: "processing" });
      if (reclaimed.modifiedCount !== 1) return NextResponse.json({ received: true, inProgress: true }, { status: 409 });
    } else {
      throw err;
    }
  }

  try {
    await handleEvent(event);
    await PaymentEvent.updateOne({ eventId: event.id }, { status: "processed", processedAt: new Date() });
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("[stripe-webhook]", event.type, err);
    await PaymentEvent.updateOne({ eventId: event.id }, { status: "failed", error: err instanceof Error ? err.message : String(err) });
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}

async function handleEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status !== "paid") return; // async methods confirm later
      await markPaid(session);
      return;
    }
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId;
      if (!orderId) return;
      await releaseReservations(orderId, event.type === "checkout.session.expired" ? "payment session expired" : "payment failed");
      await Order.updateOne(
        { _id: orderId, paymentStatus: "pending" },
        { paymentStatus: "failed", $push: { history: { by: "stripe", message: `Payment not completed (${event.type})` } } }
      );
      return;
    }
    case "charge.refunded": {
      const charge = event.data.object as Stripe.Charge;
      const piId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
      if (!piId) return;
      const order = await Order.findOne({ stripePaymentIntentId: piId });
      if (!order) return;
      const refunded = charge.amount_refunded;
      order.refundedCents = refunded;
      order.paymentStatus = refunded >= order.totalCents ? "refunded" : "partially_refunded";
      order.history.push({ at: new Date(), by: "stripe", message: `Refund synced: ${formatMoney(refunded, order.currency)} refunded` });
      await order.save();
      return;
    }
    default:
      return;
  }
}

async function markPaid(session: Stripe.Checkout.Session) {
  const orderId = session.metadata?.orderId;
  if (!orderId) throw new Error("Session missing orderId metadata");
  const order = await Order.findById(orderId);
  if (!order) throw new Error(`Order ${orderId} not found`);
  if (order.paymentStatus === "paid") return;

  if (session.amount_total !== order.totalCents || session.currency?.toUpperCase() !== order.currency) {
    order.history.push({ at: new Date(), by: "system", message: `AMOUNT MISMATCH: Stripe ${session.amount_total} ${session.currency} vs order ${order.totalCents} ${order.currency}` });
  }
  order.paymentStatus = "paid";
  order.paidAt = new Date();
  order.stripeSessionId = session.id;
  order.stripePaymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  order.history.push({ at: new Date(), by: "stripe", message: "Payment confirmed by Stripe" });
  await order.save();

  await commitInventory(String(order._id));

  await sendEmail({
    to: order.email,
    subject: `Order confirmation ${order.orderNumber} — FindYourParts`,
    text: [
      `Hi ${order.contact?.name ?? ""},`,
      "",
      `Thank you for your order ${order.orderNumber}. Your payment has been received.`,
      "",
      ...order.items.map((i) => `${i.quantity} × ${i.name} — ${formatMoney(i.lineTotalCents, order.currency)}`),
      "",
      `Total: ${formatMoney(order.totalCents, order.currency)}`,
      "",
      "We'll be in touch when your order ships.",
      "FindYourParts by Bontel Group",
    ].join("\n"),
  });
  if (process.env.CONTACT_EMAIL) {
    await sendEmail({
      to: process.env.CONTACT_EMAIL,
      subject: `New paid order ${order.orderNumber}`,
      text: `A new order was paid: ${order.orderNumber} — ${formatMoney(order.totalCents, order.currency)} (${order.email}).`,
    });
  }
}
