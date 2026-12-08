"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Loader2 } from "lucide-react";
import { saveHomeSections, saveSettingsSection, type SettingsSection } from "@/app/admin/(panel)/content-actions";
import { HOME_SECTION_LABELS, type HomeSection } from "@/lib/defaults";
import { FieldsForm, type Field } from "./FieldsForm";
import { Panel } from "./ui";

const ICON_OPTIONS = ["truck", "package", "tag", "shield", "search", "boxes", "cog", "cart", "wrench", "car", "support", "mail", "badge", "inventory"].map((v) => ({ value: v, label: v }));

export const SECTION_FIELDS: Record<SettingsSection, Field[]> = {
  brand: [
    { key: "name", label: "Brand name", type: "text" },
    { key: "tagline", label: "Tagline", type: "text" },
    { key: "logoUrl", label: "Header logo (leave empty to use the built-in logo)", type: "image", folder: "misc" },
    { key: "logoDarkUrl", label: "Footer logo for dark background", type: "image", folder: "misc" },
    { key: "faviconUrl", label: "Favicon (square PNG, 512×512)", type: "image", folder: "misc", aspect: "aspect-square max-w-[160px]" },
  ],
  announcement: [
    { key: "enabled", label: "Show announcement bar", type: "checkbox" },
    {
      key: "messages",
      label: "Messages",
      type: "list",
      max: 4,
      itemDefault: { icon: "truck", text: "" },
      fields: [
        { key: "icon", label: "Icon", type: "select", options: ICON_OPTIONS },
        { key: "text", label: "Text", type: "text" },
      ],
      hint: "Only publish claims the business has confirmed.",
    },
  ],
  hero: [
    { key: "eyebrow", label: "Eyebrow text", type: "text" },
    { key: "searchPlaceholder", label: "Search placeholder", type: "text" },
    { key: "headingPrimary", label: "Heading (white part)", type: "text" },
    { key: "headingAccent", label: "Heading (blue part)", type: "text" },
    { key: "description", label: "Description", type: "textarea", rows: 3 },
    { key: "desktopImage", label: "Desktop hero image (2400×1200, no text in image)", type: "image", folder: "pages" },
    { key: "mobileImage", label: "Mobile hero image (1080×1600)", type: "image", folder: "pages", aspect: "aspect-[2/3] max-w-[200px]" },
    {
      key: "features",
      label: "Feature row",
      type: "list",
      max: 6,
      itemDefault: { icon: "package", label: "" },
      fields: [
        { key: "icon", label: "Icon", type: "select", options: ICON_OPTIONS },
        { key: "label", label: "Label", type: "text" },
      ],
    },
  ],
  contact: [
    { key: "businessName", label: "Business name", type: "text" },
    { key: "email", label: "Email", type: "email" },
    { key: "phone", label: "Phone", type: "text" },
    { key: "website", label: "Website (domain only)", type: "text" },
  ],
  footer: [
    { key: "description", label: "Footer description", type: "textarea", rows: 3 },
    {
      key: "social",
      label: "Social links (approved accounts only)",
      type: "list",
      max: 8,
      itemDefault: { platform: "", url: "https://" },
      fields: [
        { key: "platform", label: "Platform", type: "text" },
        { key: "url", label: "URL", type: "text" },
      ],
    },
  ],
  seo: [
    { key: "defaultTitle", label: "Default page title", type: "text" },
    { key: "titleTemplate", label: "Title template (%s = page title)", type: "text" },
    { key: "description", label: "Default meta description", type: "textarea", rows: 3 },
    { key: "ogImage", label: "Social sharing image (1200×630)", type: "image", folder: "misc" },
  ],
  commerce: [
    { key: "currency", label: "Currency", type: "select", options: [{ value: "CAD", label: "CAD" }, { value: "USD", label: "USD" }] },
    { key: "reservationMinutes", label: "Stock hold during checkout (minutes, 30–120)", type: "number" },
    { key: "taxRatePercent", label: "Tax rate (%)", type: "number", step: 0.001, hint: "Applied to items + shipping. Confirm the correct rate with your accountant." },
    { key: "taxLabel", label: "Tax label", type: "text" },
    {
      key: "shippingMethods",
      label: "Shipping methods",
      type: "list",
      max: 8,
      itemDefault: { id: "", label: "", priceCents: 0 },
      fields: [
        { key: "id", label: "ID (lowercase, e.g. standard)", type: "text" },
        { key: "label", label: "Label shown to customers", type: "text" },
        { key: "priceCents", label: "Price", type: "money" },
        { key: "freeOverCents", label: "Free over (0 = never)", type: "money" },
      ],
    },
    {
      key: "paymentMethodsShown",
      label: "Payment icons shown in footer",
      type: "multiselect",
      options: [
        { value: "visa", label: "Visa" },
        { value: "mastercard", label: "Mastercard" },
        { value: "amex", label: "American Express" },
        { value: "applepay", label: "Apple Pay" },
        { value: "googlepay", label: "Google Pay" },
      ],
      hint: "Only show methods enabled in your Stripe account.",
    },
  ],
  nav: [
    { key: "showPricing", label: "Show Pricing in navigation", type: "checkbox" },
    { key: "showTestimonials", label: "Show Testimonials in navigation", type: "checkbox" },
  ],
};

