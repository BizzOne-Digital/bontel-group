"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteCategory, saveCategory } from "@/app/admin/(panel)/categories/actions";
import { SmartImage } from "@/components/shared/SmartImage";
import { ImageUploader } from "./ImageUploader";
import { Panel } from "./ui";

interface Cat {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  order: number;
  visible: boolean;
  productCount: number;
}

const blank = { name: "", slug: "", description: "", image: "", order: 0, visible: true };

export function CategoryManager({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [pending, start] = useTransition();

  const edit = (c?: Cat) => {
    setErrors({});
    setEditing(c?._id ?? "new");
    setForm(c ? { name: c.name, slug: c.slug, description: c.description ?? "", image: c.image ?? "", order: c.order, visible: c.visible } : { ...blank, order: categories.length + 1 });
  };
  const save = () =>
    start(async () => {
      const r = await saveCategory(editing === "new" ? null : editing, form);
      if (!r.ok) {
        setErrors(r.fieldErrors ?? {});
        return void toast.error(r.error);
      }
      toast.success(r.message);
      setEditing(null);
      router.refresh();
    });
  const quick = (c: Cat, patch: Partial<typeof blank>) =>
    start(async () => {
      const r = await saveCategory(c._id, { name: c.name, slug: c.slug, description: c.description ?? "", image: c.image ?? "", order: c.order, visible: c.visible, ...patch });
      if (r.ok) router.refresh();
      else toast.error(r.error);
    });

  return (
    <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
      <Panel title={`${categories.length} categories`} actions={<button onClick={() => edit()} className="btn-primary min-h-9 px-3 text-sm"><Plus className="h-4 w-4" /> New</button>}>
        <ul className="divide-y divide-line">
          {categories.map((c) => (
            <li key={c._id} className="flex items-center gap-3 py-3">
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface"><SmartImage src={c.image} alt="" fill sizes="48px" className="object-contain p-1" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{c.name} {!c.visible && <span className="ml-1 text-xs text-muted">(hidden)</span>}</span>
                <span className="text-xs text-muted">/shop/{c.slug} · {c.productCount} products · order {c.order}</span>
              </span>
              <button disabled={pending} onClick={() => quick(c, { visible: !c.visible })} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-surface" aria-label={c.visible ? "Hide" : "Show"}>{c.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>
              <button onClick={() => edit(c)} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-surface" aria-label={`Edit ${c.name}`}><Pencil className="h-4 w-4" /></button>
              <button
                disabled={pending}
                onClick={() =>
                  confirm(`Delete category "${c.name}"?`) &&
                  start(async () => {
                    const r = await deleteCategory(c._id);
                    if (r.ok) { toast.success(r.message); router.refresh(); } else toast.error(r.error);
                  })
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg text-danger hover:bg-red-50"
                aria-label={`Delete ${c.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </Panel>
      {editing && (
        <Panel title={editing === "new" ? "New category" : "Edit category"}>
          <div className="space-y-4">
            <div><label className="label" htmlFor="cn">Name</label><input id="cn" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />{errors.name && <p className="text-xs text-danger">{errors.name[0]}</p>}</div>
            <div><label className="label" htmlFor="cs">Slug</label><input id="cs" className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto from name" />{errors.slug && <p className="text-xs text-danger">{errors.slug[0]}</p>}</div>
            <div><label className="label" htmlFor="cd">Description</label><textarea id="cd" rows={3} className="input py-2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="co">Display order</label><input id="co" type="number" className="input" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} /></div>
              <label className="mt-7 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.visible} onChange={(e) => setForm({ ...form, visible: e.target.checked })} className="accent-[#006bff]" /> Visible</label>
            </div>
            <ImageUploader label="Category image (800×800 recommended)" folder="misc" value={form.image} onChange={(image) => setForm({ ...form, image })} aspect="aspect-square max-w-[220px]" />
            <div className="flex gap-2">
              <button disabled={pending} onClick={save} className="btn-primary">Save</button>
              <button onClick={() => setEditing(null)} className="btn-outline">Cancel</button>
            </div>
          </div>
        </Panel>
      )}
    </div>
  );
}
