"use client";

import { X } from "lucide-react";
import { CONDITION_LABELS, type ProductCondition } from "@/types";
import { useQueryUpdater } from "./ShopFilters";

const LABELS: Record<string, string> = {
  q: "Search",
  brand: "Brand",
  min: "Min $",
  max: "Max $",
  condition: "Condition",
  availability: "Availability",
  year: "Year",
  make: "Make",
  model: "Model",
};

export function ShopToolbar({ total }: { total: number; basePath: string }) {
  const { params, update } = useQueryUpdater();
  const chips = Object.keys(LABELS).flatMap((k) => {
    const v = params.get(k);
    if (!v) return [];
    const display = k === "condition" ? v.split(",").map((c) => CONDITION_LABELS[c as ProductCondition] ?? c).join(", ") : v;
    return [{ key: k, label: `${LABELS[k]}: ${display}` }];
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3">
        <p className="text-[15px] text-muted" aria-live="polite">
          <strong className="text-ink">{total}</strong> {total === 1 ? "product" : "products"} found
        </p>
        <label className="flex items-center gap-2 text-sm font-semibold">
          Sort by
          <select
            className="input min-h-10 w-auto py-0"
            value={params.get("sort") ?? "newest"}
            onChange={(e) => update({ sort: e.target.value === "newest" ? null : e.target.value })}
          >
            <option value="newest">Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name-asc">Name: A to Z</option>
            <option value="name-desc">Name: Z to A</option>
          </select>
        </label>
      </div>
      {chips.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Active filters">
          {chips.map((c) => (
            <li key={c.key}>
              <button
                onClick={() => update({ [c.key]: null })}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand/10 px-3 text-sm font-semibold text-brand hover:bg-brand hover:text-white"
                aria-label={`Remove filter ${c.label}`}
              >
                {c.label} <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
          <li>
            <button
              onClick={() => update(Object.fromEntries(Object.keys(LABELS).map((k) => [k, null])))}
              className="inline-flex min-h-9 items-center px-2 text-sm font-semibold text-muted underline hover:text-ink"
            >
              Clear all
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
