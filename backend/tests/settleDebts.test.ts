import { describe, expect, it } from "vitest";
import { settleDebts, type Balance } from "../src/domain/settleDebts";

const b = (userId: string, amount: number): Balance => ({ userId, name: userId.toUpperCase(), amount });

function applyAll(balances: Balance[], txs: ReturnType<typeof settleDebts>) {
  const net = new Map(balances.map((x) => [x.userId, x.amount]));
  for (const t of txs) {
    net.set(t.from, (net.get(t.from) ?? 0) + t.amount);
    net.set(t.to, (net.get(t.to) ?? 0) - t.amount);
  }
  return [...net.values()];
}

describe("settleDebts", () => {
  it("returns nothing when everyone is square", () => {
    expect(settleDebts([b("a", 0), b("b", 0)])).toEqual([]);
  });

  it("settles a simple pair with one payment", () => {
    expect(settleDebts([b("a", 500), b("b", -500)])).toEqual([
      { from: "b", fromName: "B", to: "a", toName: "A", amount: 500 },
    ]);
  });

  it("settles the classic 4-person example in 3 payments or fewer", () => {
    const balances = [b("a", 700), b("b", 100), b("c", -300), b("d", -500)];
    const txs = settleDebts(balances);
    expect(txs.length).toBeLessThanOrEqual(3);
    expect(applyAll(balances, txs).every((v) => v === 0)).toBe(true);
  });

  it("uses exact matches first (fewer payments than naive greedy)", () => {
    // naive largest-vs-largest would need 3 payments; exact pairing needs 2
    const balances = [b("a", 600), b("b", 400), b("c", -400), b("d", -600)];
    expect(settleDebts(balances)).toHaveLength(2);
  });

  it("is deterministic", () => {
    const balances = [b("a", 300), b("b", 300), b("c", -200), b("d", -400)];
    expect(settleDebts(balances)).toEqual(settleDebts(balances));
  });

  it("does not mutate its input", () => {
    const balances = [b("a", 100), b("b", -100)];
    const copy = JSON.parse(JSON.stringify(balances));
    settleDebts(balances);
    expect(balances).toEqual(copy);
  });

  it("throws when balances do not net to zero or are not integers", () => {
    expect(() => settleDebts([b("a", 100), b("b", -90)])).toThrow(/net to zero/);
    expect(() => settleDebts([b("a", 10.5), b("b", -10.5)])).toThrow(/integer/);
  });

  it("property: always clears everyone using at most n-1 payments", () => {
    for (let run = 0; run < 400; run++) {
      const n = 2 + Math.floor(Math.random() * 12);
      const vals = Array.from({ length: n - 1 }, () => Math.floor(Math.random() * 20001) - 10000);
      vals.push(-vals.reduce((x, y) => x + y, 0));
      const balances = vals.map((v, i) => b(`u${i}`, v));
      const txs = settleDebts(balances);
      expect(applyAll(balances, txs).every((v) => v === 0)).toBe(true);
      expect(txs.length).toBeLessThanOrEqual(Math.max(0, balances.filter((x) => x.amount !== 0).length - 1));
      expect(txs.every((t) => t.amount > 0 && t.from !== t.to)).toBe(true);
    }
  });
});
