import type { Metadata } from "next";
import { Suspense } from "react";
import { PageBanner } from "@/components/shared/PageBanner";
import { ShopSkeleton, ShopView, normalizeQuery } from "@/components/shop/ShopView";

export const metadata: Metadata = {
  title: "Shop Automotive Parts",
  description: "Browse automotive parts by category, brand, condition, price and vehicle fitment.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <>
      <PageBanner title="Shop Automotive Parts" intro="Browse our available inventory of automotive parts." crumbs={[{ label: "Shop" }]} image="/images/banners/shop.webp" />
      <Suspense fallback={<ShopSkeleton />}>
        <ShopResults searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ShopResults({ searchParams }: { searchParams: PageProps<"/shop">["searchParams"] }) {
  const sp = await searchParams;
  return <ShopView query={normalizeQuery(sp)} basePath="/shop" />;
}
