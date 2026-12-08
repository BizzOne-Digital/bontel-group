import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCustomer } from "@/lib/auth/session";
import { listOrdersForCustomer } from "@/services/orders";
import { formatDate, formatMoney } from "@/utils";
import { AccountShell, StatusBadge } from "../AccountShell";

export const metadata: Metadata = { title: "My Orders", robots: { index: false } };

export default function OrdersPage() {
  return (
    <AccountShell title="My Orders" crumbs={[{ label: "Account", href: "/account" }, { label: "Orders" }]}>
      <Suspense fallback={<div className="skeleton h-64 w-full rounded-2xl" />}>
        <OrdersList />
      </Suspense>
    </AccountShell>
  );
}

async function OrdersList() {
  const user = await requireCustomer("/account/orders");
  const orders = await listOrdersForCustomer(user.id);
  if (!orders.length) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-xl font-extrabold">No orders yet</h2>
        <p className="mt-2 text-muted">Orders you place while logged in will appear here.</p>
        <Link href="/shop" className="btn-primary mt-6">Start Shopping</Link>
      </div>
    );
  }
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-[15px]">
        <thead className="border-b border-line bg-surface text-sm text-muted">
          <tr><th className="p-4">Order</th><th className="p-4">Date</th><th className="p-4">Payment</th><th className="p-4">Status</th><th className="p-4 text-right">Total</th></tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o._id} className="border-b border-line last:border-0">
              <td className="p-4"><Link href={`/account/orders/${o._id}`} className="font-bold text-brand hover:underline">{o.orderNumber}</Link></td>
              <td className="p-4">{formatDate(o.createdAt)}</td>
              <td className="p-4"><StatusBadge value={o.paymentStatus} /></td>
              <td className="p-4"><StatusBadge value={o.fulfillmentStatus} /></td>
              <td className="p-4 text-right font-bold">{formatMoney(o.totalCents, o.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
