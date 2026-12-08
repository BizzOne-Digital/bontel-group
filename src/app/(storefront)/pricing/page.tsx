import type { Metadata } from "next";
import Link from "next/link";
import { BadgeDollarSign, Receipt, Truck } from "lucide-react";
import { ManagedPage } from "@/components/shared/ManagedPage";
import { getPublishedPage, getSettings } from "@/services/content";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("pricing");
  return {
    title: page?.seoTitle || "Pricing",
    description: page?.seoDescription || "How pricing works at FindYourParts: every product lists its price in Canadian dollars.",
    alternates: { canonical: "/pricing" },
  };
}

export default async function PricingPage() {
  const [page, settings] = await Promise.all([getPublishedPage("pricing"), getSettings()]);
  const cards = [
    { icon: BadgeDollarSign, title: "Listed Product Prices", text: `Every product shows its current price in ${settings.commerce.currency}. The price at checkout is confirmed by our system before payment.` },
    { icon: Truck, title: "Shipping", text: "Available shipping options and their costs are shown at checkout before you pay." },
    { icon: Receipt, title: "Taxes", text: "Applicable taxes are calculated and displayed in your order summary at checkout." },
  ];
  return (
    <ManagedPage page={page} fallbackTitle="Pricing" fallbackIntro="Clear pricing on every listing.">
      <ul className="mt-12 grid gap-5 md:grid-cols-3">
        {cards.map((c) => (
          <li key={c.title} className="card p-7">
            <c.icon className="h-9 w-9 text-brand" aria-hidden="true" />
            <h2 className="mt-4 text-xl font-extrabold">{c.title}</h2>
            <p className="mt-2 text-[15px] text-muted">{c.text}</p>
          </li>
        ))}
      </ul>
      <div className="mt-12 text-center">
        <Link href="/shop" className="btn-primary px-8">See Current Inventory &amp; Prices</Link>
      </div>
    </ManagedPage>
  );
}
