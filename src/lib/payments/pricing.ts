/** Pure, integer-cents pricing math (unit tested). No floating-point currency values. */

export interface PricedLine {
  unitPriceCents: number;
  quantity: number;
}

export interface ShippingMethod {
  id: string;
  label: string;
  priceCents: number;
  freeOverCents?: number;
}

export interface Totals {
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
}

/** Tax applies to items + shipping (as with Canadian HST). Rounded half-up to the nearest cent. */
export function computeTotals(lines: PricedLine[], shipping: ShippingMethod | undefined, taxRatePercent: number): Totals {
  for (const l of lines) {
    if (!Number.isInteger(l.unitPriceCents) || l.unitPriceCents < 0) throw new Error("Invalid unit price");
    if (!Number.isInteger(l.quantity) || l.quantity < 1) throw new Error("Invalid quantity");
  }
  const subtotalCents = lines.reduce((s, l) => s + l.unitPriceCents * l.quantity, 0);
  let shippingCents = shipping?.priceCents ?? 0;
  if (shipping?.freeOverCents && subtotalCents >= shipping.freeOverCents) shippingCents = 0;
  const rate = Math.max(0, Math.min(100, taxRatePercent || 0));
  // Work in basis points of a percent to stay in integers: rate 13 -> 1300 / 10000.
  const taxCents = Math.round(((subtotalCents + shippingCents) * Math.round(rate * 100)) / 10000);
  return { subtotalCents, shippingCents, taxCents, totalCents: subtotalCents + shippingCents + taxCents };
}

export function formatOrderNumber(seq: number) {
  return `FYP-${String(100000 + seq)}`;
}
