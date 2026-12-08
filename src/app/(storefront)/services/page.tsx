import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ManagedPage } from "@/components/shared/ManagedPage";
import { DynamicIcon } from "@/components/shared/Icon";
import { getPublishedPage, getServices } from "@/services/content";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("services");
  return {
    title: page?.seoTitle || "Services",
    description: page?.seoDescription || "How FindYourParts by Bontel Group helps you find and buy automotive parts online.",
    alternates: { canonical: "/services" },
  };
}

const DEFAULT_SERVICES = [
  { _id: "1", icon: "search", title: "Online Parts Catalog", summary: "Browse available automotive parts by category, brand, part number or vehicle." },
  { _id: "2", icon: "inventory", title: "Detailed Product Information", summary: "Each listing shows price, availability, condition and specifications where available." },
  { _id: "3", icon: "mail", title: "Part Inquiries", summary: "Looking for something specific? Send us the part name or manufacturer part number." },
  { _id: "4", icon: "cart", title: "Secure Online Checkout", summary: "Add items to your cart and complete your order online." },
];

export default async function ServicesPage() {
  const [page, services] = await Promise.all([getPublishedPage("services"), getServices()]);
  const list = services.length ? services : DEFAULT_SERVICES;
  return (
    <ManagedPage page={page} fallbackTitle="Our Services" fallbackIntro="Making it simpler to find automotive parts online." fallbackBanner="/images/banners/services.webp">
      <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((s) => (
          <li key={s._id} className="card group p-6 transition-all hover:-translate-y-1 hover:border-brand">
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-navy-950">
              <DynamicIcon name={s.icon} className="h-7 w-7 text-brand-bright" />
            </span>
            <h2 className="mt-5 text-xl font-extrabold">{s.title}</h2>
            {s.summary && <p className="mt-2 text-[15px] text-muted">{s.summary}</p>}
          </li>
        ))}
      </ul>
      <div className="mt-14 grid items-center gap-8 overflow-hidden rounded-2xl bg-navy-950 text-white lg:grid-cols-2">
        <div className="relative aspect-[4/3]">
          <Image
            src={services.find((s) => s.image)?.image || "/images/services/parts-sale.webp"}
            alt="Automotive parts available to buy online"
            fill
            sizes="(min-width:1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="p-7 sm:p-10">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Browse Our Available Inventory</h2>
          <p className="mt-3 text-white/75">
            Check prices, condition and specifications for each part, then order directly online.
          </p>
          <Link href="/shop" className="btn-primary mt-6 px-8">Browse Inventory</Link>
        </div>
      </div>
    </ManagedPage>
  );
}