export function SettingsSectionForm({ section, title, initial }: { section: SettingsSection; title: string; initial: Record<string, unknown> }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [pending, start] = useTransition();
  const save = () =>
    start(async () => {
      const payload = section === "commerce"
        ? { ...value, shippingMethods: ((value.shippingMethods as Record<string, unknown>[]) ?? []).map((m) => ({ ...m, freeOverCents: m.freeOverCents ? m.freeOverCents : undefined })) }
        : value;
      const r = await saveSettingsSection(section, payload);
      if (!r.ok) {
        setErrors(r.fieldErrors ?? {});
        return void toast.error(r.error);
      }
      setErrors({});
      toast.success(r.message);
      router.refresh();
    });
  return (
    <Panel title={title} actions={<button onClick={save} disabled={pending} className="btn-primary min-h-9 px-4 text-sm">{pending && <Loader2 className="h-4 w-4 animate-spin" />} Save</button>}>
      <FieldsForm fields={SECTION_FIELDS[section]} value={value} onChange={setValue} errors={errors} />
    </Panel>
  );
}

const SECTION_CONTENT_FIELDS: Record<string, Field[]> = {
  categories: [{ key: "headingPrimary", label: "Heading", type: "text" }, { key: "headingAccent", label: "Heading (blue)", type: "text" }],
  featured: [{ key: "heading", label: "Heading", type: "text" }, { key: "subtitle", label: "Subtitle", type: "text" }],
  vehicleSearch: [{ key: "heading", label: "Heading", type: "text" }, { key: "subtitle", label: "Subtitle", type: "textarea", rows: 2 }, { key: "image", label: "Banner image (1920×800)", type: "image", folder: "pages" }],
  about: [{ key: "eyebrow", label: "Eyebrow", type: "text" }, { key: "heading", label: "Heading", type: "text" }, { key: "body", label: "Body", type: "textarea" }, { key: "image", label: "Warehouse image (1400×1100)", type: "image", folder: "pages" }],
  howItWorks: [{ key: "heading", label: "Heading", type: "text" }],
  newArrivals: [{ key: "heading", label: "Heading", type: "text" }],
  testimonials: [{ key: "heading", label: "Heading", type: "text" }],
  faq: [{ key: "heading", label: "Heading", type: "text" }],
  contactCta: [{ key: "heading", label: "Heading", type: "text" }, { key: "body", label: "Body", type: "textarea", rows: 2 }],
};

export function HomeSectionsForm({ initial }: { initial: HomeSection[] }) {
  const router = useRouter();
  const [sections, setSections] = useState(() => [...initial].sort((a, b) => a.order - b.order));
  const [pending, start] = useTransition();
  const move = (i: number, d: number) => {
    const next = [...sections];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    setSections(next);
  };
  const save = () =>
    start(async () => {
      const r = await saveHomeSections(sections.map((s, i) => ({ ...s, order: i + 1 })));
      if (r.ok) { toast.success(r.message); router.refresh(); } else toast.error(r.error);
    });
  return (
    <Panel title="Homepage sections" actions={<button onClick={save} disabled={pending} className="btn-primary min-h-9 px-4 text-sm">{pending && <Loader2 className="h-4 w-4 animate-spin" />} Save sections</button>}>
      <p className="mb-4 text-sm text-muted">Reorder, enable/disable and edit each section below the hero.</p>
      <ul className="space-y-3">
        {sections.map((s, i) => (
          <li key={s.key} className="rounded-xl border border-line">
            <details>
              <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
                <span className="w-6 text-sm font-bold text-muted">{i + 1}</span>
                <span className="flex-1 font-semibold">{HOME_SECTION_LABELS[s.key]}</span>
                <label className="flex items-center gap-2 text-sm" onClick={(e) => e.stopPropagation()}>
                  <input type="checkbox" className="accent-[#006bff]" checked={s.enabled} onChange={(e) => setSections(sections.map((x) => (x.key === s.key ? { ...x, enabled: e.target.checked } : x)))} />
                  Enabled
                </label>
                <button type="button" disabled={i === 0} onClick={(e) => { e.preventDefault(); move(i, -1); }} className="flex h-8 w-8 items-center justify-center rounded hover:bg-surface disabled:opacity-30" aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" disabled={i === sections.length - 1} onClick={(e) => { e.preventDefault(); move(i, 1); }} className="flex h-8 w-8 items-center justify-center rounded hover:bg-surface disabled:opacity-30" aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
              </summary>
              <div className="border-t border-line p-4">
                <FieldsForm
                  fields={SECTION_CONTENT_FIELDS[s.key] ?? []}
                  value={s.content}
                  onChange={(c) => setSections(sections.map((x) => (x.key === s.key ? { ...x, content: c as Record<string, string> } : x)))}
                  prefix={`${s.key}.`}
                />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
