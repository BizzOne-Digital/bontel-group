import Link from "next/link";
import { AdminHeader, AdminPagination, Empty, th, td } from "@/components/admin/ui";
import { StockAdjuster } from "@/components/admin/StockAdjuster";
import { listAdminProducts } from "@/services/admin";

export const metadata = { title: "Inventory" };

export default async function InventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  const sp = await searchParams;
  const stock = typeof sp.stock === "string" ? sp.stock : "";
  const q = typeof sp.q === "string" ? sp.q : "";
  const r = await listAdminProducts({ stock, q, page: Number(sp.page) || 1 });
  const tab = (v: string, label: string) => (
    <Link href={`/admin/inventory${v ? `?stock=${v}` : ""}`} className={`rounded-full px-4 py-2 text-sm font-semibold ${stock === v ? "bg-brand text-white" : "bg-white text-ink"}`}>{label}</Link>
  );
  return (
    <>
      <AdminHeader title="Inventory" description="Stock levels, reservations from in-progress checkouts, and quick adjustments." />
      <div className="mb-4 flex flex-wrap gap-2">{tab("", "All")}{tab("low", "Low stock")}{tab("out", "Out of stock")}</div>
      {r.items.length === 0 ? <Empty>Nothing here.</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-surface"><tr><th className={th}>Product</th><th className={th}>In stock</th><th className={th}>Reserved</th><th className={th}>Available</th><th className={th}>Threshold</th><th className={th}>Adjust</th></tr></thead>
            <tbody>{r.items.map((p) => (
              <tr key={p._id} className="border-t border-line">
                <td className={td}><Link href={`/admin/products/${p._id}`} className="font-semibold hover:text-brand">{p.name}</Link><span className="block text-xs text-muted">{p.sku}</span></td>
                <td className={`${td} font-bold ${p.stock <= 0 ? "text-danger" : p.stock <= p.lowStockThreshold ? "text-amber-600" : ""}`}>{p.stock}</td>
                <td className={td}>{p.reserved ?? 0}</td>
                <td className={td}>{Math.max(0, p.stock - (p.reserved ?? 0))}</td>
                <td className={td}>{p.lowStockThreshold}</td>
                <td className={td}><StockAdjuster id={p._id} stock={p.stock} compact /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <AdminPagination page={r.page} pages={r.pages} baseHref={(p) => `/admin/inventory?stock=${stock}&page=${p}`} />
    </>
  );
}
