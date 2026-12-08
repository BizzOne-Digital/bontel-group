import { describe, expect, it } from "vitest";
import { escapeRegex, formatMoney, safeImage, slugify, toCents, PLACEHOLDER_IMAGE } from "@/utils";
import { mergeHomeSections, mergeSettings, DEFAULT_SETTINGS } from "@/lib/defaults";

describe("money helpers", () => {
  it("parses dollar strings into cents without float error", () => {
    expect(toCents("19.99")).toBe(1999);
    expect(toCents("0.1")).toBe(10);
    expect(toCents("1,234.5")).toBe(123450);
    expect(toCents("")).toBe(0);
    expect(toCents("12.345")).toBe(1234);
  });
  it("formats CAD", () => {
    expect(formatMoney(123456)).toContain("1,234.56");
  });
});

describe("slugify / escapeRegex", () => {
  it("creates URL-safe slugs", () => {
    expect(slugify("Tires & Wheels")).toBe("tires-and-wheels");
    expect(slugify("  Brake Pad — Ceramic!! ")).toBe("brake-pad-ceramic");
  });
  it("escapes regex metacharacters from user search input", () => {
    const rx = new RegExp(escapeRegex("a.b*c(d)"));
    expect(rx.test("a.b*c(d)")).toBe(true);
    expect(rx.test("aXbbbc d")).toBe(false);
  });
});

describe("safeImage", () => {
  it("accepts served uploads and bundled assets", () => {
    expect(safeImage("/api/uploads/products/abc.webp")).toBe("/api/uploads/products/abc.webp");
    expect(safeImage("/images/logo/logo.svg")).toBe("/images/logo/logo.svg");
  });
  it("falls back for legacy local paths and unsafe schemes", () => {
    expect(safeImage("/uploads/old.jpg")).toBe(PLACEHOLDER_IMAGE);
    expect(safeImage("javascript:alert(1)")).toBe(PLACEHOLDER_IMAGE);
    expect(safeImage(undefined)).toBe(PLACEHOLDER_IMAGE);
  });
});

describe("defaults merging", () => {
  it("merges stored settings over defaults per section", () => {
    const s = mergeSettings({ contact: { email: "x@y.ca" } } as never);
    expect(s.contact.email).toBe("x@y.ca");
    expect(s.contact.phone).toBe(DEFAULT_SETTINGS.contact.phone);
    expect(s.hero.headingAccent).toBe("Parts");
  });
  it("keeps every homepage section and respects stored order", () => {
    const sections = mergeHomeSections([{ key: "faq", enabled: false, order: 0, content: {} }]);
    expect(sections).toHaveLength(9);
    expect(sections[0].key).toBe("faq");
    expect(sections[0].enabled).toBe(false);
    expect(sections[0].content.heading).toBe("Frequently Asked Questions");
  });
});
