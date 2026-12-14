/**
 * Default editable content. Every value here can be overridden from the admin portal
 * (stored in MongoDB). Only client-approved facts are used — no invented claims.
 */
export interface SiteSettingsData {
  brand: { name: string; tagline: string; logoUrl: string; logoDarkUrl: string; faviconUrl: string };
  announcement: { enabled: boolean; messages: { icon: string; text: string }[] };
  hero: {
    eyebrow: string;
    headingPrimary: string;
    headingAccent: string;
    description: string;
    searchPlaceholder: string;
    desktopImage: string;
    mobileImage: string;
    features: { icon: string; label: string }[];
  };
  contact: { businessName: string; email: string; phone: string; website: string };
  footer: { description: string; social: { platform: string; url: string }[] };
  seo: { defaultTitle: string; titleTemplate: string; description: string; ogImage: string };
  commerce: {
    currency: string;
    taxRatePercent: number;
    taxLabel: string;
    shippingMethods: { id: string; label: string; priceCents: number; freeOverCents?: number }[];
    paymentMethodsShown: string[];
    reservationMinutes: number;
  };
  nav: { showPricing: boolean; showTestimonials: boolean };
}

export const DEFAULT_SETTINGS: SiteSettingsData = {
  brand: {
    name: "FindYourParts",
    tagline: "By Bontel Group",
    logoUrl: "",
    logoDarkUrl: "",
    faviconUrl: "",
  },
  announcement: {
    enabled: true,
    messages: [
      { icon: "truck", text: "Automotive Parts from Returned & Undelivered Shipments" },
      { icon: "search", text: "Discover Automotive Parts" },
      { icon: "boxes", text: "Browse Our Available Inventory" },
    ],
  },
  hero: {
    eyebrow: "Automotive Parts Marketplace",
    headingPrimary: "FindYour",
    headingAccent: "Parts",
    description:
      "Discover automotive parts from returned and undelivered shipments. Browse our available inventory and find the parts you need.",
    searchPlaceholder: "Search for parts, brands or categories...",
    desktopImage: "/images/home/hero-desktop.webp",
    mobileImage: "/images/home/hero-mobile.webp",
    features: [
      { icon: "package", label: "Returned & Undelivered Items" },
      { icon: "tag", label: "Great Value" },
      { icon: "cog", label: "Automotive Parts" },
      { icon: "cart", label: "Online Shopping" },
    ],
  },
  contact: {
    businessName: "Bontel Group — FindYourParts",
    // Left empty at the client's request: phone and email are hidden site-wide. Set them in Admin → Settings to show them.
    email: "",
    phone: "",
    website: "findyourpart.ca",
  },
  footer: {
    description:
      "FindYourParts by Bontel Group is an online marketplace for automotive parts sourced from returned and undelivered shipments.",
    social: [],
  },
  seo: {
    defaultTitle: "FindYourParts by Bontel Group — Automotive Parts Marketplace",
    titleTemplate: "%s | FindYourParts",
    description:
      "Shop automotive parts sourced from returned and undelivered shipments. Browse engine, brake, suspension, electrical parts and more at FindYourParts by Bontel Group.",
    ogImage: "/images/og-image.svg",
  },
  commerce: {
    currency: "CAD",
    taxRatePercent: 13,
    taxLabel: "HST (13%)",
    shippingMethods: [
      { id: "standard", label: "Standard Shipping", priceCents: 1500 },
      { id: "pickup", label: "Local Pickup (by arrangement)", priceCents: 0 },
    ],
    paymentMethodsShown: ["visa", "mastercard", "amex"],
    reservationMinutes: 30,
  },
  nav: { showPricing: true, showTestimonials: true },
};

export type HomeSectionKey =
  | "categories"
  | "featured"
  | "vehicleSearch"
  | "about"
  | "howItWorks"
  | "newArrivals"
  | "testimonials"
  | "faq"
  | "contactCta";

export interface HomeSection {
  key: HomeSectionKey;
  enabled: boolean;
  order: number;
  content: Record<string, string>;
}

