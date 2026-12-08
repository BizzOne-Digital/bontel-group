import Link from "next/link";
import { AdminHeader, AdminPagination, Empty, th, td } from "@/components/admin/ui";
import { StatusBadge } from "@/app/(storefront)/account/AccountShell";
import { listAdminOrders } from "@/services/admin";
import { formatDate, formatMoney } from "@/utils";

export const metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const payment = typeof sp.payment === "string" ? sp.payment : "";
  const fulfillment = typeof sp.fulfillment === "string" ? sp.fulfillment : "";
  const page = Number(sp.page) || 1;
  const r = await listAdminOrders({ q, payment, fulfillment, page });
  const href = (p: number) => `/admin/orders?${new URLSearchParams({ q, payment, fulfillment, page: String(p) })}`;
  return (
    <>
      <AdminHeader title="Orders" description={`${r.total} order(s)`} />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Order # or customer email/name" aria-label="Search orders" className="input min-h-10 w-72" />
        <select name="payment" defaultValue={payment} aria-label="Payment status" className="input min-h-10 w-44">
          <option value="">All payments</option>
          {["pending", "paid", "failed", "refunded", "partially_refunded"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <select name="fulfillment" defaultValue={fulfillment} aria-label="Fulfillment status" className="input min-h-10 w-44">
          <option value="">All fulfillment</option>
          {["unfulfilled", "processing", "shipped", "delivered", "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="btn-dark min-h-10">Filter</button>
      </form>
      {r.items.length === 0 ? (
        <Empty>No orders match.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-surface"><tr><th className={th}>Order</th><th className={th}>Date</th><th className={th}>Customer</th><th className={th}>Items</th><th className={th}>Payment</th><th className={th}>Fulfillment</th><th className={`${th} text-right`}>Total</th></tr></thead>
            <tbody>
              {r.items.map((o) => (
                <tr key={o._id} className="border-t border-line">
                  <td className={td}><Link href={`/admin/orders/${o._id}`} className="font-bold text-brand">{o.orderNumber}</Link></td>
                  <td className={td}>{formatDate(o.createdAt)}</td>
                  <td className={td}><span className="block font-semibold">{o.contact?.name}</span><span className="text-xs text-muted">{o.email}</span></td>
                  <td className={td}>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                  <td className={td}><StatusBadge value={o.paymentStatus} /></td>
                  <td className={td}><StatusBadge value={o.fulfillmentStatus} /></td>
                  <td className={`${td} text-right font-semibold`}>{formatMoney(o.totalCents, o.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AdminPagination page={r.page} pages={r.pages} baseHref={href} />
    </>
  );
}
