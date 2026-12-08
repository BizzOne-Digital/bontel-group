import type { Metadata } from "next";
import { ManagedPage } from "@/components/shared/ManagedPage";
import { AboutPreview, HowItWorks, ContactCta } from "@/components/home/Sections";
import { getHomeSections, getPublishedPage, getSettings } from "@/services/content";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("about");
  return {
    title: page?.seoTitle || "About Us",
    description: page?.seoDescription || "Learn about FindYourParts by Bontel Group, an online marketplace for automotive parts from returned and undelivered shipments.",
    alternates: { canonical: "/about" },
  };
}

export default async function AboutPage() {
  const [page, sections, settings] = await Promise.all([getPublishedPage("about"), getHomeSections(), getSettings()]);
  const about = sections.find((s) => s.key === "about")?.content ?? {};
  const cta = sections.find((s) => s.key === "contactCta")?.content ?? {};
  return (
    <>
      <ManagedPage
        page={page}
        fallbackTitle="About FindYourParts"
        fallbackIntro="An automotive parts marketplace by Bontel Group."
        fallbackBanner="/images/banners/about.webp"
        fallback={
          <div className="prose-content mx-auto max-w-3xl">
            <p>
              FindYourParts by Bontel Group is an automotive parts marketplace specializing in parts sourced from returned and
              undelivered shipments.
            </p>
            <p>
              Our platform gives customers an accessible way to browse available automotive products, check prices, review
              condition and specifications, and purchase online.
            </p>
          </div>
        }
      />
      <AboutPreview content={about} />
      <HowItWorks content={{ heading: "How It Works" }} />
      <ContactCta content={cta} contact={settings.contact} />
    </>
  );
}
