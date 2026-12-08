import { describe, expect, it } from "vitest";
import { computeTotals, formatOrderNumber } from "@/lib/payments/pricing";

describe("computeTotals", () => {
  const ship = { id: "standard", label: "Standard", priceCents: 1500 };

  it("sums integer cents and applies tax to items + shipping", () => {
    const t = computeTotals([{ unitPriceCents: 1999, quantity: 2 }, { unitPriceCents: 501, quantity: 1 }], ship, 13);
    expect(t.subtotalCents).toBe(4499);
    expect(t.shippingCents).toBe(1500);
    expect(t.taxCents).toBe(Math.round((4499 + 1500) * 0.13)); // 780
    expect(t.totalCents).toBe(4499 + 1500 + 780);
  });

  it("avoids floating point drift (0.1 + 0.2 style values)", () => {
    const t = computeTotals([{ unitPriceCents: 10, quantity: 1 }, { unitPriceCents: 20, quantity: 1 }], undefined, 0);
    expect(t.totalCents).toBe(30);
  });

  it("supports fractional tax rates like 14.975%", () => {
    const t = computeTotals([{ unitPriceCents: 10000, quantity: 1 }], undefined, 14.975);
    expect(t.taxCents).toBe(1498);
  });

  it("applies free shipping thresholds", () => {
    const t = computeTotals([{ unitPriceCents: 20000, quantity: 1 }], { ...ship, freeOverCents: 15000 }, 0);
    expect(t.shippingCents).toBe(0);
  });

  it("rejects invalid prices and quantities", () => {
    expect(() => computeTotals([{ unitPriceCents: 1.5, quantity: 1 }], undefined, 13)).toThrow();
    expect(() => computeTotals([{ unitPriceCents: 100, quantity: 0 }], undefined, 13)).toThrow();
    expect(() => computeTotals([{ unitPriceCents: -1, quantity: 1 }], undefined, 13)).toThrow();
  });

  it("formats order numbers", () => {
    expect(formatOrderNumber(1)).toBe("FYP-100001");
  });
});
