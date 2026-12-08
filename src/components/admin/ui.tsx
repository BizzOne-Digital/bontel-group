import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/utils";

export function AdminHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, children, className, actions }: { title?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6", className)}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-lg font-extrabold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({ label, value, hint, tone = "default", href }: { label: string; value: string | number; hint?: string; tone?: "default" | "warn" | "danger" | "good"; href?: string }) {
  const toneCls = { default: "text-ink", warn: "text-amber-600", danger: "text-danger", good: "text-success" }[tone];
  const body = (
    <div className="h-full rounded-2xl border border-line bg-white p-5 shadow-sm transition-colors hover:border-brand/50">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className={cn("mt-2 font-heading text-3xl font-extrabold", toneCls)}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function AdminPagination({ page, pages, baseHref }: { page: number; pages: number; baseHref: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-end gap-2 text-sm">
      <Link aria-disabled={page <= 1} href={baseHref(Math.max(1, page - 1))} className={cn("btn-outline min-h-9 px-3", page <= 1 && "pointer-events-none opacity-40")}>
        <ChevronLeft className="h-4 w-4" /> Prev
      </Link>
      <span className="px-2 text-muted">Page {page} of {pages}</span>
      <Link aria-disabled={page >= pages} href={baseHref(Math.min(pages, page + 1))} className={cn("btn-outline min-h-9 px-3", page >= pages && "pointer-events-none opacity-40")}>
        Next <ChevronRight className="h-4 w-4" />
      </Link>
    </nav>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-10 text-center text-sm text-muted">{children}</p>;
}

export const th = "px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-muted";
export const td = "px-4 py-3 align-middle";
