"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { saveProduct } from "@/app/admin/(panel)/products/actions";
import { CONDITION_LABELS, CONDITIONS, type ProductDTO } from "@/types";
import { toCents } from "@/utils";
import { ImageUploader, MultiImageUploader } from "./ImageUploader";
import { Panel } from "./ui";

interface FormValues {
  name: string;
  slug: string;
  sku: string;
  mpn: string;
  brand: string;
  category: string;
  shortDescription: string;
  description: string;
  condition: (typeof CONDITIONS)[number];
  conditionNotes: string;
  price: string;
  stock: string;
  lowStockThreshold: string;
  image: string;
  gallery: string[];
  specifications: { label: string; value: string }[];
  compatibility: { yearFrom: string; yearTo: string; make: string; model: string; trim: string; notes: string }[];
  packageContents: string;
  weightKg: string;
  dimensions: string;
  featured: boolean;
  status: "draft" | "published" | "archived";
  seoTitle: string;
  seoDescription: string;
}

type P = Partial<ProductDTO> & { category?: string | { _id: string } | null };

export function ProductForm({ product, categories }: { product?: P; categories: { _id: string; name: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const catId = typeof product?.category === "string" ? product.category : product?.category?._id ?? "";

  const { register, control, handleSubmit } = useForm<FormValues>({
    defaultValues: {
      name: product?.name ?? "",
      slug: product?.slug ?? "",
      sku: product?.sku ?? "",
      mpn: product?.mpn ?? "",
      brand: product?.brand ?? "",
      category: catId,
      shortDescription: product?.shortDescription ?? "",
      description: product?.description ?? "",
      condition: product?.condition ?? "not-specified",
      conditionNotes: product?.conditionNotes ?? "",
      price: product?.priceCents != null ? (product.priceCents / 100).toFixed(2) : "",
      stock: String(product?.stock ?? 1),
      lowStockThreshold: String(product?.lowStockThreshold ?? 2),
      image: product?.image ?? "",
      gallery: product?.gallery ?? [],
      specifications: product?.specifications ?? [],
      compatibility: (product?.compatibility ?? []).map((c) => ({
        yearFrom: c.yearFrom ? String(c.yearFrom) : "",
        yearTo: c.yearTo ? String(c.yearTo) : "",
        make: c.make,
        model: c.model,
        trim: c.trim ?? "",
        notes: c.notes ?? "",
      })),
      packageContents: product?.packageContents ?? "",
      weightKg: product?.weightKg != null ? String(product.weightKg) : "",
      dimensions: product?.dimensions ?? "",
      featured: product?.featured ?? false,
      status: product?.status ?? "draft",
      seoTitle: product?.seoTitle ?? "",
      seoDescription: product?.seoDescription ?? "",
    },
  });
  const specs = useFieldArray({ control, name: "specifications" });
  const compat = useFieldArray({ control, name: "compatibility" });

  const onSubmit = (v: FormValues) => {
    const num = (s: string) => (s.trim() === "" ? undefined : Number(s));
    const payload = {
      ...v,
      priceCents: toCents(v.price),
      stock: Number.parseInt(v.stock || "0", 10),
      lowStockThreshold: Number.parseInt(v.lowStockThreshold || "0", 10),
      weightKg: num(v.weightKg),
      specifications: v.specifications.filter((s) => s.label.trim() && s.value.trim()),
      compatibility: v.compatibility
        .filter((c) => c.make.trim() && c.model.trim())
        .map((c) => ({ ...c, yearFrom: num(c.yearFrom), yearTo: num(c.yearTo) })),
    };
    setErrors({});
    start(async () => {
      const r = await saveProduct(product?._id ?? null, payload);
      if (!r.ok) {
        setErrors(r.fieldErrors ?? {});
        toast.error(r.error);
        return;
      }
      toast.success(r.message);
      if (!product?._id && r.data?.id) router.push(`/admin/products/${r.data.id}`);
      else router.refresh();
    });
  };

  const fe = (name: string) => (errors[name] ? <p className="mt-1 text-xs text-danger">{errors[name][0]}</p> : null);
  const field = "input min-h-10";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
      <div className="space-y-6">
        <Panel title="Basic information">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label" htmlFor="name">Product name *</label><input id="name" className={field} {...register("name")} />{fe("name")}</div>
            <div><label className="label" htmlFor="sku">SKU *</label><input id="sku" className={`${field} uppercase`} {...register("sku")} />{fe("sku")}</div>
            <div><label className="label" htmlFor="mpn">Manufacturer part number</label><input id="mpn" className={field} {...register("mpn")} /></div>
            <div><label className="label" htmlFor="brand">Brand</label><input id="brand" className={field} {...register("brand")} /></div>
            <div>
              <label className="label" htmlFor="category">Category</label>
              <select id="category" className={field} {...register("category")}>
                <option value="">— None —</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2"><label className="label" htmlFor="slug">URL slug (auto-generated if empty)</label><input id="slug" className={field} {...register("slug")} placeholder="e.g. front-brake-rotor-12345" />{fe("slug")}</div>
            <div className="sm:col-span-2"><label className="label" htmlFor="sd">Short description</label><textarea id="sd" rows={2} className="input py-2" {...register("shortDescription")} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="desc">Full description</label><textarea id="desc" rows={7} className="input py-2" {...register("description")} /></div>
          </div>
        </Panel>

        <Panel title="Images">
          <p className="mb-4 text-sm text-muted">Use actual photographs of this item. Stock or AI images must not represent returned inventory.</p>
          <div className="grid gap-6 md:grid-cols-[260px_1fr]">
            <Controller control={control} name="image" render={({ field: f }) => <ImageUploader label="Primary image" folder="products" value={f.value} onChange={f.onChange} aspect="aspect-square" />} />
            <Controller control={control} name="gallery" render={({ field: f }) => <MultiImageUploader folder="products" value={f.value} onChange={f.onChange} />} />
          </div>
        </Panel>

        <Panel title="Specifications" actions={<button type="button" className="btn-outline min-h-9 px-3 text-sm" onClick={() => specs.append({ label: "", value: "" })}><Plus className="h-4 w-4" /> Add</button>}>
          {specs.fields.length === 0 && <p className="text-sm text-muted">No specifications yet.</p>}
          <ul className="space-y-2">
            {specs.fields.map((f, i) => (
              <li key={f.id} className="flex gap-2">
                <input aria-label="Label" placeholder="Label (e.g. Diameter)" className={field} {...register(`specifications.${i}.label`)} />
                <input aria-label="Value" placeholder="Value (e.g. 320 mm)" className={field} {...register(`specifications.${i}.value`)} />
                <button type="button" onClick={() => specs.remove(i)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-danger hover:bg-red-50" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="Vehicle compatibility"
          actions={<button type="button" className="btn-outline min-h-9 px-3 text-sm" onClick={() => compat.append({ yearFrom: "", yearTo: "", make: "", model: "", trim: "", notes: "" })}><Plus className="h-4 w-4" /> Add vehicle</button>}
        >
          <p className="mb-3 text-sm text-muted">Only add fitment you have verified (e.g. from the part label or manufacturer data). Leave empty if unknown.</p>
          {fe("compatibility")}
          <ul className="space-y-3">
            {compat.fields.map((f, i) => (
              <li key={f.id} className="grid grid-cols-2 gap-2 rounded-xl border border-line p-3 sm:grid-cols-6">
                <input aria-label="Year from" placeholder="Year from" inputMode="numeric" className={field} {...register(`compatibility.${i}.yearFrom`)} />
                <input aria-label="Year to" placeholder="Year to" inputMode="numeric" className={field} {...register(`compatibility.${i}.yearTo`)} />
                <input aria-label="Make" placeholder="Make *" className={field} {...register(`compatibility.${i}.make`)} />
                <input aria-label="Model" placeholder="Model *" className={field} {...register(`compatibility.${i}.model`)} />
                <input aria-label="Trim" placeholder="Trim" className={field} {...register(`compatibility.${i}.trim`)} />
                <div className="flex gap-2">
                  <input aria-label="Notes" placeholder="Notes" className={field} {...register(`compatibility.${i}.notes`)} />
                  <button type="button" onClick={() => compat.remove(i)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-danger hover:bg-red-50" aria-label="Remove vehicle"><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Package & shipping details">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label" htmlFor="pc">Package contents</label><textarea id="pc" rows={2} className="input py-2" {...register("packageContents")} /></div>
            <div><label className="label" htmlFor="w">Weight (kg)</label><input id="w" inputMode="decimal" className={field} {...register("weightKg")} /></div>
            <div><label className="label" htmlFor="dim">Dimensions</label><input id="dim" placeholder="e.g. 40 × 30 × 10 cm" className={field} {...register("dimensions")} /></div>
          </div>
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel title="Publishing">
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="status">Status</label>
              <select id="status" className={field} {...register("status")}>
                <option value="draft">Draft (hidden)</option>
                <option value="published">Published (visible & purchasable)</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <label className="flex min-h-10 items-center gap-3 text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-[#006bff]" {...register("featured")} /> Featured on homepage</label>
            <button type="submit" disabled={pending} className="btn-primary w-full">{pending && <Loader2 className="h-4 w-4 animate-spin" />} Save Product</button>
          </div>
        </Panel>
        <Panel title="Price & inventory">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <div><label className="label" htmlFor="price">Price (CAD) *</label><input id="price" inputMode="decimal" placeholder="0.00" className={field} {...register("price")} />{fe("priceCents")}</div>
            <div><label className="label" htmlFor="stock">Quantity in stock *</label><input id="stock" inputMode="numeric" className={field} {...register("stock")} />{fe("stock")}</div>
            <div><label className="label" htmlFor="lst">Low-stock threshold</label><input id="lst" inputMode="numeric" className={field} {...register("lowStockThreshold")} /></div>
          </div>
        </Panel>
        <Panel title="Condition">
          <div className="space-y-4">
            <select aria-label="Condition" className={field} {...register("condition")}>
              {CONDITIONS.map((c) => <option key={c} value={c}>{CONDITION_LABELS[c]}</option>)}
            </select>
            <div><label className="label" htmlFor="cn">Condition notes (visible to customers)</label><textarea id="cn" rows={4} className="input py-2" placeholder="Describe packaging state, visible wear or defects…" {...register("conditionNotes")} /></div>
          </div>
        </Panel>
        <Panel title="SEO">
          <div className="space-y-4">
            <div><label className="label" htmlFor="st">SEO title</label><input id="st" className={field} {...register("seoTitle")} /></div>
            <div><label className="label" htmlFor="sdx">SEO description</label><textarea id="sdx" rows={3} className="input py-2" {...register("seoDescription")} /></div>
          </div>
        </Panel>
      </div>
    </form>
  );
}
