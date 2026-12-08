"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { AlertTriangle, Loader2, Lock } from "lucide-react";
import { useCart } from "@/store/cart";
import { useHydrated } from "@/hooks/useHydrated";
import { getQuote, startCheckout } from "@/app/(storefront)/checkout/actions";
import type { Quote } from "@/services/orders";
import { SmartImage } from "@/components/shared/SmartImage";
import { formatMoney } from "@/utils";

const addr = z.object({
  fullName: z.string().trim().min(2, "Required"),
  phone: z.string().optional(),
  line1: z.string().trim().min(3, "Required"),
  line2: z.string().optional(),
  city: z.string().trim().min(2, "Required"),
  province: z.string().trim().min(2, "Required"),
  postalCode: z.string().trim().min(3, "Required"),
  country: z.string(),
});
const formSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  name: z.string().trim().min(2, "Required"),
  phone: z.string().optional(),
  shipping: addr,
  billingSameAsShipping: z.boolean(),
  billing: addr.partial().optional(),
});
type FormValues = z.infer<typeof formSchema>;

const PROVINCES = ["AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT"];

export function CheckoutForm({ defaultEmail, defaultName, testMode }: { defaultEmail?: string; defaultName?: string; testMode: boolean }) {
  const hydrated = useHydrated();
  const items = useCart((s) => s.items);
  const replace = useCart((s) => s.replace);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [shippingId, setShippingId] = useState<string>();
  const [loadingQuote, setLoadingQuote] = useState(true);
  const [pending, start] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: defaultEmail ?? "",
      name: defaultName ?? "",
      billingSameAsShipping: true,
      shipping: { country: "CA", province: "ON" } as FormValues["shipping"],
    },
  });
  const sameBilling = useWatch({ control, name: "billingSameAsShipping" });

  const refreshQuote = useCallback(
    async (method?: string) => {
      const res = await getQuote(
        useCart.getState().items.map((i) => ({ productId: i.productId, quantity: i.quantity, priceCents: i.priceCents })),
        method
      );
      setLoadingQuote(false);
      if (!res.ok) return setServerError(res.error);
      const q = res.data!;
      setQuote(q);
      if (q.issues.length) {
        // Sync the local cart with server-validated prices and stock.
        replace(
          q.lines.map((l) => ({
            productId: l.productId,
            slug: l.slug,
            name: l.name,
            image: l.image,
            priceCents: l.unitPriceCents,
            condition: l.condition,
            quantity: l.quantity,
            maxQuantity: l.available,
          }))
        );
      }
    },
    [replace]
  );

  useEffect(() => {
    if (!hydrated) return;
    // Deferred (and debounced) so state updates happen outside the effect body.
    const t = setTimeout(() => void refreshQuote(shippingId), 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, shippingId, items.length]);

  const onSubmit = (values: FormValues) => {
    setServerError(null);
    start(async () => {
      const res = await startCheckout({
        ...values,
        billing: values.billingSameAsShipping ? undefined : values.billing,
        shippingMethod: shippingId ?? quote?.shippingMethod?.id ?? "",
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      if (!res.ok) {
        setServerError(res.error);
        toast.error(res.error);
        void refreshQuote(shippingId);
        return;
      }
      window.location.assign(res.data!.url);
    });
  };

  if (!hydrated) return <div className="skeleton h-96 w-full rounded-2xl" />;
  if (!items.length) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-10 text-center">
        <h2 className="text-2xl font-extrabold">Your cart is empty</h2>
        <Link href="/shop" className="btn-primary mt-6">Continue Shopping</Link>
      </div>
    );
  }

  const err = (path: string) => {
    const parts = path.split(".");
    let cur: unknown = errors;
    for (const p of parts) cur = (cur as Record<string, unknown> | undefined)?.[p];
    return (cur as { message?: string } | undefined)?.message;
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-8 lg:grid-cols-[1.5fr_1fr]" noValidate>
      <div className="space-y-6">
        {testMode && (
          <p className="rounded-xl border border-warning/40 bg-amber-50 p-4 text-sm">
            <strong>Test mode:</strong> payments are processed in Stripe test mode. No real charges will be made.
          </p>
        )}
        <Section title="Contact Information">
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Email" error={err("email")}><input type="email" autoComplete="email" className="input" {...register("email")} /></F>
            <F label="Full name" error={err("name")}><input autoComplete="name" className="input" {...register("name")} /></F>
            <F label="Phone (optional)"><input type="tel" autoComplete="tel" className="input" {...register("phone")} /></F>
          </div>
        </Section>
        <Section title="Shipping Address">
          <AddressFields prefix="shipping" register={register} err={err} />
        </Section>
        <Section title="Billing Address">
          <label className="flex min-h-11 items-center gap-3 text-[15px]">
            <input type="checkbox" className="h-4 w-4 accent-[#006bff]" {...register("billingSameAsShipping")} />
            Same as shipping address
          </label>
          {!sameBilling && <div className="mt-4"><AddressFields prefix="billing" register={register} err={err} /></div>}
        </Section>
        {quote && quote.shippingMethods.length > 0 && (
          <Section title="Shipping Method">
            <div className="space-y-2">
              {quote.shippingMethods.map((m) => (
                <label key={m.id} className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl border border-line px-4 has-[:checked]:border-brand has-[:checked]:bg-brand/5">
                  <span className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shippingMethod"
                      value={m.id}
                      checked={(shippingId ?? quote.shippingMethod?.id) === m.id}
                      onChange={() => {
                        setLoadingQuote(true);
                        setShippingId(m.id);
                      }}
                      className="h-4 w-4 accent-[#006bff]"
                    />
                    <span className="font-semibold">{m.label}</span>
                  </span>
                  <span className="font-semibold">{m.priceCents ? formatMoney(m.priceCents) : "Free"}</span>
                </label>
              ))}
            </div>
          </Section>
        )}
      </div>

      <aside className="card h-fit p-6 lg:sticky lg:top-28">
        <h2 className="text-xl font-extrabold">Order Summary</h2>
        {quote?.issues.map((i, n) => (
          <p key={n} className="mt-3 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm"><AlertTriangle className="h-4 w-4 shrink-0 text-warning" />{i.message}</p>
        ))}
        <ul className="mt-4 divide-y divide-line">
          {(quote?.lines ?? []).map((l) => (
            <li key={l.productId} className="flex gap-3 py-3">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                <SmartImage src={l.image} alt="" fill sizes="56px" className="object-contain p-1" />
              </span>
              <span className="min-w-0 flex-1 text-sm">
                <span className="line-clamp-2 font-semibold">{l.name}</span>
                <span className="text-muted">Qty {l.quantity} × {formatMoney(l.unitPriceCents)}</span>
              </span>
              <span className="text-sm font-bold">{formatMoney(l.lineTotalCents)}</span>
            </li>
          ))}
        </ul>
        {loadingQuote && !quote ? (
          <div className="skeleton mt-4 h-24 w-full" />
        ) : quote ? (
          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-[15px]">
            <Row label="Subtotal" value={formatMoney(quote.subtotalCents)} />
            <Row label={quote.shippingMethod?.label ?? "Shipping"} value={quote.shippingCents ? formatMoney(quote.shippingCents) : "Free"} />
            <Row label={quote.taxLabel || "Tax"} value={formatMoney(quote.taxCents)} />
            <div className="flex justify-between border-t border-line pt-3 text-lg">
              <dt className="font-bold">Total ({quote.currency})</dt>
              <dd className="font-heading font-extrabold">{formatMoney(quote.totalCents, quote.currency)}</dd>
            </div>
          </dl>
        ) : null}
        {serverError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-danger">{serverError}</p>}
        <button type="submit" disabled={pending || loadingQuote || !quote?.lines.length} className="btn-primary mt-6 min-h-12 w-full">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
          {pending ? "Redirecting to secure payment…" : "Continue to Secure Payment"}
        </button>
        <p className="mt-3 text-center text-xs text-muted">Payment is processed securely by Stripe. We never store your card details.</p>
      </aside>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="card p-6">
      <legend className="sr-only">{title}</legend>
      <h2 className="mb-4 text-lg font-extrabold">{title}</h2>
      {children}
    </fieldset>
  );
}

function F({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {error && <span className="mt-1 block text-sm text-danger" role="alert">{error}</span>}
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

function AddressFields({
  prefix,
  register,
  err,
}: {
  prefix: "shipping" | "billing";
  register: ReturnType<typeof useForm<FormValues>>["register"];
  err: (p: string) => string | undefined;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <F label="Full name" error={err(`${prefix}.fullName`)}><input autoComplete="name" className="input" {...register(`${prefix}.fullName`)} /></F>
      <F label="Phone (optional)"><input type="tel" className="input" {...register(`${prefix}.phone`)} /></F>
      <div className="sm:col-span-2"><F label="Address line 1" error={err(`${prefix}.line1`)}><input autoComplete="address-line1" className="input" {...register(`${prefix}.line1`)} /></F></div>
      <div className="sm:col-span-2"><F label="Address line 2 (optional)"><input autoComplete="address-line2" className="input" {...register(`${prefix}.line2`)} /></F></div>
      <F label="City" error={err(`${prefix}.city`)}><input autoComplete="address-level2" className="input" {...register(`${prefix}.city`)} /></F>
      <F label="Province" error={err(`${prefix}.province`)}>
        <select className="input" {...register(`${prefix}.province`)} defaultValue="ON">
          {PROVINCES.map((p) => <option key={p}>{p}</option>)}
        </select>
      </F>
      <F label="Postal code" error={err(`${prefix}.postalCode`)}><input autoComplete="postal-code" className="input uppercase" {...register(`${prefix}.postalCode`)} /></F>
      <F label="Country"><select className="input" {...register(`${prefix}.country`)} defaultValue="CA"><option value="CA">Canada</option></select></F>
    </div>
  );
}
