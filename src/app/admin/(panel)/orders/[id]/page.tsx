import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader, Panel } from "@/components/admin/ui";
import { OrderEditor } from "@/components/admin/OrderEditor";
import { StatusBadge } from "@/app/(storefront)/account/AccountShell";
import { getAdminOrder } from "@/services/admin";
import { formatDate, formatMoney } from "@/utils";

export const metadata = { title: "Order" };

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  const o = await getAdminOrder(id);
  if (!o) notFound();
  const addr = (a?: typeof o.shippingAddress) =>
    a ? <address className="not-italic text-sm leading-6">{a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.city}, {a.province} {a.postalCode}<br />{a.country}{a.phone ? <><br />{a.phone}</> : null}</address> : <p className="text-sm text-muted">—</p>;
  return (
    <>
      <AdminHeader
        title={`Order ${o.orderNumber}`}
        description={`Placed ${formatDate(o.createdAt)}`}
        actions={<div className="flex items-center gap-2"><StatusBadge value={o.paymentStatus} /><StatusBadge value={o.fulfillmentStatus} /></div>}
      />
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Panel title="Items">
            <ul className="divide-y divide-line">
              {o.items.map((i, n) => (
                <li key={n} className="flex justify-between gap-4 py-3 text-sm">
                  <span><Link href={`/admin/products/${i.product}`} className="font-semibold hover:text-brand">{i.name}</Link><span className="block text-xs text-muted">{i.sku} · {i.condition} · {i.quantity} × {formatMoney(i.unitPriceCents, o.currency)}</span></span>
                  <span className="font-bold">{formatMoney(i.lineTotalCents, o.currency)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(o.subtotalCents, o.currency)}</dd></div>
              <div className="flex justify-between"><dt>Shipping ({o.shippingMethod?.label})</dt><dd>{formatMoney(o.shippingCents, o.currency)}</dd></div>
              <div className="flex justify-between"><dt>Tax</dt><dd>{formatMoney(o.taxCents, o.currency)}</dd></div>
              <div className="flex justify-between text-base font-extrabold"><dt>Total</dt><dd>{formatMoney(o.totalCents, o.currency)}</dd></div>
              {o.refundedCents > 0 && <div className="flex justify-between text-danger"><dt>Refunded</dt><dd>-{formatMoney(o.refundedCents, o.currency)}</dd></div>}
            </dl>
          </Panel>
          <div className="grid gap-6 md:grid-cols-3">
            <Panel title="Customer">
              <p className="text-sm font-semibold">{o.contact?.name}</p>
              <a href={`mailto:${o.email}`} className="text-sm text-brand">{o.email}</a>
              {o.contact?.phone && <p className="text-sm">{o.contact.phone}</p>}
              <p className="mt-2 text-xs text-muted">{o.customer ? "Registered customer" : "Guest checkout"}</p>
            </Panel>
            <Panel title="Shipping">{addr(o.shippingAddress)}</Panel>
            <Panel title="Billing">{addr(o.billingAddress)}</Panel>
          </div>
          <Panel title="History">
            <ol className="space-y-2 text-sm">
              {[...(o.history ?? [])].reverse().map((h, n) => (
                <li key={n} className={h.message?.startsWith("STOCK CONFLICT") || h.message?.startsWith("AMOUNT MISMATCH") ? "rounded-lg bg-red-50 p-2 text-danger" : ""}>
                  <span className="text-xs text-muted">{h.at ? new Date(h.at).toLocaleString("en-CA") : ""} · {h.by}</span><br />{h.message}
                </li>
              ))}
            </ol>
          </Panel>
        </div>
        <div className="space-y-6">
          <OrderEditor id={o._id} fulfillmentStatus={o.fulfillmentStatus} trackingNumber={o.trackingNumber ?? undefined} trackingCarrier={o.trackingCarrier ?? undefined} internalNotes={o.internalNotes ?? undefined} hasStripe={Boolean(o.stripeSessionId)} />
          <Panel title="Payment">
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between"><dt>Status</dt><dd><StatusBadge value={o.paymentStatus} /></dd></div>
              {o.paidAt && <div className="flex justify-between"><dt>Paid at</dt><dd>{new Date(o.paidAt).toLocaleString("en-CA")}</dd></div>}
              {o.stripePaymentIntentId && <div className="flex justify-between gap-2"><dt>Payment intent</dt><dd className="truncate font-mono text-xs">{o.stripePaymentIntentId}</dd></div>}
            </dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
