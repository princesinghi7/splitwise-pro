import { describe, expect, it } from "vitest";
import { calculateGroupBalances } from "../src/domain/balances";
import type { Expense, Settlement } from "../src/types";

const members = [{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "c", name: "C" }];
const expense = (paidBy: string, amount: number, split: Record<string, number>): Expense => ({
  id: Math.random().toString(), groupId: "g", paidBy, amount, description: "x", splitType: "custom",
  splitAmong: Object.entries(split).map(([userId, amt]) => ({ userId, amount: amt })), createdAt: "",
});
const settlement = (from: string, to: string, amount: number): Settlement => ({ id: "s", groupId: "g", from, to, amount, settledAt: "" });
const net = (rows: { userId: string; amount: number }[]) => Object.fromEntries(rows.map((r) => [r.userId, r.amount]));

describe("calculateGroupBalances", () => {
  it("credits the payer and debits the participants", () => {
    const r = calculateGroupBalances(members, [expense("a", 900, { a: 300, b: 300, c: 300 })], []);
    expect(net(r)).toEqual({ a: 600, b: -300, c: -300 });
  });

  it("applies recorded payments in the right direction", () => {
    const r = calculateGroupBalances(members, [expense("a", 900, { a: 300, b: 300, c: 300 })], [settlement("b", "a", 300)]);
    expect(net(r)).toEqual({ a: 300, b: 0, c: -300 });
  });

  it("always sums to zero, even with an unknown id", () => {
    const r = calculateGroupBalances(members, [expense("ghost", 500, { a: 250, b: 250 })], []);
    expect(r.reduce((x, y) => x + y.amount, 0)).toBe(0);
  });
});
