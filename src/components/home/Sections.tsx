import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2, ClipboardCheck, Mail, PackageSearch, Phone, Quote, ShoppingCart } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
import { SectionHeading, GridLines } from "@/components/shared/PageBanner";
import { FaqAccordion } from "@/components/shared/FaqAccordion";
import { Reveal } from "@/components/shared/Reveal";
import type { CategoryDTO, ProductCardDTO } from "@/types";
import type { Facets } from "@/services/catalog";
import type { FaqDTO, TestimonialDTO } from "@/services/content";
import type { SiteSettingsData } from "@/lib/defaults";
import { ProductTabs } from "./ProductTabs";
import { VehicleSearchForm } from "./VehicleSearch";

type C = Record<string, string>;

export function ProductGrid({ products, priorityCount = 0 }: { products: ProductCardDTO[]; priorityCount?: number }) {
  if (!products.length) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
        <PackageSearch className="mx-auto h-10 w-10 text-brand" aria-hidden="true" />
        <p className="mt-3 text-lg font-bold">New inventory is on the way</p>
        <p className="mt-1 text-muted">Products will appear here as soon as they are published.</p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p._id} product={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}

export function FeaturedSection({
  content,
  featured,
  latest,
  all,
}: {
  content: C;
  featured: ProductCardDTO[];
  latest: ProductCardDTO[];
  all: ProductCardDTO[];
}) {
  const tabs = [
    ...(featured.length ? [{ key: "featured", label: "Featured", content: <ProductGrid products={featured} /> }] : []),
    { key: "new", label: "New Arrivals", content: <ProductGrid products={latest} /> },
    { key: "all", label: "All Products", content: <ProductGrid products={all} /> },
  ];
  return (
    <section className="section-y bg-white">
      <div className="container-x">
        <Reveal>
          <SectionHeading primary={content.heading} subtitle={content.subtitle} lines={false} />
          <div className="mt-8">
            <ProductTabs tabs={tabs} />
          </div>
          <div className="mt-10 text-center">
            <Link href="/shop" className="btn-primary px-8">
              View All Products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function VehicleSearchSection({ content, facets, categories }: { content: C; facets: Facets; categories: CategoryDTO[] }) {
  return (
    <section className="relative overflow-hidden bg-navy-950 text-white">
      <GridLines />
      {content.image ? (
        <Image src={content.image} alt="" fill sizes="50vw" className="object-cover object-right opacity-40 lg:left-1/2 lg:w-1/2" />
      ) : (
        <div aria-hidden="true" className="absolute right-0 top-0 hidden h-full w-[44%] lg:block">
          <div className="absolute inset-0 -skew-x-[16deg] translate-x-16 bg-navy-800" />
          <Image src="/images/categories/brake-system.webp" alt="" width={800} height={800} sizes="400px" className="absolute right-10 top-1/2 w-[340px] -translate-y-1/2 rounded-3xl opacity-90 shadow-2xl xl:right-24 xl:w-[400px]" />
        </div>
      )}
      <div aria-hidden="true" className="absolute right-[42%] top-0 hidden h-full w-4 -skew-x-[16deg] bg-brand-gradient lg:block" />
      <div className="container-x relative section-y">
        <Reveal className="max-w-3xl lg:max-w-[52%]">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-brand-bright">Vehicle Search</p>
          <h2 className="mt-3 text-[clamp(1.85rem,3.4vw,2.75rem)] font-extrabold leading-tight">{content.heading}</h2>
          <p className="mt-3 text-white/75">{content.subtitle}</p>
          <div className="mt-8">
            <VehicleSearchForm
              years={facets.years}
              makes={facets.makes}
              models={facets.models}
              categories={categories.map((c) => ({ name: c.name, slug: c.slug }))}
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function AboutPreview({ content }: { content: C }) {
  const points = [
    "Automotive-focused inventory",
    "Clear product pricing",
    "Convenient online shopping",
    "Product condition information where available",
  ];
  return (
    <section className="section-y bg-surface">
      <div className="container-x grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <div className="relative aspect-[14/11] overflow-hidden rounded-2xl bg-navy-950 shadow-xl">
            {content.image ? (
              <Image src={content.image} alt="Organized automotive parts warehouse" fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
            ) : (
              <div className="absolute inset-0 grid grid-cols-3 gap-3 p-5">
                {["engine-parts", "brake-system", "suspension", "electrical", "filters", "tires-wheels"].map((n) => (
                  <div key={n} className="relative overflow-hidden rounded-xl bg-white/95">
                    <Image src={`/images/categories/${n}.webp`} alt="" fill sizes="160px" className="object-cover" />
                  </div>
                ))}
              </div>
            )}
            <div aria-hidden="true" className="absolute -bottom-6 -right-6 h-28 w-28 rotate-45 bg-brand-gradient" />
          </div>
        </Reveal>
        <Reveal>
          <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.35em] text-brand">
            {content.eyebrow} <span className="h-[2px] w-12 bg-brand" aria-hidden="true" />
          </p>
          <h2 className="mt-3 text-[clamp(1.85rem,3.4vw,2.75rem)] font-extrabold leading-tight">{content.heading}</h2>
          <p className="mt-4 text-[16px] leading-relaxed text-muted">{content.body}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[15px] font-semibold">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" /> {p}
              </li>
            ))}
          </ul>
          <Link href="/about" className="btn-primary mt-8 px-7">
            Learn More About Us <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

const STEPS = [
  { icon: PackageSearch, title: "Browse Parts", text: "Search for automotive products by category, brand, or part number." },
  {
    icon: ClipboardCheck,
    title: "Review Product Details",
    text: "Check the listed specifications, condition, price, availability, and compatibility information.",
  },
  { icon: ShoppingCart, title: "Place Your Order", text: "Add available items to your cart and complete the checkout process." },
];

export function HowItWorks({ content }: { content: C }) {
  return (
    <section className="section-y bg-white">
      <div className="container-x">
        <SectionHeading primary={content.heading?.replace(/Works$/, "")} accent={content.heading?.endsWith("Works") ? "Works" : undefined} />
        <ol className="relative mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          <span aria-hidden="true" className="absolute left-[16%] right-[16%] top-10 hidden border-t-2 border-dashed border-brand/30 md:block" />
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative flex gap-5 md:flex-col md:items-center md:text-center">
              <span className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-navy-950 text-white shadow-lg">
                <s.icon className="h-9 w-9 text-brand-bright" strokeWidth={1.6} aria-hidden="true" />
                <span className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-extrabold ring-4 ring-white">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </span>
              <div>
                <h3 className="text-xl font-extrabold md:mt-5">{s.title}</h3>
                <p className="mt-2 max-w-xs text-[15px] text-muted md:mx-auto">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function NewArrivals({ content, products }: { content: C; products: ProductCardDTO[] }) {
  if (!products.length) return null;
  return (
    <section className="section-y bg-surface">
      <div className="container-x">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="text-[clamp(1.6rem,3vw,2.4rem)] font-extrabold">{content.heading}</h2>
          <Link href="/shop?sort=newest" className="inline-flex min-h-11 items-center gap-1 font-semibold text-brand hover:underline">
            See all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <ProductGrid products={products} />
      </div>
    </section>
  );
}

export function TestimonialsSection({ content, items }: { content: C; items: TestimonialDTO[] }) {
  if (!items.length) return null;
  return (
    <section className="section-y bg-white">
      <div className="container-x">
        <SectionHeading primary={content.heading} lines={false} />
        <TestimonialList items={items.slice(0, 3)} />
      </div>
    </section>
  );
}

export function TestimonialList({ items }: { items: TestimonialDTO[] }) {
  return (
    <ul className="mt-10 grid gap-5 md:grid-cols-3">
      {items.map((t) => (
        <li key={t._id} className="card flex flex-col p-6">
          <Quote className="h-8 w-8 text-brand" aria-hidden="true" />
          <blockquote className="mt-3 flex-1 text-[15px] leading-relaxed text-ink/85">{t.quote}</blockquote>
          <p className="mt-5 font-bold">{t.name}</p>
          {t.role && <p className="text-sm text-muted">{t.role}</p>}
        </li>
      ))}
    </ul>
  );
}

export function FaqSection({ content, faqs }: { content: C; faqs: FaqDTO[] }) {
  if (!faqs.length) return null;
  return (
    <section className="section-y bg-surface">
      <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <h2 className="text-[clamp(1.85rem,3.4vw,2.75rem)] font-extrabold leading-tight">{content.heading}</h2>
          <p className="mt-3 text-muted">Can&apos;t find your answer? Our team is happy to help.</p>
          <Link href="/faq" className="btn-outline mt-6">
            View All FAQs
          </Link>
        </div>
        <FaqAccordion items={faqs.slice(0, 6)} />
      </div>
    </section>
  );
}

export function ContactCta({ content, contact }: { content: C; contact: SiteSettingsData["contact"] }) {
  const tel = contact.phone.replace(/[^0-9+]/g, "");
  return (
    <section className="bg-white py-12 lg:py-16">
      <div className="container-x">
        <div className="relative overflow-hidden rounded-3xl bg-navy-950 px-6 py-10 text-white sm:px-12 lg:py-14">
          <div aria-hidden="true" className="absolute -right-10 top-0 h-full w-48 -skew-x-[28deg] bg-brand-gradient opacity-90" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.5fr_1fr]">
            <div>
              <h2 className="text-[clamp(1.6rem,3vw,2.4rem)] font-extrabold">{content.heading}</h2>
              <p className="mt-3 max-w-xl text-white/75">{content.body}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-start">
              <Link href="/contact" className="btn-primary px-7">
                Contact Us <ArrowRight className="h-4 w-4" />
              </Link>
              {(contact.phone || contact.email) && (
                <div className="flex flex-wrap gap-4 text-sm text-white/80">
                  {contact.phone && (
                    <a href={`tel:${tel}`} className="inline-flex min-h-11 items-center gap-2 hover:text-white">
                      <Phone className="h-4 w-4" /> {contact.phone}
                    </a>
                  )}
                  {contact.email && (
                    <a href={`mailto:${contact.email}`} className="inline-flex min-h-11 items-center gap-2 hover:text-white">
                      <Mail className="h-4 w-4" /> {contact.email}
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
