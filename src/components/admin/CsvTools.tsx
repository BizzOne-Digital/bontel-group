"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Download, Upload } from "lucide-react";
import { exportProductsCsv, importProductsCsv } from "@/app/admin/(panel)/products/actions";

export function CsvTools() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<{ row: number; error: string }[]>([]);
  const [pendingText, setPendingText] = useState<string | null>(null);

  const doExport = () =>
    start(async () => {
      const r = await exportProductsCsv();
      if (!r.ok) return void toast.error(r.error);
      const blob = new Blob([r.data!.csv], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `findyourparts-products-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    });

  const validate = (text: string) =>
    start(async () => {
      const r = await importProductsCsv(text, true);
      if (!r.ok) return void toast.error(r.error);
      setErrors(r.data!.errors);
      if (r.data!.errors.length) {
        setPendingText(null);
        toast.error(r.message);
      } else {
        setPendingText(text);
        toast.success(r.message);
      }
    });

  const commit = () =>
    start(async () => {
      if (!pendingText) return;
      const r = await importProductsCsv(pendingText, false);
      if (!r.ok) return void toast.error(r.error);
      toast.success(r.message);
      setPendingText(null);
      router.refresh();
    });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={doExport} disabled={pending} className="btn-outline min-h-10"><Download className="h-4 w-4" /> Export CSV</button>
      <button type="button" onClick={() => input.current?.click()} disabled={pending} className="btn-outline min-h-10"><Upload className="h-4 w-4" /> Import CSV</button>
      {pendingText && <button type="button" onClick={commit} disabled={pending} className="btn-primary min-h-10">Confirm import</button>}
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) validate(await f.text());
        }}
      />
      {errors.length > 0 && (
        <div className="mt-2 max-h-48 w-full overflow-auto rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-danger">
          <p className="mb-1 font-bold">Import blocked — {errors.length} row(s) need fixing:</p>
          <ul className="space-y-0.5">{errors.slice(0, 100).map((e) => <li key={e.row}>Row {e.row}: {e.error}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
