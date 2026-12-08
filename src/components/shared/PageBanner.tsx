import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { siteUrl } from "@/utils";

export interface Crumb {
  label: string;
  href?: string;
}

/** Compact dark automotive banner with breadcrumb + BreadcrumbList structured data. */
export function PageBanner({
  title,
  intro,
  crumbs,
  image,
}: {
  title: string;
  intro?: string;
  crumbs: Crumb[];
  image?: string;
}) {
  const all: Crumb[] = [{ label: "Home", href: "/" }, ...crumbs];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      ...(c.href ? { item: `${siteUrl()}${c.href}` } : {}),
    })),
  };
  return (
    <section className="relative overflow-hidden bg-navy-950 text-white">
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-35" />
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,17,31,0.96)_0%,rgba(5,17,31,0.82)_45%,rgba(5,17,31,0.4)_100%)]" />
      <GridLines />
      <div aria-hidden="true" className="absolute -right-10 top-0 h-full w-40 -skew-x-[32deg] bg-brand-gradient opacity-90 max-md:hidden" />
      <div aria-hidden="true" className="absolute right-44 top-0 h-full w-3 -skew-x-[32deg] bg-brand-bright/60 max-md:hidden" />
      <div className="container-x relative py-12 sm:py-16 lg:py-20">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-white/70">
            {all.map((c, i) => (
              <li key={i} className="flex items-center gap-1.5">
                {i > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
                {c.href && i < all.length - 1 ? (
                  <Link href={c.href} className="hover:text-white">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="font-semibold text-brand-bright">
                    {c.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="mt-4 font-display text-[clamp(2.25rem,5vw,3.5rem)] font-black italic leading-[1.05] tracking-tight">
          {title}
        </h1>
        {intro && <p className="mt-4 max-w-2xl text-base text-white/75 sm:text-lg">{intro}</p>}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </section>
  );
}

export function GridLines() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 opacity-[0.07]"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)",
        backgroundSize: "64px 64px",
        maskImage: "linear-gradient(90deg, transparent, #000 40%, #000)",
      }}
    />
  );
}

export function SectionHeading({
  primary,
  accent,
  subtitle,
  align = "center",
  lines = true,
}: {
  primary: string;
  accent?: string;
  subtitle?: string;
  align?: "center" | "left";
  lines?: boolean;
}) {
  return (
    <div className={align === "center" ? "text-center" : ""}>
      <div className={`flex items-center gap-6 ${align === "center" ? "justify-center" : ""}`}>
        {lines && align === "center" && (
          <span aria-hidden="true" className="hidden h-[2px] w-28 bg-gradient-to-r from-transparent to-brand lg:block xl:w-44" />
        )}
        <h2 className="text-[clamp(1.85rem,3.4vw,2.75rem)] font-extrabold leading-tight tracking-tight text-ink">
          {primary} {accent && <span className="text-brand">{accent}</span>}
        </h2>
        {lines && align === "center" && (
          <span aria-hidden="true" className="hidden h-[2px] w-28 bg-gradient-to-l from-transparent to-brand lg:block xl:w-44" />
        )}
      </div>
      {subtitle && <p className="mx-auto mt-3 max-w-2xl text-[16px] text-muted">{subtitle}</p>}
    </div>
  );
}
