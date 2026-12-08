"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type { Facets } from "@/services/catalog";
import { CONDITION_LABELS, type ProductCondition } from "@/types";
import { cn } from "@/utils";

interface Props {
  basePath: string;
  categories: { name: string; slug: string }[];
  facets: Facets;
  activeCategory?: string;
}

export function useQueryUpdater() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    if (!("page" in changes)) next.delete("page");
    start(() => router.push(next.size ? `${pathname}?${next}` : pathname, { scroll: false }));
  }
  return { params, update, pending };
}

export function ShopFilters({ categories, facets, activeCategory }: Props) {
  const [open, setOpen] = useState(false);
  const { params, update, pending } = useQueryUpdater();

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const listToggle = (key: string, value: string) => {
    const cur = new Set((params.get(key) ?? "").split(",").filter(Boolean));
    if (cur.has(value)) cur.delete(value);
    else cur.add(value);
    update({ [key]: [...cur].join(",") || null });
  };
  const has = (key: string, value: string) => (params.get(key) ?? "").split(",").includes(value);

  const content = (
    <div className={cn("space-y-6 transition-opacity", pending && "opacity-60")}>
      <FilterGroup title="Search">
        <SearchInput initial={params.get("q") ?? ""} onSubmit={(q) => update({ q })} />
      </FilterGroup>

      <FilterGroup title="Category">
        <ul className="space-y-1">
          <li>
            <Link
              href={`/shop${params.size ? `?${params}` : ""}`}
              className={cn("flex min-h-10 items-center rounded-lg px-2 text-[15px]", !activeCategory ? "bg-surface font-bold text-brand" : "hover:text-brand")}
            >
              All Categories
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/shop/${c.slug}${params.size ? `?${params}` : ""}`}
                className={cn(
                  "flex min-h-10 items-center rounded-lg px-2 text-[15px]",
                  activeCategory === c.slug ? "bg-surface font-bold text-brand" : "hover:text-brand"
                )}
              >
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </FilterGroup>

      {facets.brands.length > 0 && (
        <FilterGroup title="Brand">
          <ul className="max-h-56 space-y-1 overflow-auto">
            {facets.brands.map((b) => (
              <Check key={b} label={b} checked={has("brand", b)} onChange={() => listToggle("brand", b)} />
            ))}
          </ul>
        </FilterGroup>
      )}

      <FilterGroup title="Price (CAD)">
        <PriceInputs min={params.get("min") ?? ""} max={params.get("max") ?? ""} onApply={(min, max) => update({ min, max })} />
      </FilterGroup>

      {facets.conditions.length > 0 && (
        <FilterGroup title="Condition">
          <ul className="space-y-1">
            {facets.conditions.map((c) => (
              <Check
                key={c}
                label={CONDITION_LABELS[c as ProductCondition] ?? c}
                checked={has("condition", c)}
                onChange={() => listToggle("condition", c)}
              />
            ))}
          </ul>
        </FilterGroup>
      )}

      <FilterGroup title="Availability">
        <select
          aria-label="Availability"
          className="input"
          value={params.get("availability") ?? ""}
          onChange={(e) => update({ availability: e.target.value })}
        >
          <option value="">All items</option>
          <option value="in-stock">In stock</option>
          <option value="out-of-stock">Out of stock</option>
        </select>
      </FilterGroup>

      {facets.makes.length > 0 && (
        <FilterGroup title="Vehicle">
          <div className="space-y-2">
            <select aria-label="Vehicle year" className="input" value={params.get("year") ?? ""} onChange={(e) => update({ year: e.target.value })}>
              <option value="">Any year</option>
              {facets.years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            <select
              aria-label="Vehicle make"
              className="input"
              value={params.get("make") ?? ""}
              onChange={(e) => update({ make: e.target.value, model: null })}
            >
              <option value="">Any make</option>
              {facets.makes.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <select
              aria-label="Vehicle model"
              className="input"
              value={params.get("model") ?? ""}
              disabled={!params.get("make")}
              onChange={(e) => update({ model: e.target.value })}
            >
              <option value="">Any model</option>
              {facets.models
                .filter((m) => m.make === params.get("make"))
                .map((m) => (
                  <option key={m.model}>{m.model}</option>
                ))}
            </select>
          </div>
        </FilterGroup>
      )}
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-outline w-full lg:hidden"
        aria-expanded={open}
      >
        <SlidersHorizontal className="h-4 w-4" /> Filters
      </button>
      <aside className="hidden lg:block" aria-label="Product filters">
        {content}
      </aside>
      {open && (
        <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-navy-950/60" onClick={() => setOpen(false)} />
          <div className="absolute bottom-0 left-0 top-0 flex w-[88%] max-w-sm flex-col bg-white">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <h2 className="text-lg font-extrabold">Filters</h2>
              <button onClick={() => setOpen(false)} aria-label="Close filters" className="flex h-11 w-11 items-center justify-center">
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{content}</div>
            <div className="grid grid-cols-2 gap-3 border-t border-line p-4">
              <Link href="/shop" className="btn-outline" onClick={() => setOpen(false)}>
                Clear all
              </Link>
              <button className="btn-primary" onClick={() => setOpen(false)}>
                Show results
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-line pb-5">
      <h3 className="mb-3 text-[13px] font-extrabold uppercase tracking-wider text-ink">{title}</h3>
      {children}
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <li>
      <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-[15px] hover:bg-surface">
        <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 accent-[#006bff]" />
        {label}
      </label>
    </li>
  );
}

function SearchInput({ initial, onSubmit }: { initial: string; onSubmit: (q: string) => void }) {
  const [q, setQ] = useState(initial);
  const [prev, setPrev] = useState(initial);
  if (initial !== prev) {
    setPrev(initial);
    setQ(initial);
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(q.trim());
      }}
      className="flex gap-2"
    >
      <label htmlFor="filter-q" className="sr-only">Search products</label>
      <input id="filter-q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, SKU, part #" />
      <button className="btn-primary px-3" aria-label="Apply search">Go</button>
    </form>
  );
}

function PriceInputs({ min, max, onApply }: { min: string; max: string; onApply: (min: string, max: string) => void }) {
  const [a, setA] = useState(min);
  const [b, setB] = useState(max);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onApply(a, b);
      }}
      className="space-y-2"
    >
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="min-price">Minimum price</label>
        <input id="min-price" className="input" inputMode="decimal" placeholder="Min" value={a} onChange={(e) => setA(e.target.value.replace(/[^0-9.]/g, ""))} />
        <span className="text-muted">–</span>
        <label className="sr-only" htmlFor="max-price">Maximum price</label>
        <input id="max-price" className="input" inputMode="decimal" placeholder="Max" value={b} onChange={(e) => setB(e.target.value.replace(/[^0-9.]/g, ""))} />
      </div>
      <button className="btn-outline w-full">Apply price</button>
    </form>
  );
}
