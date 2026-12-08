import { describe, expect, it } from "vitest";
import { parseCsv, parseCsvRows, toCsv } from "@/utils/csv";

describe("CSV", () => {
  it("parses quoted fields, escaped quotes, commas and newlines", () => {
    const rows = parseCsvRows('a,b,c\r\n1,"hello, world","say ""hi"""\n2,"multi\nline",x');
    expect(rows).toEqual([
      ["a", "b", "c"],
      ["1", "hello, world", 'say "hi"'],
      ["2", "multi\nline", "x"],
    ]);
  });
  it("maps header rows to objects and strips BOM", () => {
    expect(parseCsv("\uFEFFsku,name\nA1, Rotor \n")).toEqual([{ sku: "A1", name: "Rotor" }]);
  });
  it("round-trips through toCsv and neutralizes formula injection", () => {
    const csv = toCsv(["sku", "name"], [{ sku: "A1", name: '=HYPERLINK("x")' }, { sku: "B,2", name: "ok" }]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(parseCsv(csv)[1]).toEqual({ sku: "B,2", name: "ok" });
  });
});
