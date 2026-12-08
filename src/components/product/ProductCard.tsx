import Link from "next/link";
import { SmartImage } from "@/components/shared/SmartImage";
import { CONDITION_LABELS, type ProductCardDTO } from "@/types";
import { formatMoney } from "@/utils";
import { AddToCartButton } from "./AddToCartButton";
import { QuickViewButton } from "./QuickView";

export function ProductCard({ product, priority = false }: { product: ProductCardDTO; priority?: boolean }) {
  const inStock = product.stock > 0;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-300 hover:-translate-y-1 hover:border-brand/60 hover:shadow-[0_18px_40px_rgba(0,107,255,0.12)]">
      <div className="relative aspect-square overflow-hidden bg-surface">
        <Link href={`/product/${product.slug}`} tabIndex={-1} aria-hidden="true">
          <SmartImage
            src={product.image}
            alt=""
            fill
            priority={priority}
            sizes="(min-width:1280px) 22vw, (min-width:768px) 30vw, 48vw"
            className="object-contain p-4 transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        {product.condition !== "not-specified" && (
          <span className="absolute left-3 top-3 rounded-md bg-navy-950/90 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
            {CONDITION_LABELS[product.condition]}
          </span>
        )}
        <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 max-md:hidden">
          <QuickViewButton slug={product.slug} name={product.name} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        {product.category && (
          <span className="text-[12px] font-semibold uppercase tracking-wide text-brand">{product.category.name}</span>
        )}
        <h3 className="mt-1 line-clamp-2 text-[15px] font-bold leading-snug text-ink sm:text-[17px]">
          <Link href={`/product/${product.slug}`} className="hover:text-brand">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 truncate text-xs text-muted">
          {[product.brand, product.mpn ? `Part # ${product.mpn}` : `SKU ${product.sku}`].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-auto pt-3">
          <div className="flex items-end justify-between gap-2">
            <span className="font-heading text-[20px] font-extrabold text-ink sm:text-[23px]">
              {formatMoney(product.priceCents, product.currency)}
            </span>
            <span className={`text-xs font-semibold ${inStock ? "text-success" : "text-danger"}`}>
              {inStock ? (product.stock <= 3 ? `Only ${product.stock} left` : "In stock") : "Out of stock"}
            </span>
          </div>
          <AddToCartButton product={product} className="mt-3 w-full" />
        </div>
      </div>
    </article>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-2xl border border-line bg-white p-4">
          <div className="skeleton aspect-square w-full" />
          <div className="skeleton mt-4 h-3 w-1/3" />
          <div className="skeleton mt-2 h-4 w-4/5" />
          <div className="skeleton mt-4 h-6 w-1/2" />
          <div className="skeleton mt-3 h-11 w-full" />
        </div>
      ))}
    </div>
  );
}
