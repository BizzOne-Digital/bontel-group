"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { adminAction } from "@/lib/auth/admin";
import { connectDB } from "@/lib/db/connect";
import { audit } from "@/lib/security";
import { sendEmail } from "@/lib/email";
import { getStripe, isStripeConfigured } from "@/lib/payments/stripe";
import { Order } from "@/models/Order";
import { commitInventory } from "@/services/orders";
import { formatMoney } from "@/utils";

const updateSchema = z.object({
  fulfillmentStatus: z.enum(["unfulfilled", "processing", "shipped", "delivered", "cancelled"]),
  trackingNumber: z.string().trim().max(120).optional().or(z.literal("")),
  trackingCarrier: z.string().trim().max(60).optional().or(z.literal("")),
  internalNotes: z.string().trim().max(5000).optional().or(z.literal("")),
  notifyCustomer: z.boolean().optional(),
});

/**
 * Admins can change fulfillment, tracking and notes. Payment status is deliberately NOT
 * editable here — it only changes from verified Stripe events (or the Stripe sync below).
 */
export async function updateOrder(id: string, raw: unknown) {
  return adminAction<undefined>(async (admin) => {
    if (!Types.ObjectId.isValid(id)) return { ok: false, error: "Invalid order" };
    const parsed = updateSchema.safeParse(raw);
    if (!parsed.success) return { ok: false, error: "Invalid update" };
    await connectDB();
    const order = await Order.findById(id);
    if (!order) return { ok: false, error: "Order not found" };
    const d = parsed.data;
    if (["shipped", "delivered"].includes(d.fulfillmentStatus) && order.paymentStatus !== "paid" && order.paymentStatus !== "partially_refunded") {
      return { ok: false, error: "Only paid orders can be marked as shipped or delivered." };
    }
    const changes: string[] = [];
    if (order.fulfillmentStatus !== d.fulfillmentStatus) changes.push(`status ${order.fulfillmentStatus} → ${d.fulfillmentStatus}`);
    if ((order.trackingNumber ?? "") !== (d.trackingNumber ?? "")) changes.push(`tracking ${d.trackingNumber || "removed"}`);
    order.fulfillmentStatus = d.fulfillmentStatus;
    order.trackingNumber = d.trackingNumber || undefined;
    order.trackingCarrier = d.trackingCarrier || undefined;
    order.internalNotes = d.internalNotes || undefined;
    if (changes.length) order.history.push({ at: new Date(), by: admin.email, message: changes.join("; ") });
    await order.save();
    await audit(admin, "order.update", "Order", id, { changes });
    if (d.notifyCustomer && changes.length) {
      await sendEmail({
        to: order.email,
        subject: `Update on your order ${order.orderNumber}`,
        text: `Hi ${order.contact?.name ?? ""},\n\nYour order ${order.orderNumber} is now: ${d.fulfillmentStatus}.${d.trackingNumber ? `\nTracking: ${d.trackingCarrier ? `${d.trackingCarrier} ` : ""}${d.trackingNumber}` : ""}\n\nFindYourParts by Bontel Group`,
      });
    }
    revalidatePath(`/admin/orders/${id}`);
    return { ok: true, message: "Order updated." };
  });
}

/** Re-read the payment state directly from Stripe (e.g. if a webhook was missed). */
export async function syncOrderWithStripe(id: string) {
  return adminAction<undefined>(async (admin) => {
    if (!isStripeConfigured()) return { ok: false, error: "Stripe is not configured." };
    await connectDB();
    const order = await Order.findById(id);
    if (!order?.stripeSessionId) return { ok: false, error: "This order has no Stripe session." };
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId, { expand: ["payment_intent.latest_charge"] });
    const pi = session.payment_intent && typeof session.payment_intent !== "string" ? session.payment_intent : null;
    const charge = pi?.latest_charge && typeof pi.latest_charge !== "string" ? pi.latest_charge : null;
    const notes: string[] = [];
    if (session.payment_status === "paid" && order.paymentStatus === "pending") {
      order.paymentStatus = "paid";
      order.paidAt = new Date();
      order.stripePaymentIntentId = pi?.id;
      notes.push("marked paid (verified with Stripe)");
    }
    if (charge && charge.amount_refunded > 0) {
      order.refundedCents = charge.amount_refunded;
      order.paymentStatus = charge.amount_refunded >= order.totalCents ? "refunded" : "partially_refunded";
      notes.push(`refunds synced: ${formatMoney(charge.amount_refunded, order.currency)}`);
    }
    if (!notes.length) return { ok: true, message: "Already in sync with Stripe." };
    order.history.push({ at: new Date(), by: admin.email, message: `Stripe sync: ${notes.join("; ")}` });
    await order.save();
    if (order.paymentStatus === "paid") await commitInventory(String(order._id));
    await audit(admin, "order.stripe_sync", "Order", id, { notes });
    revalidatePath(`/admin/orders/${id}`);
    return { ok: true, message: `Synced: ${notes.join("; ")}` };
  });
}
