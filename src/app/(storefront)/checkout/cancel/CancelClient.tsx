"use client";

import Link from "next/link";
import { useEffect } from "react";
import { XCircle } from "lucide-react";
import { cancelCheckout } from "../actions";

export function CancelClient({ orderId, token }: { orderId: string; token: string }) {
  useEffect(() => {
    if (orderId && token) void cancelCheckout(orderId, token);
  }, [orderId, token]);
  return (
    <div className="card mx-auto max-w-xl p-8 text-center sm:p-10">
      <XCircle className="mx-auto h-14 w-14 text-muted" />
      <h1 className="mt-4 text-3xl font-extrabold">Payment cancelled</h1>
      <p className="mt-3 text-muted">No payment was taken. Your cart has been kept so you can try again whenever you&apos;re ready.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/checkout" className="btn-primary">Retry Checkout</Link>
        <Link href="/cart" className="btn-outline">View Cart</Link>
      </div>
    </div>
  );
}
