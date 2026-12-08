"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Copy, Pencil, Trash2 } from "lucide-react";
import { SmartImage } from "@/components/shared/SmartImage";
import { bulkProducts, deleteProduct, duplicateProduct } from "@/app/admin/(panel)/products/actions";
import { formatMoney, cn } from "@/utils";
import { th, td } from "./ui";

interface Row {
  _id: string;
  name: string;
  sku: string;
  brand?: string;
  image?: string;
  priceCents: number;
  stock: number;
  reserved: number;
  lowStockThreshold: number;
  status: string;
  featured: boolean;
  isDemo?: boolean;
  category?: { name: string } | null;
}

export function ProductTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const all = rows.length > 0 && selected.length === rows.length;

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string; data?: { id: string } | undefined }>, after?: (id?: string) => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        toast.success(r.message ?? "Done");
        setSelected([]);
        after?.(r.data?.id);
        router.refresh();
      } else toast.error(r.error);
    });

  return (
    <div>
      {selected.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-navy-950 px-4 py-3 text-sm text-white">
          <span className="font-semibold">{selected.length} selected</span>
          {(["publish", "unpublish", "feature", "unfeature", "archive"] as const).map((op) => (
            <button key={op} disabled={pending} onClick={() => run(() => bulkProducts(selected, op))} className="rounded-md bg-white/10 px-3 py-1.5 capitalize hover:bg-white/20">
              {op}
            </button>
          ))}
          <button
            disabled={pending}
            onClick={() => confirm("Delete selected products? Products with orders will be archived instead.") && run(() => bulkProducts(selected, "delete"))}
            className="rounded-md bg-red-500/80 px-3 py-1.5 hover:bg-red-500"
          >
            Delete
          </button>
        </div>
      )}
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-surface">
            <tr>
              <th className={th}>
                <input type="checkbox" aria-label="Select all" checked={all} onChange={() => setSelected(all ? [] : rows.map((r) => r._id))} className="accent-[#006bff]" />
              </th>
              <th className={th}>Product</th>
              <th className={th}>Category</th>
              <th className={th}>Price</th>
              <th className={th}>Stock</th>
              <th className={th}>Status</th>
              <th className={`${th} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const available = p.stock - (p.reserved ?? 0);
              return (
                <tr key={p._id} className={cn("border-t border-line", selected.includes(p._id) && "bg-brand/5")}>
                  <td className={td}>
                    <input
                      type="checkbox"
                      aria-label={`Select ${p.name}`}
                      checked={selected.includes(p._id)}
                      onChange={() => setSelected((s) => (s.includes(p._id) ? s.filter((x) => x !== p._id) : [...s, p._id]))}
                      className="accent-[#006bff]"
                    />
                  </td>
                  <td className={td}>
                    <div className="flex items-center gap-3">
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                        <SmartImage src={p.image} alt="" fill sizes="48px" className="object-contain p-0.5" />
                      </span>
                      <span className="min-w-0">
                        <Link href={`/admin/products/${p._id}`} className="block max-w-[280px] truncate font-semibold hover:text-brand">{p.name}</Link>
                        <span className="text-xs text-muted">
                          {p.sku}{p.brand ? ` · ${p.brand}` : ""}{p.featured ? " · ★ Featured" : ""}{p.isDemo ? " · DEMO" : ""}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className={td}>{p.category?.name ?? <span className="text-muted">—</span>}</td>
                  <td className={`${td} font-semibold`}>{formatMoney(p.priceCents)}</td>
                  <td className={td}>
                    <span className={cn("font-semibold", p.stock <= 0 ? "text-danger" : p.stock <= p.lowStockThreshold ? "text-amber-600" : "")}>{p.stock}</span>
                    {p.reserved > 0 && <span className="block text-xs text-muted">{p.reserved} reserved · {available} available</span>}
                  </td>
                  <td className={td}>
                    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold capitalize", p.status === "published" ? "bg-green-100 text-green-800" : p.status === "draft" ? "bg-slate-100 text-slate-700" : "bg-red-100 text-red-700")}>{p.status}</span>
                  </td>
                  <td className={`${td} text-right`}>
                    <div className="inline-flex gap-1">
                      <Link href={`/admin/products/${p._id}`} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-surface" aria-label={`Edit ${p.name}`}><Pencil className="h-4 w-4" /></Link>
                      <button disabled={pending} onClick={() => run(() => duplicateProduct(p._id), (id) => id && router.push(`/admin/products/${id}`))} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-surface" aria-label={`Duplicate ${p.name}`}><Copy className="h-4 w-4" /></button>
                      <button disabled={pending} onClick={() => confirm(`Delete "${p.name}"? If it has orders it will be archived instead.`) && run(() => deleteProduct(p._id))} className="flex h-9 w-9 items-center justify-center rounded-lg text-danger hover:bg-red-50" aria-label={`Delete ${p.name}`}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-10 text-center text-sm text-muted">No products match these filters.</p>}
      </div>
    </div>
  );
}
