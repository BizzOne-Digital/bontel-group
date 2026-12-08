import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner } from "@/components/shared/PageBanner";
import { FaqAccordion } from "@/components/shared/FaqAccordion";
import { getFaqs } from "@/services/content";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Answers to common questions about shopping for automotive parts at FindYourParts.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const faqs = await getFaqs();
  const groups = [...new Set(faqs.map((f) => f.group || "General"))];
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <>
      <PageBanner title="Frequently Asked Questions" intro="Quick answers about our parts, orders and shopping online." crumbs={[{ label: "FAQ" }]} />
      <div className="container-x section-y mx-auto max-w-4xl">
        {faqs.length === 0 ? (
          <p className="text-center text-muted">FAQs will be published soon. <Link className="text-brand underline" href="/contact">Contact us</Link> with any question.</p>
        ) : (
          groups.map((g) => (
            <section key={g} className="mb-10">
              {groups.length > 1 && <h2 className="mb-4 text-2xl font-extrabold">{g}</h2>}
              <FaqAccordion items={faqs.filter((f) => (f.group || "General") === g)} />
            </section>
          ))
        )}
      </div>
      {faqs.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />}
    </>
  );
}
