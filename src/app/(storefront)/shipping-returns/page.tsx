import type { Metadata } from "next";
import { ManagedPage, PolicyPending } from "@/components/shared/ManagedPage";
import { getPublishedPage } from "@/services/content";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("shipping-returns");
  return {
    title: page?.seoTitle || "Shipping & Returns",
    description: page?.seoDescription || "Shipping & Returns — FindYourParts by Bontel Group.",
    alternates: { canonical: "/shipping-returns" },
    // Unpublished policy placeholders must not be indexed.
    robots: page ? undefined : { index: false, follow: true },
  };
}

export default async function Page() {
  const page = await getPublishedPage("shipping-returns");
  return <ManagedPage page={page} fallbackTitle="Shipping & Returns" fallback={<PolicyPending title="Shipping & Returns" />} />;
}
