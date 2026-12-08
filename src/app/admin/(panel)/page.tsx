import Link from "next/link";
import { AdminHeader, Panel, StatCard, Empty, th, td } from "@/components/admin/ui";
import { StatusBadge } from "@/app/(storefront)/account/AccountShell";
import { getDashboardStats } from "@/services/admin";
import { isStripeConfigured, isStripeTestMode } from "@/lib/payments/stripe";
import { isEmailConfigured } from "@/lib/email";
import { formatDate, formatMoney } from "@/utils";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const s = await getDashboardStats();
  const warnings = [
    !isStripeConfigured() && "Stripe is not configured — checkout is disabled until STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are set.",
    isStripeConfigured() && isStripeTestMode() && "Payments are in Stripe TEST mode. Switch to live keys only after business approval.",
    isStripeConfigured() && !process.env.STRIPE_WEBHOOK_SECRET && "STRIPE_WEBHOOK_SECRET is missing — orders cannot be marked as paid.",
    !isEmailConfigured() && "SMTP is not configured — order confirmations and contact notifications are not emailed.",
  ].filter(Boolean) as string[];

  return (
    <>
      <AdminHeader
        title="Dashboard"
        description="Live figures from your store database."
        actions={<Link href="/admin/products/new" className="btn-primary">Add Product</Link>}
      />
      {warnings.length > 0 && (
        <ul className="mb-6 space-y-2">
          {warnings.map((w) => (
            <li key={w} className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">{w}</li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total products" value={s.total} hint={`${s.published} published`} href="/admin/products" />
        <StatCard label="Paid revenue (net of refunds)" value={formatMoney(s.revenueCents)} tone="good" href="/admin/orders?payment=paid" />
        <StatCard label="Total orders" value={s.orders} hint="Excludes failed/abandoned checkouts" href="/admin/orders" />
        <StatCard label="Paid orders to fulfil" value={s.pending} tone={s.pending ? "warn" : "default"} href="/admin/orders?payment=paid&fulfillment=unfulfilled" />
        <StatCard label="Low-stock products" value={s.lowStock} tone={s.lowStock ? "warn" : "default"} href="/admin/inventory?stock=low" />
        <StatCard label="Out-of-stock products" value={s.outOfStock} tone={s.outOfStock ? "danger" : "default"} href="/admin/inventory?stock=out" />
        <StatCard label="New contact messages" value={s.newMessages} tone={s.newMessages ? "warn" : "default"} href="/admin/messages" />
        <StatCard label="Published products" value={s.published} href="/admin/products?status=published" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Recent orders" actions={<Link href="/admin/orders" className="text-sm font-semibold text-brand">View all</Link>}>
          {s.recentOrders.length === 0 ? (
            <Empty>No orders yet.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead><tr><th className={th}>Order</th><th className={th}>Date</th><th className={th}>Payment</th><th className={th}>Status</th><th className={`${th} text-right`}>Total</th></tr></thead>
                <tbody>
                  {s.recentOrders.map((o) => (
                    <tr key={o._id} className="border-t border-line">
                      <td className={td}><Link href={`/admin/orders/${o._id}`} className="font-bold text-brand">{o.orderNumber}</Link></td>
                      <td className={td}>{formatDate(o.createdAt)}</td>
                      <td className={td}><StatusBadge value={o.paymentStatus} /></td>
                      <td className={td}><StatusBadge value={o.fulfillmentStatus} /></td>
                      <td className={`${td} text-right font-semibold`}>{formatMoney(o.totalCents, o.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
        <Panel title="Recent product activity" actions={<Link href="/admin/products" className="text-sm font-semibold text-brand">View all</Link>}>
          {s.recentProducts.length === 0 ? (
            <Empty>No products yet. <Link className="text-brand underline" href="/admin/products/new">Add your first product</Link>.</Empty>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {s.recentProducts.map((p) => (
                <li key={p._id} className="flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0">
                    <Link href={`/admin/products/${p._id}`} className="block truncate font-semibold hover:text-brand">{p.name}</Link>
                    <span className="text-xs text-muted">{p.sku} · updated {formatDate(p.updatedAt)}</span>
                  </span>
                  <span className="flex items-center gap-2 text-xs"><span className="text-muted">Stock {p.stock}</span><StatusBadge value={p.status} /></span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
