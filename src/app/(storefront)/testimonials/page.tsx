import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner } from "@/components/shared/PageBanner";
import { TestimonialList } from "@/components/home/Sections";
import { getTestimonials } from "@/services/content";

export const metadata: Metadata = { title: "Testimonials", alternates: { canonical: "/testimonials" } };

export default async function TestimonialsPage() {
  const items = await getTestimonials();
  return (
    <>
      <PageBanner title="Testimonials" intro="Feedback from FindYourParts customers." crumbs={[{ label: "Testimonials" }]} />
      <div className="container-x section-y">
        {items.length ? (
          <TestimonialList items={items} />
        ) : (
          <div className="mx-auto max-w-xl rounded-2xl border border-line bg-surface p-8 text-center">
            <h2 className="text-2xl font-extrabold">Customer feedback coming soon</h2>
            <p className="mt-3 text-muted">We&apos;ll share verified customer feedback here as orders are completed.</p>
            <Link href="/shop" className="btn-primary mt-6">Browse Parts</Link>
          </div>
        )}
      </div>
    </>
  );
}
