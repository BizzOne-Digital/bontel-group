import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2, Clock } from "lucide-react";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { sha256 } from "@/lib/auth/crypto";
import { Order } from "@/models/Order";
import { formatMoney } from "@/utils";
import { ClearCart } from "../ClearCart";

export const metadata: Metadata = { title: "Order Received", robots: { index: false } };

export default function SuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  return (
    <div className="container-x section-y">
      <Suspense fallback={<div className="skeleton mx-auto h-72 max-w-xl rounded-2xl" />}>
        <Result searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Result({ searchParams }: { searchParams: PageProps<"/checkout/success">["searchParams"] }) {
  const { order: orderId, t } = await searchParams;
  let order: { orderNumber: string; paymentStatus: string; totalCents: number; currency: string; email: string } | null = null;
  if (typeof orderId === "string" && typeof t === "string" && Types.ObjectId.isValid(orderId)) {
    await connectDB();
    order = await Order.findOne({ _id: orderId, accessTokenHash: sha256(t) })
      .select("orderNumber paymentStatus totalCents currency email")
      .lean();
  }
  if (!order) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <h1 className="text-3xl font-extrabold">Order not found</h1>
        <p className="mt-3 text-muted">If you completed a payment, a confirmation will be emailed to you.</p>
        <Link href="/shop" className="btn-primary mt-6">Continue Shopping</Link>
      </div>
    );
  }
  // Payment status is set ONLY by the verified Stripe webhook — the redirect itself proves nothing.
  const paid = order.paymentStatus === "paid";
  return (
    <div className="card mx-auto max-w-xl p-8 text-center sm:p-10">
      <ClearCart />
      {paid ? <CheckCircle2 className="mx-auto h-14 w-14 text-success" /> : <Clock className="mx-auto h-14 w-14 text-warning" />}
      <h1 className="mt-4 text-3xl font-extrabold">{paid ? "Thank you for your order!" : "We're confirming your payment"}</h1>
      <p className="mt-3 text-muted">
        Order <strong className="text-ink">{order.orderNumber}</strong> · {formatMoney(order.totalCents, order.currency)}
      </p>
      <p className="mt-3 text-[15px] text-muted">
        {paid
          ? `A confirmation has been sent to ${order.email}.`
          : "This usually takes a few seconds. Refresh this page shortly — you'll also receive an email once payment is confirmed."}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="btn-primary">Continue Shopping</Link>
        <Link href="/contact" className="btn-outline">Questions? Contact Us</Link>
      </div>
    </div>
  );
}
