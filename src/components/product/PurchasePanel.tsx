"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { ProductCardDTO } from "@/types";
import { AddToCartButton } from "./AddToCartButton";

export function PurchasePanel({ product }: { product: Pick<ProductCardDTO, "_id" | "slug" | "name" | "image" | "priceCents" | "condition" | "stock"> }) {
  const [qty, setQty] = useState(1);
  const max = product.stock;
  if (max <= 0) {
    return (
      <div className="rounded-xl border border-danger/30 bg-red-50 p-4 text-[15px] text-danger">
        This item is currently out of stock. Contact us to ask about availability.
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <span className="text-sm font-semibold">Quantity</span>
        <div className="flex items-center rounded-lg border border-line">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity" className="flex h-11 w-11 items-center justify-center disabled:opacity-40">
            <Minus className="h-4 w-4" />
          </button>
          <input
            aria-label="Quantity"
            inputMode="numeric"
            value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(max, Number(e.target.value.replace(/\D/g, "")) || 1)))}
            className="h-11 w-12 border-x border-line text-center font-semibold focus:outline-none"
          />
          <button type="button" onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max} aria-label="Increase quantity" className="flex h-11 w-11 items-center justify-center disabled:opacity-40">
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <span className="text-xs text-muted">{max} available</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <AddToCartButton product={product} quantity={qty} className="min-h-12" />
        <AddToCartButton product={product} quantity={qty} buyNow className="min-h-12" />
      </div>
    </div>
  );
}
