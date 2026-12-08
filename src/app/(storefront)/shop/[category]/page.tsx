import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageBanner } from "@/components/shared/PageBanner";
import { ShopSkeleton, ShopView, normalizeQuery } from "@/components/shop/ShopView";
import { getCategoryBySlug } from "@/services/catalog";

export async function generateMetadata({ params }: PageProps<"/shop/[category]">): Promise<Metadata> {
  const { category } = await params;
  const cat = await getCategoryBySlug(category);
  if (!cat) return { title: "Category not found" };
  return {
    title: `${cat.name} — Automotive Parts`,
    description: cat.description || `Shop ${cat.name.toLowerCase()} from returned and undelivered shipments at FindYourParts.`,
    alternates: { canonical: `/shop/${cat.slug}` },
  };
}

export default function CategoryPage({ params, searchParams }: PageProps<"/shop/[category]">) {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <CategoryContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CategoryContent({ params, searchParams }: PageProps<"/shop/[category]">) {
  const [{ category }, sp] = await Promise.all([params, searchParams]);
  const cat = await getCategoryBySlug(category);
  if (!cat) notFound();
  return (
    <>
      <PageBanner
        title={cat.name}
        intro={cat.description || `Browse available ${cat.name.toLowerCase()}.`}
        crumbs={[{ label: "Shop", href: "/shop" }, { label: cat.name }]}
      />
      <ShopView query={normalizeQuery(sp, cat.slug)} basePath={`/shop/${cat.slug}`} />
    </>
  );
}
