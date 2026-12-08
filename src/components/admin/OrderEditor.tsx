"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import { syncOrderWithStripe, updateOrder } from "@/app/admin/(panel)/orders/actions";
import { Panel } from "./ui";

export function OrderEditor({
  id,
  fulfillmentStatus,
  trackingNumber,
  trackingCarrier,
  internalNotes,
  hasStripe,
}: {
  id: string;
  fulfillmentStatus: string;
  trackingNumber?: string;
  trackingCarrier?: string;
  internalNotes?: string;
  hasStripe: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [form, setForm] = useState({
    fulfillmentStatus,
    trackingNumber: trackingNumber ?? "",
    trackingCarrier: trackingCarrier ?? "",
    internalNotes: internalNotes ?? "",
    notifyCustomer: false,
  });
  const save = () =>
    start(async () => {
      const r = await updateOrder(id, form);
      if (r.ok) { toast.success(r.message); router.refresh(); } else toast.error(r.error);
    });
  const sync = () =>
    start(async () => {
      const r = await syncOrderWithStripe(id);
      if (r.ok) { toast.success(r.message); router.refresh(); } else toast.error(r.error);
    });

  return (
    <Panel title="Fulfillment">
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="fs">Fulfillment status</label>
          <select id="fs" className="input" value={form.fulfillmentStatus} onChange={(e) => setForm({ ...form, fulfillmentStatus: e.target.value })}>
            {["unfulfilled", "processing", "shipped", "delivered", "cancelled"].map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="tc">Carrier</label><input id="tc" className="input" value={form.trackingCarrier} onChange={(e) => setForm({ ...form, trackingCarrier: e.target.value })} /></div>
          <div><label className="label" htmlFor="tn">Tracking number</label><input id="tn" className="input" value={form.trackingNumber} onChange={(e) => setForm({ ...form, trackingNumber: e.target.value })} /></div>
        </div>
        <div><label className="label" htmlFor="in">Internal notes (staff only)</label><textarea id="in" rows={4} className="input py-2" value={form.internalNotes} onChange={(e) => setForm({ ...form, internalNotes: e.target.value })} /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.notifyCustomer} onChange={(e) => setForm({ ...form, notifyCustomer: e.target.checked })} className="accent-[#006bff]" /> Email the customer about this update</label>
        <div className="flex flex-wrap gap-2">
          <button disabled={pending} onClick={save} className="btn-primary">Save changes</button>
          {hasStripe && <button disabled={pending} onClick={sync} className="btn-outline"><RefreshCw className="h-4 w-4" /> Sync payment with Stripe</button>}
        </div>
        <p className="text-xs text-muted">Payment status cannot be edited manually. It updates automatically from verified Stripe events. Issue refunds in the Stripe dashboard — they sync back here.</p>
      </div>
    </Panel>
  );
}
