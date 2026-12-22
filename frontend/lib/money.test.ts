import { describe, expect, it } from "vitest";
import { formatMoney, parseMoneyToMinor, parsePercentToBps } from "./money";

describe("parseMoneyToMinor", () => {
  it("parses whole and decimal amounts exactly", () => {
    expect(parseMoneyToMinor("100")).toBe(10000);
    expect(parseMoneyToMinor("12.5")).toBe(1250);
    expect(parseMoneyToMinor("12.05")).toBe(1205);
    expect(parseMoneyToMinor("0.01")).toBe(1);
    expect(parseMoneyToMinor("1,234.50")).toBe(123450);
  });

  it("avoids float rounding traps", () => {
    expect(parseMoneyToMinor("1.15")).toBe(115); // 1.15 * 100 === 114.99999999999999 in JS
    expect(parseMoneyToMinor("0.29")).toBe(29); // 0.29 * 100 === 28.999999999999996
  });

  it("rejects junk", () => {
    for (const bad of ["", "abc", "-5", "1e3", "1.005", "1.", ".5", "1 000", "12abc"]) {
      expect(parseMoneyToMinor(bad)).toBeNull();
    }
  });
});

describe("parsePercentToBps", () => {
  it("parses percentages into basis points", () => {
    expect(parsePercentToBps("33.33")).toBe(3333);
    expect(parsePercentToBps("100")).toBe(10000);
    expect(parsePercentToBps("0")).toBe(0);
  });
  it("rejects invalid values", () => {
    expect(parsePercentToBps("100.01")).toBeNull();
    expect(parsePercentToBps("-1")).toBeNull();
    expect(parsePercentToBps("33.333")).toBeNull();
  });
});

describe("formatMoney", () => {
  it("formats with Indian grouping and sign", () => {
    expect(formatMoney(10000000)).toBe("₹1,00,000.00");
    expect(formatMoney(-30000)).toBe("-₹300.00");
    expect(formatMoney(0)).toBe("₹0.00");
  });
});