export const HOME_SECTION_LABELS: Record<HomeSectionKey, string> = {
  categories: "Shop by Category",
  featured: "Explore Our Automotive Parts",
  vehicleSearch: "Find the Right Part",
  about: "About Preview",
  howItWorks: "How It Works",
  newArrivals: "New Arrivals",
  testimonials: "Testimonials (shown only when published testimonials exist)",
  faq: "FAQ",
  contactCta: "Contact Call-to-Action",
};

export const DEFAULT_HOME_SECTIONS: HomeSection[] = [
  { key: "categories", enabled: true, order: 1, content: { headingPrimary: "Shop by", headingAccent: "Category" } },
  {
    key: "featured",
    enabled: true,
    order: 2,
    content: {
      heading: "Explore Our Automotive Parts",
      subtitle: "Browse the latest products available in our inventory.",
    },
  },
  {
    key: "vehicleSearch",
    enabled: true,
    order: 3,
    content: {
      heading: "Find the Right Part for Your Vehicle",
      subtitle:
        "Filter by year, make and model where compatibility information is listed. Can't find a match? Search by manufacturer part number or contact us.",
      image: "",
    },
  },
  {
    key: "about",
    enabled: true,
    order: 4,
    content: {
      eyebrow: "About FindYourParts",
      heading: "A Smarter Way to Shop for Automotive Parts",
      body:
        "FindYourParts by Bontel Group provides an online destination for automotive parts sourced from returned and undelivered shipments. Browse our available inventory, explore detailed product information, and shop directly online.",
      image: "/images/home/about-warehouse.webp",
    },
  },
  { key: "howItWorks", enabled: true, order: 5, content: { heading: "How It Works" } },
  { key: "newArrivals", enabled: true, order: 6, content: { heading: "New Arrivals" } },
  { key: "testimonials", enabled: true, order: 7, content: { heading: "What Our Customers Say" } },
  { key: "faq", enabled: true, order: 8, content: { heading: "Frequently Asked Questions" } },
  {
    key: "contactCta",
    enabled: true,
    order: 9,
    content: {
      heading: "Looking for a Specific Part?",
      body: "Send us the part name or manufacturer part number and our team will check the available inventory.",
    },
  },
];

export const DEFAULT_CATEGORIES = [
  { name: "Engine Parts", slug: "engine-parts", image: "/images/categories/engine-parts.webp" },
  { name: "Brake System", slug: "brake-system", image: "/images/categories/brake-system.webp" },
  { name: "Suspension", slug: "suspension", image: "/images/categories/suspension.webp" },
  { name: "Electrical", slug: "electrical", image: "/images/categories/electrical.webp" },
  { name: "Filters", slug: "filters", image: "/images/categories/filters.webp" },
  { name: "Body Parts", slug: "body-parts", image: "/images/categories/body-parts.webp" },
  { name: "Accessories", slug: "accessories", image: "/images/categories/accessories.webp" },
  { name: "Tires & Wheels", slug: "tires-wheels", image: "/images/categories/tires-wheels.webp" },
];

/** Pages editable from admin. Legal pages start as drafts until the client approves the text. */
export const MANAGED_PAGES: { slug: string; title: string; legal?: boolean }[] = [
  { slug: "about", title: "About Us" },
  { slug: "services", title: "Services" },
  { slug: "pricing", title: "Pricing" },
  { slug: "privacy-policy", title: "Privacy Policy", legal: true },
  { slug: "terms", title: "Terms & Conditions", legal: true },
  { slug: "shipping-returns", title: "Shipping & Returns", legal: true },
];

export function mergeSettings(stored: Partial<SiteSettingsData> | undefined | null): SiteSettingsData {
  const s = stored ?? {};
  const out = structuredClone(DEFAULT_SETTINGS) as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(s)) {
    const base = out[k];
    if (v && typeof v === "object" && !Array.isArray(v) && base && typeof base === "object") {
      out[k] = { ...(base as object), ...(v as object) };
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as unknown as SiteSettingsData;
}

export function mergeHomeSections(stored: HomeSection[] | undefined | null): HomeSection[] {
  const byKey = new Map((stored ?? []).map((s) => [s.key, s]));
  return DEFAULT_HOME_SECTIONS.map((d) => {
    const s = byKey.get(d.key);
    return s ? { ...d, ...s, content: { ...d.content, ...(s.content ?? {}) } } : d;
  }).sort((a, b) => a.order - b.order);
}
