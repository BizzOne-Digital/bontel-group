import type { Metadata } from "next";
import { ManagedPage, PolicyPending } from "@/components/shared/ManagedPage";
import { getPublishedPage } from "@/services/content";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("terms");
  return {
    title: page?.seoTitle || "Terms & Conditions",
    description: page?.seoDescription || "Terms & Conditions — FindYourParts by Bontel Group.",
    alternates: { canonical: "/terms" },
    // Unpublished policy placeholders must not be indexed.
    robots: page ? undefined : { index: false, follow: true },
  };
}

export default async function Page() {
  const page = await getPublishedPage("terms");
  return <ManagedPage page={page} fallbackTitle="Terms & Conditions" fallback={<PolicyPending title="Terms & Conditions" />} />;
}
