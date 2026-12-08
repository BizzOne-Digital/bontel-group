"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { SmartImage } from "@/components/shared/SmartImage";
import { useCart } from "@/store/cart";
import { CONDITION_LABELS, type CartItem } from "@/types";
import { formatMoney } from "@/utils";

export function CartLine({ item, compact = false }: { item: CartItem; compact?: boolean }) {
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  const setOpen = useCart((s) => s.setOpen);
  const size = compact ? 80 : 104;
  return (
    <li className="flex gap-4 py-4">
      <Link
        href={`/product/${item.slug}`}
        onClick={() => setOpen(false)}
        className="relative shrink-0 overflow-hidden rounded-xl border border-line bg-surface"
        style={{ width: size, height: size }}
      >
        <SmartImage src={item.image} alt={item.name} fill sizes={`${size}px`} className="object-contain p-1.5" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          href={`/product/${item.slug}`}
          onClick={() => setOpen(false)}
          className="line-clamp-2 text-[15px] font-semibold text-ink hover:text-brand"
        >
          {item.name}
        </Link>
        <span className="mt-0.5 text-xs text-muted">{CONDITION_LABELS[item.condition]}</span>
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <div className="flex items-center rounded-lg border border-line">
            <button
              aria-label={`Decrease quantity of ${item.name}`}
              onClick={() => setQuantity(item.productId, item.quantity - 1)}
              disabled={item.quantity <= 1}
              className="flex h-9 w-9 items-center justify-center disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-8 text-center text-sm font-semibold" aria-live="polite">
              {item.quantity}
            </span>
            <button
              aria-label={`Increase quantity of ${item.name}`}
              onClick={() => setQuantity(item.productId, item.quantity + 1)}
              disabled={item.quantity >= item.maxQuantity}
              className="flex h-9 w-9 items-center justify-center disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <span className="font-heading font-extrabold">{formatMoney(item.priceCents * item.quantity)}</span>
        </div>
      </div>
      <button
        onClick={() => remove(item.productId)}
        aria-label={`Remove ${item.name}`}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-red-50 hover:text-danger"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
}
