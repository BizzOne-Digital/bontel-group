"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/utils";
import { useQueryUpdater } from "./ShopFilters";

export function Pagination({ page, pages }: { page: number; pages: number }) {
  const { update } = useQueryUpdater();
  if (pages <= 1) return null;
  const go = (p: number) => {
    update({ page: p === 1 ? null : String(p) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1.5">
      <button onClick={() => go(page - 1)} disabled={page <= 1} className="flex h-11 w-11 items-center justify-center rounded-lg border border-line disabled:opacity-40" aria-label="Previous page">
        <ChevronLeft className="h-4 w-4" />
      </button>
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
          <button
            onClick={() => go(n)}
            aria-current={n === page ? "page" : undefined}
            className={cn(
              "h-11 min-w-11 rounded-lg border px-3 text-sm font-semibold",
              n === page ? "border-brand bg-brand text-white" : "border-line hover:border-brand hover:text-brand"
            )}
          >
            {n}
          </button>
        </span>
      ))}
      <button onClick={() => go(page + 1)} disabled={page >= pages} className="flex h-11 w-11 items-center justify-center rounded-lg border border-line disabled:opacity-40" aria-label="Next page">
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
