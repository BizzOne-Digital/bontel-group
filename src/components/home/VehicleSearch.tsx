"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";

interface Props {
  years: number[];
  makes: string[];
  models: { make: string; model: string }[];
  categories: { name: string; slug: string }[];
}

/** Dependent Year / Make / Model / Category selectors driven by real compatibility records. */
export function VehicleSearchForm({ years, makes, models, categories }: Props) {
  const router = useRouter();
  const [year, setYear] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [category, setCategory] = useState("");
  const modelOptions = useMemo(() => models.filter((m) => m.make === make).map((m) => m.model), [models, make]);
  const noFitment = makes.length === 0;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (year) p.set("year", year);
    if (make) p.set("make", make);
    if (model) p.set("model", model);
    const base = category ? `/shop/${category}` : "/shop";
    router.push(p.size ? `${base}?${p}` : base);
  }

  const select =
    "min-h-12 w-full rounded-[10px] border border-white/15 bg-white px-3 text-[15px] font-medium text-ink disabled:cursor-not-allowed disabled:bg-white/70";

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <label className="sr-only" htmlFor="vs-year">Year</label>
      <select id="vs-year" className={select} value={year} onChange={(e) => setYear(e.target.value)} disabled={noFitment}>
        <option value="">Year</option>
        {years.map((y) => (
          <option key={y}>{y}</option>
        ))}
      </select>
      <label className="sr-only" htmlFor="vs-make">Make</label>
      <select
        id="vs-make"
        className={select}
        value={make}
        onChange={(e) => {
          setMake(e.target.value);
          setModel("");
        }}
        disabled={noFitment}
      >
        <option value="">Make</option>
        {makes.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
      <label className="sr-only" htmlFor="vs-model">Model</label>
      <select id="vs-model" className={select} value={model} onChange={(e) => setModel(e.target.value)} disabled={!make}>
        <option value="">Model</option>
        {modelOptions.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
      <label className="sr-only" htmlFor="vs-cat">Category</label>
      <select id="vs-cat" className={select} value={category} onChange={(e) => setCategory(e.target.value)}>
        <option value="">All Categories</option>
        {categories.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
      <button type="submit" className="btn-primary min-h-12 sm:col-span-2 lg:col-span-1">
        <Search className="h-4 w-4" /> Find My Parts
      </button>
      {noFitment && (
        <p className="text-sm text-white/70 sm:col-span-2 lg:col-span-5">
          Vehicle fitment data is added as products are listed. Meanwhile, search by manufacturer part number or contact
          us and we&apos;ll check the inventory for you.
        </p>
      )}
    </form>
  );
}
