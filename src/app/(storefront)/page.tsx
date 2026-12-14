import { Hero } from "@/components/home/Hero";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import {
  AboutPreview,
  ContactCta,
  FaqSection,
  FeaturedSection,
  HowItWorks,
  NewArrivals,
  TestimonialsSection,
  VehicleSearchSection,
} from "@/components/home/Sections";
import { SectionHeading } from "@/components/shared/PageBanner";
import { getCategories, getFacets, getProductList } from "@/services/catalog";
import { getFaqs, getHomeSections, getSettings, getTestimonials } from "@/services/content";
import { siteUrl } from "@/utils";

export default async function HomePage() {
  const [settings, sections, categories, featured, latest, all, facets, faqs, testimonials] = await Promise.all([
    getSettings(),
    getHomeSections(),
    getCategories(),
    getProductList("featured", 8),
    getProductList("new", 8),
    getProductList("all", 12),
    getFacets(),
    getFaqs(),
    getTestimonials(),
  ]);

  const render = (key: string, content: Record<string, string>) => {
    switch (key) {
      case "categories":
        return (
          <section key={key} className="bg-surface pb-14 pt-6 lg:pb-20 lg:pt-8">
            <div className="container-x">
              <SectionHeading primary={content.headingPrimary} accent={content.headingAccent} />
              <div className="mt-8">
                <CategoryGrid categories={categories} />
              </div>
            </div>
          </section>
        );
      case "featured":
        return <FeaturedSection key={key} content={content} featured={featured} latest={latest} all={all} />;
      case "vehicleSearch":
        return <VehicleSearchSection key={key} content={content} facets={facets} categories={categories} />;
      case "about":
        return <AboutPreview key={key} content={content} />;
      case "howItWorks":
        return <HowItWorks key={key} content={content} />;
      case "newArrivals":
        // Avoid repeating the same list when the featured section already shows new arrivals.
        return featured.length ? <NewArrivals key={key} content={content} products={latest.slice(0, 4)} /> : null;
      case "testimonials":
        return <TestimonialsSection key={key} content={content} items={testimonials} />;
      case "faq":
        return <FaqSection key={key} content={content} faqs={faqs} />;
      case "contactCta":
        return <ContactCta key={key} content={content} contact={settings.contact} />;
      default:
        return null;
    }
  };

  const orgLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "FindYourParts by Bontel Group",
    legalName: "Bontel Group",
    url: siteUrl(),
    logo: `${siteUrl()}/images/logo/logo.svg`,
    ...(settings.contact.email && { email: settings.contact.email }),
    ...(settings.contact.phone && { telephone: settings.contact.phone }),
  };

  return (
    <>
      <Hero hero={settings.hero} />
      {sections.filter((s) => s.enabled).map((s) => render(s.key, s.content))}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }} />
    </>
  );
}
