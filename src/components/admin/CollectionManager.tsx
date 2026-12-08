"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteCollectionItem, saveCollectionItem, type CollectionKind } from "@/app/admin/(panel)/content-actions";
import { FieldsForm, type Field } from "./FieldsForm";
import { Empty, Panel } from "./ui";

type Item = Record<string, unknown> & { _id: string };

export function CollectionManager({
  kind,
  items,
  fields,
  blank,
  titleKey,
  subtitleKey,
  badge,
}: {
  kind: CollectionKind;
  items: Item[];
  fields: Field[];
  blank: Record<string, unknown>;
  titleKey: string;
  subtitleKey?: string;
  badge?: (i: Item) => string | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState<Record<string, unknown>>(blank);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [pending, start] = useTransition();

  const open = (item?: Item) => {
    setErrors({});
    setEditing(item?._id ?? "new");
    if (item) {
      const v: Record<string, unknown> = {};
      for (const f of fields) v[f.key] = item[f.key] ?? blank[f.key];
      setValue(v);
    } else setValue({ ...blank, order: items.length + 1 });
  };
  const save = () =>
    start(async () => {
      const r = await saveCollectionItem(kind, editing === "new" ? null : editing, value);
      if (!r.ok) {
        setErrors(r.fieldErrors ?? {});
        return void toast.error(r.error);
      }
      toast.success(r.message);
      setEditing(null);
      router.refresh();
    });

  return (
    <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
      <Panel title={`${items.length} item(s)`} actions={<button onClick={() => open()} className="btn-primary min-h-9 px-3 text-sm"><Plus className="h-4 w-4" /> Add</button>}>
        {items.length === 0 ? (
          <Empty>Nothing here yet.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((i) => (
              <li key={i._id} className="flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{String(i[titleKey] ?? "")}</span>
                  {subtitleKey && <span className="line-clamp-1 text-xs text-muted">{String(i[subtitleKey] ?? "")}</span>}
                </span>
                {badge?.(i) && <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-muted">{badge(i)}</span>}
                <button onClick={() => open(i)} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-surface" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                <button
                  disabled={pending}
                  onClick={() => confirm("Delete this item?") && start(async () => {
                    const r = await deleteCollectionItem(kind, i._id);
                    if (r.ok) { toast.success(r.message); router.refresh(); } else toast.error(r.error);
                  })}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-danger hover:bg-red-50"
                  aria-label="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {editing && (
        <Panel title={editing === "new" ? "Add item" : "Edit item"}>
          <FieldsForm fields={fields} value={value} onChange={setValue} errors={errors} />
          <div className="mt-5 flex gap-2">
            <button disabled={pending} onClick={save} className="btn-primary">Save</button>
            <button onClick={() => setEditing(null)} className="btn-outline">Cancel</button>
          </div>
        </Panel>
      )}
    </div>
  );
}
