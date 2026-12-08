"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShoppingCart, X } from "lucide-react";
import { cartSubtotal, useCart } from "@/store/cart";
import { formatMoney } from "@/utils";
import { CartLine } from "./CartLine";

export function CartDrawer() {
  const { items, open, setOpen } = useCart();

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[80] bg-navy-950/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.28 }}
            className="fixed right-0 top-0 z-[90] flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="flex h-[72px] items-center justify-between border-b border-line px-5">
              <h2 className="text-xl font-extrabold">Your Cart</h2>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close cart"
                className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-surface">
                  <ShoppingCart className="h-7 w-7 text-brand" />
                </span>
                <p className="text-lg font-bold">Your cart is empty</p>
                <p className="text-sm text-muted">Browse our available inventory to find the parts you need.</p>
                <Link href="/shop" onClick={() => setOpen(false)} className="btn-primary">
                  Continue Shopping
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
                  {items.map((item) => (
                    <CartLine key={item.productId} item={item} compact />
                  ))}
                </ul>
                <div className="space-y-3 border-t border-line p-5">
                  <div className="flex items-center justify-between text-base">
                    <span className="font-semibold">Subtotal</span>
                    <span className="font-heading text-xl font-extrabold">{formatMoney(cartSubtotal(items))}</span>
                  </div>
                  <p className="text-xs text-muted">Shipping and taxes are calculated at checkout. Prices are confirmed by our server before payment.</p>
                  <Link href="/checkout" onClick={() => setOpen(false)} className="btn-primary w-full">
                    Proceed to Checkout
                  </Link>
                  <Link href="/cart" onClick={() => setOpen(false)} className="btn-outline w-full">
                    View Cart
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
