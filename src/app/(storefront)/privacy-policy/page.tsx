import type { Metadata } from "next";
import { ManagedPage, PolicyPending } from "@/components/shared/ManagedPage";
import { getPublishedPage } from "@/services/content";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("privacy-policy");
  return {
    title: page?.seoTitle || "Privacy Policy",
    description: page?.seoDescription || "Privacy Policy — FindYourParts by Bontel Group.",
    alternates: { canonical: "/privacy-policy" },
    // Unpublished policy placeholders must not be indexed.
    robots: page ? undefined : { index: false, follow: true },
  };
}

export default async function Page() {
  const page = await getPublishedPage("privacy-policy");
  return <ManagedPage page={page} fallbackTitle="Privacy Policy" fallback={<PolicyPending title="Privacy Policy" />} />;
}
