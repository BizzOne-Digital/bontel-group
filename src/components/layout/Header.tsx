import { getCategories } from "@/services/catalog";
import { getSettings } from "@/services/content";
import { DynamicIcon } from "@/components/shared/Icon";
import { MainNav } from "./MainNav";

export async function Header() {
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  const nav = [
    { href: "/", label: "Home" },
    { href: "/about", label: "About Us" },
    { href: "/services", label: "Services" },
    { href: "/shop", label: "Shop", dropdown: true },
    ...(settings.nav.showPricing ? [{ href: "/pricing", label: "Pricing" }] : []),
    ...(settings.nav.showTestimonials ? [{ href: "/testimonials", label: "Testimonials" }] : []),
    { href: "/faq", label: "FAQ" },
    { href: "/contact", label: "Contact" },
  ];

  return (
    <>
      {settings.announcement.enabled && settings.announcement.messages.length > 0 && (
        <div className="relative overflow-hidden bg-navy-950 text-white">
          <div
            aria-hidden="true"
            className="absolute -right-6 top-0 hidden h-full w-56 -skew-x-[35deg] bg-brand-gradient md:block"
          />
          <div className="container-x relative flex h-[44px] items-center justify-center md:justify-between">
            {settings.announcement.messages.map((m, i) => (
              <div
                key={i}
                className={`items-center gap-2.5 text-[13px] font-medium md:flex lg:text-[14px] ${
                  i === 0 ? "flex" : "hidden"
                } ${i > 0 ? "md:border-l md:border-white/20 md:pl-8" : ""}`}
              >
                <DynamicIcon name={m.icon} className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{m.text}</span>
              </div>
            ))}
            <span className="hidden w-40 lg:block" />
          </div>
        </div>
      )}
      <MainNav
        nav={nav}
        categories={categories.map((c) => ({ name: c.name, slug: c.slug }))}
        logoUrl={settings.brand.logoUrl}
        tagline={settings.brand.tagline}
      />
    </>
  );
}
