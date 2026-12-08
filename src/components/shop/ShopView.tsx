import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { getCategories, getFacets, searchProducts, type ShopQuery } from "@/services/catalog";
import { ProductCard } from "@/components/product/ProductCard";
import { ShopFilters } from "./ShopFilters";
import { ShopToolbar } from "./ShopToolbar";
import { Pagination } from "./Pagination";

const KEYS: (keyof ShopQuery)[] = ["q", "brand", "min", "max", "condition", "availability", "year", "make", "model", "sort", "page"];

export function normalizeQuery(sp: Record<string, string | string[] | undefined>, category?: string): ShopQuery {
  const out: ShopQuery = {};
  for (const k of KEYS) {
    const v = sp[k];
    const s = Array.isArray(v) ? v[0] : v;
    if (s) out[k] = s.slice(0, 120);
  }
  if (category) out.category = category;
  else if (typeof sp.category === "string") out.category = sp.category.slice(0, 100);
  return out;
}

export async function ShopView({ query, basePath }: { query: ShopQuery; basePath: string }) {
  const [result, facets, categories] = await Promise.all([searchProducts(query), getFacets(), getCategories()]);
  return (
    <div className="container-x grid gap-8 py-10 lg:grid-cols-[260px_1fr] lg:py-14">
      <ShopFilters
        basePath={basePath}
        categories={categories.map((c) => ({ name: c.name, slug: c.slug }))}
        facets={facets}
        activeCategory={query.category}
      />
      <div className="min-w-0">
        <ShopToolbar total={result.total} basePath={basePath} />
        {result.items.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-line bg-surface px-6 py-16 text-center">
            <PackageSearch className="mx-auto h-12 w-12 text-brand" aria-hidden="true" />
            <h2 className="mt-4 text-xl font-extrabold">No parts match your search</h2>
            <p className="mx-auto mt-2 max-w-md text-muted">
              Try removing a filter, searching by manufacturer part number, or contact us and we&apos;ll check our inventory.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/shop" className="btn-primary">Clear all filters</Link>
              <Link href="/contact" className="btn-outline">Contact Us</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
              {result.items.map((p, i) => (
                <ProductCard key={p._id} product={p} priority={i < 3} />
              ))}
            </div>
            <Pagination page={result.page} pages={result.pages} />
          </>
        )}
      </div>
    </div>
  );
}

export function ShopSkeleton() {
  return (
    <div className="container-x grid gap-8 py-10 lg:grid-cols-[260px_1fr] lg:py-14">
      <div className="hidden space-y-4 lg:block">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skeleton h-24 w-full rounded-xl" />
        ))}
      </div>
      <div>
        <div className="skeleton h-12 w-full rounded-xl" />
        <div className="mt-6 grid grid-cols-2 gap-5 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="rounded-2xl border border-line p-4">
              <div className="skeleton aspect-square w-full" />
              <div className="skeleton mt-4 h-4 w-3/4" />
              <div className="skeleton mt-3 h-10 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
