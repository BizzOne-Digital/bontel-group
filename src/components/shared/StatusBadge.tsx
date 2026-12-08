/** Coloured status pill for order and payment statuses (used in the admin portal). */
export const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  paid: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-700",
  refunded: "bg-slate-200 text-slate-700",
  partially_refunded: "bg-slate-200 text-slate-700",
  unfulfilled: "bg-slate-100 text-slate-700",
  processing: "bg-blue-100 text-blue-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-700",
};

export function StatusBadge({ value }: { value: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${STATUS_STYLES[value] ?? "bg-slate-100"}`}>{value.replace("_", " ")}</span>;
}
