"use client";

import Link from "next/link";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { cartSubtotal, useCart } from "@/store/cart";
import { useHydrated } from "@/hooks/useHydrated";
import { formatMoney } from "@/utils";
import { CartLine } from "./CartLine";

export function CartPageClient() {
  const hydrated = useHydrated();
  const items = useCart((s) => s.items);
  if (!hydrated) return <div className="skeleton h-64 w-full rounded-2xl" />;
  if (!items.length) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-10 text-center">
        <ShoppingCart className="mx-auto h-10 w-10 text-brand" />
        <h2 className="mt-4 text-2xl font-extrabold">Your cart is empty</h2>
        <p className="mt-2 text-muted">Browse our available inventory to find the parts you need.</p>
        <Link href="/shop" className="btn-primary mt-6">Continue Shopping</Link>
      </div>
    );
  }
  return (
    <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
      <div className="card px-5 sm:px-6">
        <ul className="divide-y divide-line">
          {items.map((i) => (
            <CartLine key={i.productId} item={i} />
          ))}
        </ul>
      </div>
      <aside className="card h-fit p-6">
        <h2 className="text-xl font-extrabold">Order Summary</h2>
        <dl className="mt-4 space-y-2 text-[15px]">
          <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-semibold">{formatMoney(cartSubtotal(items))}</dd></div>
          <div className="flex justify-between text-muted"><dt>Shipping</dt><dd>Calculated at checkout</dd></div>
          <div className="flex justify-between text-muted"><dt>Taxes</dt><dd>Calculated at checkout</dd></div>
        </dl>
        <div className="mt-4 flex justify-between border-t border-line pt-4 text-lg">
          <span className="font-bold">Estimated total</span>
          <span className="font-heading font-extrabold">{formatMoney(cartSubtotal(items))}</span>
        </div>
        <Link href="/checkout" className="btn-primary mt-6 w-full">Proceed to Checkout</Link>
        <Link href="/shop" className="btn-outline mt-3 w-full"><ArrowLeft className="h-4 w-4" /> Continue Shopping</Link>
      </aside>
    </div>
  );
}
