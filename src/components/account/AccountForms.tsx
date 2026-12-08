"use client";

import { useActionState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addAddress, removeAddress, updateProfile } from "@/app/(storefront)/account/actions";
import type { ActionResult } from "@/types";
import { Input } from "./AuthForms";

function Status({ state }: { state: ActionResult | null }) {
  if (!state) return null;
  return state.ok ? (
    <p role="status" className="text-sm text-success">{state.message}</p>
  ) : (
    <p role="alert" className="text-sm text-danger">{state.error}</p>
  );
}

export function ProfileForm({ name, phone }: { name: string; phone?: string }) {
  const [state, action, pending] = useActionState(updateProfile, null);
  const e = state && !state.ok ? state.fieldErrors ?? {} : {};
  return (
    <form action={action} className="space-y-4">
      <Input name="name" label="Full name" defaultValue={name} errors={e.name} autoComplete="name" />
      <Input name="phone" label="Phone" defaultValue={phone} errors={e.phone} autoComplete="tel" />
      <Status state={state} />
      <button className="btn-primary" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Save</button>
    </form>
  );
}

export function AddressForm() {
  const [state, action, pending] = useActionState(addAddress, null);
  const e = state && !state.ok ? state.fieldErrors ?? {} : {};
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Input name="fullName" label="Full name" errors={e.fullName} />
      <Input name="phone" label="Phone" errors={e.phone} />
      <div className="sm:col-span-2"><Input name="line1" label="Address line 1" errors={e.line1} /></div>
      <div className="sm:col-span-2"><Input name="line2" label="Address line 2" /></div>
      <Input name="city" label="City" errors={e.city} />
      <Input name="province" label="Province" errors={e.province} />
      <Input name="postalCode" label="Postal code" errors={e.postalCode} />
      <input type="hidden" name="country" value="CA" />
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="isDefault" value="true" className="accent-[#006bff]" /> Set as default</label>
      <div className="sm:col-span-2"><Status state={state} /></div>
      <button className="btn-primary sm:col-span-2 sm:w-fit" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Add Address</button>
    </form>
  );
}

export function RemoveAddressButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => {
        const r = await removeAddress(id);
        if (r.ok) toast.success("Address removed");
        else toast.error(r.error);
      })}
      className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-red-50 hover:text-danger"
      aria-label="Remove address"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
