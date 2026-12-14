import type { Metadata } from "next";
import { Suspense } from "react";
import { Globe, Mail, Phone } from "lucide-react";
import { PageBanner } from "@/components/shared/PageBanner";
import { getSettings } from "@/services/content";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Contact FindYourParts by Bontel Group about automotive parts, orders or part numbers.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const s = await getSettings();
  const tel = s.contact.phone.replace(/[^0-9+]/g, "");
  const items = [
    { icon: Mail, label: "Email", value: s.contact.email, href: `mailto:${s.contact.email}` },
    { icon: Phone, label: "Phone", value: s.contact.phone, href: `tel:${tel}` },
    { icon: Globe, label: "Website", value: s.contact.website, href: `https://${s.contact.website}` },
  ].filter((i) => i.value);
  return (
    <>
      <PageBanner title="Contact Us" intro="Questions about a part, an order or a part number? Send us a message." crumbs={[{ label: "Contact" }]} image="/images/banners/contact.webp" />
      <div className="container-x section-y grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <h2 className="text-2xl font-extrabold">{s.contact.businessName}</h2>
          <p className="mt-2 text-muted">Send us a message using the form and we&apos;ll get back to you.</p>
          <ul className="mt-8 space-y-4">
            {items.map((i) => (
              <li key={i.label}>
                <a href={i.href} className="card flex items-center gap-4 p-5 transition-colors hover:border-brand">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-950">
                    <i.icon className="h-5 w-5 text-brand-bright" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xs font-semibold uppercase tracking-wide text-muted">{i.label}</span>
                    <span className="block text-lg font-bold text-ink">{i.value}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-surface" />}><ContactForm /></Suspense>
      </div>
    </>
  );
}
