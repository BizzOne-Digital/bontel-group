import Link from "next/link";
import { AdminHeader, AdminPagination } from "@/components/admin/ui";
import { ProductTable } from "@/components/admin/ProductTable";
import { CsvTools } from "@/components/admin/CsvTools";
import { getAllCategoriesAdmin, listAdminProducts } from "@/services/admin";

export const metadata = { title: "Products" };

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const page = Number(sp.page) || 1;
  const [result, categories] = await Promise.all([listAdminProducts({ q, status, category, page }), getAllCategoriesAdmin()]);
  const href = (p: number) => `/admin/products?${new URLSearchParams({ q, status, category, page: String(p) })}`;
  return (
    <>
      <AdminHeader title="Products" description={`${result.total} product(s)`} actions={<Link href="/admin/products/new" className="btn-primary">Add Product</Link>} />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <form className="flex flex-wrap gap-2" role="search">
          <label className="sr-only" htmlFor="pq">Search</label>
          <input id="pq" name="q" defaultValue={q} placeholder="Search name, SKU, part #, brand" className="input min-h-10 w-64" />
          <select name="status" defaultValue={status} className="input min-h-10 w-40" aria-label="Status">
            <option value="">Active (all)</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
          <select name="category" defaultValue={category} className="input min-h-10 w-48" aria-label="Category">
            <option value="">All categories</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
          <button className="btn-dark min-h-10">Filter</button>
        </form>
        <CsvTools />
      </div>
      <ProductTable rows={result.items} />
      <AdminPagination page={result.page} pages={result.pages} baseHref={href} />
    </>
  );
}
