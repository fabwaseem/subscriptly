import { describe, expect, it } from "vitest";
import { parseCsv, parseCsvWithHeaders, stringifyCsv } from "@/lib/csv";
import {
  autoGuessMapping,
  mapCsvRows,
  sanitizeMappedRow,
  validateImportRows,
} from "@/lib/services/import-export";

describe("parseCsv", () => {
  it("parses plain rows", () => {
    expect(parseCsv("a,b,c\n1,2,3")).toEqual([
      ["a", "b", "c"],
      ["1", "2", "3"],
    ]);
  });

  it("handles quoted fields containing commas", () => {
    expect(parseCsv('name,notes\n"Netflix, Inc.","hello, world"')).toEqual([
      ["name", "notes"],
      ["Netflix, Inc.", "hello, world"],
    ]);
  });

  it("handles escaped quotes inside quoted fields", () => {
    expect(parseCsv('name\n"Say ""hi"""')).toEqual([["name"], ['Say "hi"']]);
  });

  it("handles CRLF line endings", () => {
    expect(parseCsv("a,b\r\n1,2\r\n3,4\r\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
      ["3", "4"],
    ]);
  });

  it("skips empty lines", () => {
    expect(parseCsv("a,b\n\n1,2\n\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("handles embedded newlines inside quotes", () => {
    expect(parseCsv('name,notes\nNetflix,"line1\nline2"')).toEqual([
      ["name", "notes"],
      ["Netflix", "line1\nline2"],
    ]);
  });

  it("round-trips through stringifyCsv", () => {
    const rows = [
      ["name", "notes"],
      ["A, B", 'say "hi"'],
      ["plain", "x"],
    ];
    expect(parseCsv(stringifyCsv(rows))).toEqual(rows);
  });
});

describe("parseCsvWithHeaders", () => {
  it("maps cells to header names", () => {
    const { headers, rows } = parseCsvWithHeaders("name,amount\nNetflix,15.99");
    expect(headers).toEqual(["name", "amount"]);
    expect(rows).toEqual([{ name: "Netflix", amount: "15.99" }]);
  });
});

describe("autoGuessMapping + mapCsvRows", () => {
  it("guesses common headers", () => {
    const mapping = autoGuessMapping(["Name", "Price", "Next Billing Date", "userId"]);
    expect(mapping["Name"]).toBe("name");
    expect(mapping["Price"]).toBe("amount");
    expect(mapping["Next Billing Date"]).toBe("billingAnchor");
    expect(mapping["userId"]).toBeNull();
  });

  it("mapped rows never carry a userId field", () => {
    const headers = ["name", "amount", "userId"];
    const mapping = autoGuessMapping(headers);
    const rows = mapCsvRows(headers, [["Netflix", "9.99", "someone-else"]], mapping);
    expect(rows[0]).not.toHaveProperty("userId");
    expect(rows[0].name).toBe("Netflix");
  });
});

describe("validateImportRows", () => {
  const base = {
    name: "Netflix",
    amount: "15.99",
    currency: "USD",
    billingAnchor: "2026-11-01",
  };

  it("accepts a valid row and parses money to minor units", () => {
    const [row] = validateImportRows([base], []);
    expect(row.errors).toEqual([]);
    expect(row.data?.amountMinor).toBe(1599);
    expect(row.data?.intervalUnit).toBe("MONTH");
    expect(row.data?.status).toBe("ACTIVE");
    expect(row.isDuplicate).toBe(false);
  });

  it("reports a bad amount as a per-row error", () => {
    const [row] = validateImportRows([{ ...base, amount: "not-a-price" }], []);
    expect(row.data).toBeNull();
    expect(row.errors.join(" ")).toMatch(/amount/i);
  });

  it("reports a bad date as a per-row error", () => {
    const [row] = validateImportRows([{ ...base, billingAnchor: "32/13/2026" }], []);
    expect(row.data).toBeNull();
    expect(row.errors.join(" ")).toMatch(/billing date/i);
  });

  it("reports a missing name as a per-row error", () => {
    const [row] = validateImportRows([{ ...base, name: "  " }], []);
    expect(row.data).toBeNull();
    expect(row.errors.join(" ")).toMatch(/name/i);
  });

  it("reports a missing billing date", () => {
    const [row] = validateImportRows([{ name: "X", amount: "1.00" }], []);
    expect(row.errors.join(" ")).toMatch(/billing date/i);
  });

  it("flags duplicates by name + amount + currency against existing subs", () => {
    const [row] = validateImportRows([base], [
      { name: "netflix", amountMinor: 1599, currency: "USD" },
    ]);
    expect(row.isDuplicate).toBe(true);
    expect(row.errors).toEqual([]);
  });

  it("does not flag a different amount as a duplicate", () => {
    const [row] = validateImportRows([{ ...base, amount: "16.99" }], [
      { name: "Netflix", amountMinor: 1599, currency: "USD" },
    ]);
    expect(row.isDuplicate).toBe(false);
  });

  it("flags the second occurrence of the same row inside the file", () => {
    const rows = validateImportRows([base, { ...base }], []);
    expect(rows[0].isDuplicate).toBe(false);
    expect(rows[1].isDuplicate).toBe(true);
  });

  it("sanitizes away an injected userId before validation", () => {
    const sanitized = sanitizeMappedRow({ ...base, userId: "victim-id" });
    expect(sanitized).not.toHaveProperty("userId");
    const [row] = validateImportRows([{ ...base, userId: "victim-id" }], []);
    expect(row.raw).not.toHaveProperty("userId");
    expect(row.data).not.toHaveProperty("userId");
  });

  it("parses tags separated by semicolons", () => {
    const [row] = validateImportRows([{ ...base, tags: "video; family ;" }], []);
    expect(row.data?.tags).toEqual(["video", "family"]);
  });
});
