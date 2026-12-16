import Link from "next/link";
import { Globe, Mail, MessageSquare, Phone, Truck } from "lucide-react";
import { getSettings } from "@/services/content";
import { Logo } from "@/components/shared/Logo";
import { BackToTop } from "./BackToTop";
import { CurrentYear } from "./CurrentYear";

const quick = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/services", label: "Services" },
  { href: "/shop", label: "Shop" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
];
const support = [
  { href: "/faq", label: "FAQ" },
  { href: "/shipping-returns", label: "Shipping & Returns" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms" },
];

const PAYMENT_LABELS: Record<string, string> = {
  visa: "VISA",
  mastercard: "Mastercard",
  amex: "AMEX",
  applepay: "Apple Pay",
  googlepay: "Google Pay",
};

export async function Footer() {
  const s = await getSettings();
  const tel = s.contact.phone.replace(/[^0-9+]/g, "");
  return (
    <footer className="relative overflow-hidden bg-navy-950 text-white">
      <div aria-hidden="true" className="absolute -right-24 top-0 h-full w-72 -skew-x-[30deg] bg-navy-800/60" />
      <div aria-hidden="true" className="absolute right-40 top-0 h-full w-6 -skew-x-[30deg] bg-brand-gradient opacity-70" />
      <div className="container-x relative grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:py-20">
        <div>
          <Logo light logoUrl={s.brand.logoDarkUrl} tagline={s.brand.tagline} />
          <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/70">{s.footer.description}</p>
          {s.footer.social.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {s.footer.social.map((so) => (
                <li key={so.url}>
                  <a
                    href={so.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center rounded-lg border border-white/15 px-3 text-sm text-white/80 hover:border-brand-bright hover:text-white"
                  >
                    {so.platform}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <FooterCol title="Quick Links" links={quick} />
        <FooterCol title="Customer Support" links={support} />
        <div>
          <h2 className="mb-5 text-lg font-extrabold">Contact</h2>
          <ul className="space-y-4 text-[15px] text-white/75">
            {s.contact.email && (
              <li>
                <a href={`mailto:${s.contact.email}`} className="flex items-center gap-3 hover:text-white">
                  <Mail className="h-5 w-5 text-brand-bright" aria-hidden="true" /> {s.contact.email}
                </a>
              </li>
            )}
            {s.contact.phone && (
              <li>
                <a href={`tel:${tel}`} className="flex items-center gap-3 hover:text-white">
                  <Phone className="h-5 w-5 text-brand-bright" aria-hidden="true" /> {s.contact.phone}
                </a>
              </li>
            )}
            <li>
              <Link href="/contact" className="flex items-center gap-3 hover:text-white">
                <MessageSquare className="h-5 w-5 text-brand-bright" aria-hidden="true" /> Send us a message
              </Link>
            </li>
            <li>
              <a href={`https://${s.contact.website}`} className="flex items-center gap-3 hover:text-white">
                <Globe className="h-5 w-5 text-brand-bright" aria-hidden="true" /> {s.contact.website}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-4 py-6 text-sm text-white/60 sm:flex-row">
          <p>
            © <CurrentYear /> FindYourParts by Bontel Group. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {s.commerce.shippingMethods.length > 0 && (
              <Link href="/shipping-returns" className="inline-flex items-center gap-2 hover:text-white">
                <Truck className="h-4 w-4 text-brand-bright" aria-hidden="true" />
                Shipping: {s.commerce.shippingMethods.map((m) => m.label).join(" · ")}
              </Link>
            )}
            {s.commerce.paymentMethodsShown.length > 0 && (
              <ul className="flex gap-2" aria-label="Accepted payment methods">
                {s.commerce.paymentMethodsShown.map((p) => (
                  <li key={p} className="rounded-md bg-white px-2 py-1 text-[11px] font-extrabold tracking-wide text-navy-950">
                    {PAYMENT_LABELS[p] ?? p}
                  </li>
                ))}
              </ul>
            )}
            <BackToTop />
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="mb-5 text-lg font-extrabold">{title}</h2>
      <ul className="space-y-3 text-[15px] text-white/75">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="inline-flex min-h-6 items-center hover:text-white">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
