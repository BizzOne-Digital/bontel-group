import type { Metadata } from "next";
import { Suspense } from "react";
import { PageBanner } from "@/components/shared/PageBanner";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { getCurrentUser } from "@/lib/auth/session";
import { isStripeTestMode } from "@/lib/payments/stripe";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <>
      <PageBanner title="Checkout" crumbs={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]} />
      <div className="container-x section-y">
        <Suspense fallback={<div className="skeleton h-96 w-full rounded-2xl" />}>
          <CheckoutContent />
        </Suspense>
      </div>
    </>
  );
}

async function CheckoutContent() {
  const user = await getCurrentUser();
  return <CheckoutForm defaultEmail={user?.email} defaultName={user?.name} testMode={isStripeTestMode()} />;
}
