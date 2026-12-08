"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { toCents } from "@/utils";
import { ImageUploader } from "./ImageUploader";

type Folder = "products" | "gallery" | "pages" | "misc";
type Option = { value: string; label: string };

export type Field =
  | { key: string; label: string; type: "text" | "textarea" | "email"; hint?: string; rows?: number }
  | { key: string; label: string; type: "number"; hint?: string; step?: number }
  | { key: string; label: string; type: "money"; hint?: string }
  | { key: string; label: string; type: "checkbox"; hint?: string }
  | { key: string; label: string; type: "image"; folder: Folder; hint?: string; aspect?: string }
  | { key: string; label: string; type: "select"; options: Option[]; hint?: string }
  | { key: string; label: string; type: "multiselect"; options: Option[]; hint?: string }
  | { key: string; label: string; type: "list"; fields: Field[]; max?: number; itemDefault: Record<string, unknown>; hint?: string };

type Obj = Record<string, unknown>;

export function FieldsForm({ fields, value, onChange, errors = {}, prefix = "" }: { fields: Field[]; value: Obj; onChange: (v: Obj) => void; errors?: Record<string, string[]>; prefix?: string }) {
  const set = (k: string, v: unknown) => onChange({ ...value, [k]: v });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        const id = `${prefix}${f.key}`;
        const err = errors[id]?.[0];
        const wide = ["textarea", "list", "multiselect"].includes(f.type) || f.type === "image";
        const v = value[f.key];
        return (
          <div key={f.key} className={wide ? "sm:col-span-2" : ""}>
            {f.type === "checkbox" ? (
              <label className="flex min-h-10 items-center gap-3 text-sm font-semibold">
                <input type="checkbox" checked={Boolean(v)} onChange={(e) => set(f.key, e.target.checked)} className="h-4 w-4 accent-[#006bff]" />
                {f.label}
              </label>
            ) : f.type === "image" ? (
              <ImageUploader label={f.label} folder={f.folder} value={(v as string) ?? ""} onChange={(u) => set(f.key, u)} aspect={f.aspect ?? "aspect-video max-w-md"} />
            ) : f.type === "list" ? (
              <ListField field={f} value={(v as Obj[]) ?? []} onChange={(nv) => set(f.key, nv)} errors={errors} prefix={`${id}.`} />
            ) : (
              <>
                <label className="label" htmlFor={id}>{f.label}</label>
                {f.type === "textarea" ? (
                  <textarea id={id} rows={f.rows ?? 4} className="input py-2" value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} />
                ) : f.type === "number" ? (
                  <input id={id} type="number" step={f.step ?? 1} className="input" value={v === undefined || v === null ? "" : String(v)} onChange={(e) => set(f.key, e.target.value === "" ? undefined : Number(e.target.value))} />
                ) : f.type === "money" ? (
                  <MoneyInput id={id} cents={(v as number) ?? 0} onChange={(c) => set(f.key, c)} />
                ) : f.type === "select" ? (
                  <select id={id} className="input" value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)}>
                    {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : f.type === "multiselect" ? (
                  <div className="flex flex-wrap gap-3">
                    {f.options.map((o) => {
                      const arr = (v as string[]) ?? [];
                      return (
                        <label key={o.value} className="flex items-center gap-2 text-sm">
                          <input type="checkbox" className="accent-[#006bff]" checked={arr.includes(o.value)} onChange={() => set(f.key, arr.includes(o.value) ? arr.filter((x) => x !== o.value) : [...arr, o.value])} />
                          {o.label}
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <input id={id} type={f.type} className="input" value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} />
                )}
              </>
            )}
            {f.hint && <p className="mt-1 text-xs text-muted">{f.hint}</p>}
            {err && <p className="mt-1 text-xs text-danger">{err}</p>}
          </div>
        );
      })}
    </div>
  );
}

function MoneyInput({ id, cents, onChange }: { id: string; cents: number; onChange: (c: number) => void }) {
  const [text, setText] = useState((cents / 100).toFixed(2));
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">$</span>
      <input
        id={id}
        inputMode="decimal"
        className="input pl-7"
        value={text}
        onChange={(e) => {
          const t = e.target.value.replace(/[^0-9.]/g, "");
          setText(t);
          onChange(toCents(t));
        }}
      />
    </div>
  );
}

function ListField({ field, value, onChange, errors, prefix }: { field: Extract<Field, { type: "list" }>; value: Obj[]; onChange: (v: Obj[]) => void; errors: Record<string, string[]>; prefix: string }) {
  const move = (i: number, d: number) => {
    const next = [...value];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    onChange(next);
  };
  return (
    <fieldset className="rounded-xl border border-line p-4">
      <legend className="px-1 text-sm font-bold">{field.label}</legend>
      <ul className="space-y-3">
        {value.map((item, i) => (
          <li key={i} className="rounded-lg bg-surface p-3">
            <div className="mb-2 flex justify-end gap-1">
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="flex h-8 w-8 items-center justify-center rounded hover:bg-white disabled:opacity-30" aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
              <button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="flex h-8 w-8 items-center justify-center rounded hover:bg-white disabled:opacity-30" aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
              <button type="button" onClick={() => onChange(value.filter((_, n) => n !== i))} className="flex h-8 w-8 items-center justify-center rounded text-danger hover:bg-white" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
            </div>
            <FieldsForm fields={field.fields} value={item} onChange={(nv) => onChange(value.map((x, n) => (n === i ? nv : x)))} errors={errors} prefix={`${prefix}${i}.`} />
          </li>
        ))}
      </ul>
      {(!field.max || value.length < field.max) && (
        <button type="button" onClick={() => onChange([...value, { ...field.itemDefault }])} className="btn-outline mt-3 min-h-9 px-3 text-sm">
          <Plus className="h-4 w-4" /> Add
        </button>
      )}
    </fieldset>
  );
}
