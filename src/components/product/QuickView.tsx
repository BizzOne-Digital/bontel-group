"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, Loader2, X } from "lucide-react";
import { SmartImage } from "@/components/shared/SmartImage";
import { CONDITION_LABELS, type ProductDTO } from "@/types";
import { formatMoney } from "@/utils";
import { AddToCartButton } from "./AddToCartButton";

export function QuickViewButton({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [product, setProduct] = useState<ProductDTO | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!open || product) return;
    let cancelled = false;
    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { product: ProductDTO }) => !cancelled && setProduct(d.product))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [open, product, slug]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-white/95 text-sm font-semibold text-ink shadow-md backdrop-blur hover:text-brand"
        aria-label={`Quick view ${name}`}
      >
        <Eye className="h-4 w-4" /> Quick View
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-navy-950/70 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => e.target === e.currentTarget && setOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={name}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="relative grid max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white shadow-2xl md:grid-cols-2"
            >
              <button
                onClick={() => setOpen(false)}
                aria-label="Close quick view"
                className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow"
              >
                <X className="h-5 w-5" />
              </button>
              {!product && !error && (
                <div className="col-span-2 flex h-72 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-brand" />
                </div>
              )}
              {error && <p className="col-span-2 p-10 text-center text-muted">This product could not be loaded.</p>}
              {product && (
                <>
                  <div className="relative aspect-square bg-surface">
                    <SmartImage src={product.image} alt={product.name} fill sizes="400px" className="object-contain p-6" />
                  </div>
                  <div className="flex flex-col p-6">
                    <span className="text-xs font-semibold uppercase tracking-wide text-brand">{product.category?.name}</span>
                    <h2 className="mt-1 text-2xl font-extrabold">{product.name}</h2>
                    <p className="mt-1 text-sm text-muted">
                      {[product.brand, product.mpn && `Part # ${product.mpn}`, `SKU ${product.sku}`].filter(Boolean).join(" · ")}
                    </p>
                    <p className="mt-2 text-sm">
                      Condition: <strong>{CONDITION_LABELS[product.condition]}</strong>
                    </p>
                    <p className="mt-4 font-heading text-3xl font-extrabold">{formatMoney(product.priceCents)}</p>
                    {product.shortDescription && <p className="mt-3 text-sm text-ink/80">{product.shortDescription}</p>}
                    <div className="mt-auto grid gap-2 pt-6">
                      <AddToCartButton product={product} />
                      <Link href={`/product/${product.slug}`} className="btn-outline" onClick={() => setOpen(false)}>
                        View Full Details
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
