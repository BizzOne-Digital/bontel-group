import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireCustomer } from "@/lib/auth/session";
import { getOrderForCustomer } from "@/services/orders";
import { formatDate, formatMoney } from "@/utils";
import { AccountShell, StatusBadge } from "../../AccountShell";

export const metadata: Metadata = { title: "Order Details", robots: { index: false } };

export default function OrderDetailPage({ params }: PageProps<"/account/orders/[id]">) {
  return (
    <AccountShell title="Order Details" crumbs={[{ label: "Account", href: "/account" }, { label: "Orders", href: "/account/orders" }, { label: "Details" }]}>
      <Suspense fallback={<div className="skeleton h-96 w-full rounded-2xl" />}>
        <Detail params={params} />
      </Suspense>
    </AccountShell>
  );
}

async function Detail({ params }: { params: PageProps<"/account/orders/[id]">["params"] }) {
  const { id } = await params;
  const user = await requireCustomer(`/account/orders/${id}`);
  // Scoped by customer ID: customers can never load another customer's order.
  const o = await getOrderForCustomer(id, user.id);
  if (!o) notFound();
  const a = o.shippingAddress;
  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-2xl font-extrabold">{o.orderNumber}</h2>
          <p className="text-sm text-muted">Placed {formatDate(o.createdAt)}</p>
        </div>
        <div className="flex gap-2"><StatusBadge value={o.paymentStatus} /><StatusBadge value={o.fulfillmentStatus} /></div>
      </div>
      {o.trackingNumber && (
        <div className="card p-6">
          <h3 className="font-extrabold">Tracking</h3>
          <p className="mt-1">{o.trackingCarrier ? `${o.trackingCarrier}: ` : ""}<strong>{o.trackingNumber}</strong></p>
        </div>
      )}
      <div className="card p-6">
        <h3 className="mb-3 font-extrabold">Items</h3>
        <ul className="divide-y divide-line">
          {o.items.map((i, n) => (
            <li key={n} className="flex justify-between gap-4 py-3 text-[15px]">
              <span><Link href={`/product/${i.slug}`} className="font-semibold hover:text-brand">{i.name}</Link><span className="block text-sm text-muted">Qty {i.quantity} × {formatMoney(i.unitPriceCents, o.currency)}</span></span>
              <span className="font-bold">{formatMoney(i.lineTotalCents, o.currency)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 border-t border-line pt-4 text-[15px]">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(o.subtotalCents, o.currency)}</dd></div>
          <div className="flex justify-between"><dt>Shipping</dt><dd>{formatMoney(o.shippingCents, o.currency)}</dd></div>
          <div className="flex justify-between"><dt>Tax</dt><dd>{formatMoney(o.taxCents, o.currency)}</dd></div>
          <div className="flex justify-between text-lg font-extrabold"><dt>Total</dt><dd>{formatMoney(o.totalCents, o.currency)}</dd></div>
          {o.refundedCents > 0 && <div className="flex justify-between text-danger"><dt>Refunded</dt><dd>-{formatMoney(o.refundedCents, o.currency)}</dd></div>}
        </dl>
      </div>
      {a && (
        <div className="card p-6">
          <h3 className="font-extrabold">Shipping Address</h3>
          <address className="mt-2 not-italic text-[15px]">{a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.city}, {a.province} {a.postalCode}</address>
        </div>
      )}
    </div>
  );
}
