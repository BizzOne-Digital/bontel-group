import Link from "next/link";
import { FileClock } from "lucide-react";
import { PageBanner, type Crumb } from "./PageBanner";
import type { PageDTO } from "@/services/content";

/** Renders an admin-managed page body (sanitized HTML stored in MongoDB) with a fallback. */
export function ManagedPage({
  page,
  fallbackTitle,
  fallbackIntro,
  fallbackBanner,
  crumbs,
  fallback,
  children,
}: {
  page: PageDTO | null;
  fallbackTitle: string;
  fallbackIntro?: string;
  /** Banner image used until one is set for the page in the admin portal. */
  fallbackBanner?: string;
  crumbs?: Crumb[];
  fallback?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const title = page?.title || fallbackTitle;
  return (
    <>
      <PageBanner title={title} intro={page?.intro || fallbackIntro} crumbs={crumbs ?? [{ label: title }]} image={page?.bannerImage || fallbackBanner} />
      <div className="container-x section-y">
        {page?.body ? (
          <div className="prose-content mx-auto max-w-3xl" dangerouslySetInnerHTML={{ __html: page.body }} />
        ) : (
          fallback
        )}
        {children}
      </div>
    </>
  );
}

/** Shown for legal/policy pages until the client approves and publishes the final text. */
export function PolicyPending({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-line bg-surface p-8 text-center">
      <FileClock className="mx-auto h-10 w-10 text-brand" aria-hidden="true" />
      <h2 className="mt-4 text-2xl font-extrabold">{title} is being finalized</h2>
      <p className="mt-3 text-muted">
        Our {title.toLowerCase()} will be published here shortly. If you have a question in the meantime, please get in
        touch and our team will help.
      </p>
      <Link href="/contact" className="btn-primary mt-6">Contact Us</Link>
    </div>
  );
}
