import type { Metadata } from "next";
import { PageBanner } from "@/components/shared/PageBanner";
import { CartPageClient } from "@/components/cart/CartPageClient";

export const metadata: Metadata = { title: "Your Cart", robots: { index: false } };

export default function CartPage() {
  return (
    <>
      <PageBanner title="Shopping Cart" crumbs={[{ label: "Cart" }]} />
      <div className="container-x section-y">
        <CartPageClient />
      </div>
    </>
  );
}
