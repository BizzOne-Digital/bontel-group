import { AdminHeader, AdminPagination, Empty, th, td } from "@/components/admin/ui";
import { listCustomers } from "@/services/admin";
import { formatDate, formatMoney } from "@/utils";

export const metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const r = await listCustomers(q, Number(sp.page) || 1);
  return (
    <>
      <AdminHeader title="Customers" description={`${r.total} registered customer(s). Guest checkouts appear on orders only.`} />
      <form className="mb-4 flex gap-2" role="search"><input name="q" defaultValue={q} aria-label="Search customers" placeholder="Name or email" className="input min-h-10 w-72" /><button className="btn-dark min-h-10">Search</button></form>
      {r.items.length === 0 ? <Empty>No customers yet.</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-surface"><tr><th className={th}>Name</th><th className={th}>Email</th><th className={th}>Joined</th><th className={th}>Paid orders</th><th className={`${th} text-right`}>Net spent</th></tr></thead>
            <tbody>{r.items.map((u) => (
              <tr key={u._id} className="border-t border-line">
                <td className={`${td} font-semibold`}>{u.name}</td>
                <td className={td}><a href={`/admin/orders?q=${encodeURIComponent(u.email)}`} className="text-brand">{u.email}</a></td>
                <td className={td}>{formatDate(u.createdAt)}</td>
                <td className={td}>{u.orders}</td>
                <td className={`${td} text-right font-semibold`}>{formatMoney(u.spentCents)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <AdminPagination page={r.page} pages={r.pages} baseHref={(p) => `/admin/customers?q=${encodeURIComponent(q)}&page=${p}`} />
    </>
  );
}
