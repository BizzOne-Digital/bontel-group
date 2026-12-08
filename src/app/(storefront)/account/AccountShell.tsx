import Link from "next/link";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/lib/auth/actions";
import { PageBanner } from "@/components/shared/PageBanner";

export function AccountShell({ title, crumbs, children }: { title: string; crumbs: { label: string; href?: string }[]; children: React.ReactNode }) {
  return (
    <>
      <PageBanner title={title} crumbs={crumbs} />
      <div className="container-x section-y grid gap-8 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Account" className="card h-fit p-3">
          <ul className="space-y-1">
            <li><Link href="/account" className="flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-surface hover:text-brand">Account Details</Link></li>
            <li><Link href="/account/orders" className="flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-surface hover:text-brand">My Orders</Link></li>
            <li>
              <form action={logoutAction}>
                <button className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 font-semibold text-danger hover:bg-red-50"><LogOut className="h-4 w-4" /> Log Out</button>
              </form>
            </li>
          </ul>
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}

export const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  paid: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-700",
  refunded: "bg-slate-200 text-slate-700",
  partially_refunded: "bg-slate-200 text-slate-700",
  unfulfilled: "bg-slate-100 text-slate-700",
  processing: "bg-blue-100 text-blue-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-700",
};

export function StatusBadge({ value }: { value: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${STATUS_STYLES[value] ?? "bg-slate-100"}`}>{value.replace("_", " ")}</span>;
}
