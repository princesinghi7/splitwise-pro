import { describe, expect, it } from "vitest";
import { calculateSplit } from "../src/domain/splitCalculator";

const sum = (rows: { amount: number }[]) => rows.reduce((a, r) => a + r.amount, 0);
const amounts = (rows: { amount: number }[]) => rows.map((r) => r.amount);

describe("equal split", () => {
  it("splits evenly", () => {
    const r = calculateSplit({ splitType: "equal", totalAmount: 900, participantIds: ["a", "b", "c"] });
    expect(amounts(r)).toEqual([300, 300, 300]);
  });

  it("hands leftover paise to the first participants and always sums to the total", () => {
    const r = calculateSplit({ splitType: "equal", totalAmount: 1000, participantIds: ["a", "b", "c"] });
    expect(amounts(r)).toEqual([334, 333, 333]);
    expect(sum(r)).toBe(1000);
  });

  it("rejects duplicates, empty lists and bad totals", () => {
    expect(() => calculateSplit({ splitType: "equal", totalAmount: 100, participantIds: ["a", "a"] })).toThrow(/unique/);
    expect(() => calculateSplit({ splitType: "equal", totalAmount: 100, participantIds: [] })).toThrow(/participant/);
    expect(() => calculateSplit({ splitType: "equal", totalAmount: 10.5, participantIds: ["a"] })).toThrow(/whole/);
    expect(() => calculateSplit({ splitType: "equal", totalAmount: 0, participantIds: ["a"] })).toThrow();
  });
});

describe("custom split", () => {
  it("accepts amounts that sum to the total", () => {
    const r = calculateSplit({ splitType: "custom", totalAmount: 1000, participantIds: ["a", "b"], customAmounts: { a: 700, b: 300 } });
    expect(amounts(r)).toEqual([700, 300]);
  });

  it("rejects wrong sums, negatives, fractions and outsiders", () => {
    const base = { splitType: "custom" as const, participantIds: ["a", "b"] };
    expect(() => calculateSplit({ ...base, totalAmount: 1000, customAmounts: { a: 600, b: 300 } })).toThrow(/add up/);
    expect(() => calculateSplit({ ...base, totalAmount: 100, customAmounts: { a: 150, b: -50 } })).toThrow(/non-negative/);
    expect(() => calculateSplit({ ...base, totalAmount: 100, customAmounts: { a: 100.5, b: -0.5 } })).toThrow();
    expect(() => calculateSplit({ ...base, totalAmount: 100, customAmounts: { a: 100, x: 0 } })).toThrow(/not a participant/);
  });
});

describe("percentage split", () => {
  it("splits by percentage with largest-remainder rounding", () => {
    const r = calculateSplit({ splitType: "percentage", totalAmount: 100, participantIds: ["a", "b", "c"], percentages: { a: 33.33, b: 33.33, c: 33.34 } });
    expect(sum(r)).toBe(100);
    expect(amounts(r)).toEqual([33, 33, 34]);
  });

  it("regression: v1 tolerance bug (33.333% x3 on Rs 1,00,000) is now rejected, never mis-summed", () => {
    expect(() =>
      calculateSplit({ splitType: "percentage", totalAmount: 10_000_000, participantIds: ["a", "b", "c"], percentages: { a: 33.333, b: 33.333, c: 33.333 } })
    ).toThrow();
  });

  it("regression: v1 accepted 50.005% + 50%", () => {
    expect(() => calculateSplit({ splitType: "percentage", totalAmount: 100_000, participantIds: ["a", "b"], percentages: { a: 50.005, b: 50 } })).toThrow();
  });

  it("rejects negatives, >100 and totals other than exactly 100", () => {
    const base = { splitType: "percentage" as const, totalAmount: 1000, participantIds: ["a", "b"] };
    expect(() => calculateSplit({ ...base, percentages: { a: 150, b: -50 } })).toThrow(/between 0 and 100/);
    expect(() => calculateSplit({ ...base, percentages: { a: 60, b: 30 } })).toThrow(/exactly 100/);
  });

  it("always sums to the total for random valid inputs", () => {
    for (let i = 0; i < 500; i++) {
      const n = 1 + Math.floor(Math.random() * 7);
      const ids = Array.from({ length: n }, (_, k) => `u${k}`);
      // random basis points that add up to 10000
      const cuts = Array.from({ length: n - 1 }, () => Math.floor(Math.random() * 10001)).sort((a, b) => a - b);
      const bps = [...cuts, 10000].map((c, k) => c - (k === 0 ? 0 : [...cuts, 10000][k - 1]));
      const percentages = Object.fromEntries(ids.map((id, k) => [id, bps[k] / 100]));
      const total = 1 + Math.floor(Math.random() * 1_000_000_000);
      const r = calculateSplit({ splitType: "percentage", totalAmount: total, participantIds: ids, percentages });
      expect(sum(r)).toBe(total);
      expect(r.every((x) => Number.isInteger(x.amount) && x.amount >= 0)).toBe(true);
    }
  });
});
