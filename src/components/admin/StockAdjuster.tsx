"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { adjustStock } from "@/app/admin/(panel)/products/actions";

export function StockAdjuster({ id, stock, compact = false }: { id: string; stock: number; compact?: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"add" | "set">("add");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number.parseInt(amount, 10);
    if (!Number.isFinite(n)) return toast.error("Enter a number");
    start(async () => {
      const r = await adjustStock(id, mode, n, reason || "manual adjustment");
      if (r.ok) {
        toast.success(r.message);
        setAmount("");
        setReason("");
        router.refresh();
      } else toast.error(r.error);
    });
  };
  return (
    <form onSubmit={submit} className={compact ? "flex gap-1.5" : "flex flex-wrap items-end gap-2 rounded-2xl border border-line bg-white p-4"}>
      {!compact && <p className="mr-2 text-sm"><span className="text-muted">Current stock</span> <strong className="text-lg">{stock}</strong></p>}
      <select aria-label="Adjustment type" value={mode} onChange={(e) => setMode(e.target.value as "add" | "set")} className="input min-h-9 w-auto">
        <option value="add">Add / remove (±)</option>
        <option value="set">Set exact</option>
      </select>
      <input aria-label="Amount" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9-]/g, ""))} placeholder={mode === "add" ? "+5 / -2" : "Qty"} className="input min-h-9 w-24" />
      {!compact && <input aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" className="input min-h-9 w-56" />}
      <button disabled={pending} className="btn-dark min-h-9 px-4 text-sm">Update</button>
    </form>
  );
}
