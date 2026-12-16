import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, ChevronRight } from "lucide-react";
import { getProductBySlug, getRelatedProducts } from "@/services/catalog";
import { getPublishedPage, getSettings } from "@/services/content";
import { ProductGallery } from "@/components/product/ProductGallery";
import { PurchasePanel } from "@/components/product/PurchasePanel";
import { ProductGrid } from "@/components/home/Sections";
import { CONDITION_LABELS, type ProductDTO } from "@/types";
import { formatMoney, safeImage, siteUrl } from "@/utils";

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: "Product not found" };
  const description = p.seoDescription || p.shortDescription || `${p.name} — ${CONDITION_LABELS[p.condition]}. ${formatMoney(p.priceCents)}.`;
  return {
    title: p.seoTitle || p.name,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description, images: p.image ? [{ url: p.image }] : undefined },
  };
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: { params: PageProps<"/product/[slug]">["params"] }) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();
  const [related, shippingPage, settings] = await Promise.all([
    getRelatedProducts(p._id, p.category?._id),
    getPublishedPage("shipping-returns"),
    getSettings(),
  ]);
  const shippingMethods = settings.commerce.shippingMethods;
  const images = [p.image, ...(p.gallery ?? [])].filter((x): x is string => Boolean(x));
  const inStock = p.stock > 0;

  return (
    <>
      <div className="border-b border-line bg-surface">
        <nav aria-label="Breadcrumb" className="container-x py-4">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
            <li><Link href="/" className="hover:text-brand">Home</Link></li>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <li><Link href="/shop" className="hover:text-brand">Shop</Link></li>
            {p.category && (
              <>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <li><Link href={`/shop/${p.category.slug}`} className="hover:text-brand">{p.category.name}</Link></li>
              </>
            )}
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <li aria-current="page" className="line-clamp-1 font-semibold text-ink">{p.name}</li>
          </ol>
        </nav>
      </div>

      <section className="container-x grid gap-10 py-10 lg:grid-cols-2 lg:gap-14 lg:py-14">
        <ProductGallery images={images} name={p.name} />
        <div>
          {p.category && <p className="text-sm font-bold uppercase tracking-wider text-brand">{p.category.name}</p>}
          <h1 className="mt-2 text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold leading-tight">{p.name}</h1>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-[15px] sm:grid-cols-3">
            {p.brand && <Meta label="Brand" value={p.brand} />}
            {p.mpn && <Meta label="Part Number" value={p.mpn} />}
            <Meta label="SKU" value={p.sku} />
          </dl>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="rounded-md bg-navy-950 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-white">
              {CONDITION_LABELS[p.condition]}
            </span>
            <span className={`text-sm font-bold ${inStock ? "text-success" : "text-danger"}`}>
              {inStock ? `In stock (${p.stock} available)` : "Out of stock"}
            </span>
          </div>
          <p className="mt-6 font-heading text-[clamp(1.6rem,3vw,2.1rem)] font-extrabold">{formatMoney(p.priceCents, p.currency)}</p>
          {p.shortDescription && <p className="mt-4 text-[16px] leading-relaxed text-ink/80">{p.shortDescription}</p>}
          <div className="mt-6">
            <PurchasePanel product={p} />
          </div>
          <div className="mt-6 flex gap-3 rounded-xl border border-warning/40 bg-amber-50 p-4 text-sm text-ink/80">
            <AlertTriangle className="h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
            <p>
              This item comes from returned or undelivered shipments. Please review the listed condition, photos and
              compatibility details, and confirm fitment with your vehicle documentation before purchasing.
            </p>
          </div>
        </div>
      </section>

      <section className="container-x grid gap-8 pb-14 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-8">
          {p.description && (
            <Block title="Description">
              <div className="prose-content whitespace-pre-line">{p.description}</div>
            </Block>
          )}
          {p.specifications?.length > 0 && (
            <Block title="Specifications">
              <table className="w-full text-[15px]">
                <tbody>
                  {p.specifications.map((s, i) => (
                    <tr key={i} className="border-b border-line last:border-0">
                      <th scope="row" className="w-2/5 py-3 pr-4 text-left font-semibold text-muted">{s.label}</th>
                      <td className="py-3">{s.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Block>
          )}
          <Block title="Vehicle Compatibility">
            {p.compatibility?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-[15px]">
                  <thead>
                    <tr className="border-b border-line text-left text-muted">
                      <th className="py-2 pr-3">Years</th><th className="py-2 pr-3">Make</th><th className="py-2 pr-3">Model</th><th className="py-2">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.compatibility.map((c, i) => (
                      <tr key={i} className="border-b border-line last:border-0">
                        <td className="py-2.5 pr-3">{c.yearFrom && c.yearTo ? (c.yearFrom === c.yearTo ? c.yearFrom : `${c.yearFrom}–${c.yearTo}`) : "—"}</td>
                        <td className="py-2.5 pr-3">{c.make}</td>
                        <td className="py-2.5 pr-3">{c.model}{c.trim ? ` ${c.trim}` : ""}</td>
                        <td className="py-2.5 text-muted">{c.notes || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-[15px] text-muted">
                Compatibility information has not been listed for this item. Please match the manufacturer part number
                {p.mpn ? ` (${p.mpn})` : ""} with your vehicle, or <Link href="/contact" className="text-brand underline">contact us</Link> before ordering.
              </p>
            )}
          </Block>
        </div>
        <aside className="space-y-6">
          <Block title="Condition Details">
            <p className="text-[15px] font-semibold">{CONDITION_LABELS[p.condition]}</p>
            <p className="mt-2 whitespace-pre-line text-[15px] text-muted">{p.conditionNotes || "No additional condition notes were provided for this item."}</p>
          </Block>
          {(p.packageContents || p.weightKg || p.dimensions) && (
            <Block title="Package">
              {p.packageContents && <p className="whitespace-pre-line text-[15px]">{p.packageContents}</p>}
              <dl className="mt-3 space-y-1 text-[15px]">
                {p.weightKg ? <div><dt className="inline font-semibold">Weight: </dt><dd className="inline">{p.weightKg} kg</dd></div> : null}
                {p.dimensions && <div><dt className="inline font-semibold">Dimensions: </dt><dd className="inline">{p.dimensions}</dd></div>}
              </dl>
            </Block>
          )}
          {shippingMethods.length > 0 && (
            <Block title="Shipping Options">
              <ul className="space-y-1.5 text-[15px]">
                {shippingMethods.map((m) => (
                  <li key={m.id} className="flex justify-between gap-4">
                    <span>{m.label}</span>
                    <span className="font-semibold">{m.priceCents === 0 ? "Free" : formatMoney(m.priceCents, p.currency)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm text-muted">Choose your option at checkout.</p>
            </Block>
          )}
          {shippingPage && (
            <Block title="Shipping & Returns">
              <p className="text-[15px] text-muted">{shippingPage.intro || "Review our shipping and returns information."}</p>
              <Link href="/shipping-returns" className="mt-2 inline-block font-semibold text-brand underline">Read the full policy</Link>
            </Block>
          )}
        </aside>
      </section>

      {related.length > 0 && (
        <section className="bg-surface section-y">
          <div className="container-x">
            <h2 className="mb-8 text-[clamp(1.6rem,3vw,2.2rem)] font-extrabold">Related Products</h2>
            <ProductGrid products={related} />
          </div>
        </section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd(p, images)) }} />
    </>
  );
}

const CONDITION_SCHEMA: Record<string, string> = {
  new: "https://schema.org/NewCondition",
  "open-box": "https://schema.org/UsedCondition",
  "like-new": "https://schema.org/UsedCondition",
  used: "https://schema.org/UsedCondition",
  refurbished: "https://schema.org/RefurbishedCondition",
};

function productLd(p: ProductDTO, images: string[]) {
  const base = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    ...(p.mpn ? { mpn: p.mpn } : {}),
    ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
    description: p.shortDescription || p.description?.slice(0, 300),
    image: images.map((i) => (i.startsWith("http") ? i : `${base}${safeImage(i)}`)),
    offers: {
      "@type": "Offer",
      url: `${base}/product/${p.slug}`,
      priceCurrency: p.currency,
      price: (p.priceCents / 100).toFixed(2),
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      ...(CONDITION_SCHEMA[p.condition] ? { itemCondition: CONDITION_SCHEMA[p.condition] } : {}),
    },
  };
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card p-6">
      <h2 className="mb-4 text-xl font-extrabold">{title}</h2>
      {children}
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-x grid gap-10 py-14 lg:grid-cols-2">
      <div className="skeleton aspect-square w-full rounded-2xl" />
      <div className="space-y-4">
        <div className="skeleton h-4 w-32" />
        <div className="skeleton h-10 w-4/5" />
        <div className="skeleton h-6 w-1/2" />
        <div className="skeleton h-10 w-40" />
        <div className="skeleton h-12 w-full" />
      </div>
    </div>
  );
}
