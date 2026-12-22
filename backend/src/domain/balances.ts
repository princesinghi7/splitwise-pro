import type { Expense, Settlement } from "../types";
import type { Balance } from "./settleDebts";

export interface MemberRef {
  id: string;
  name: string;
}

/**
 * Net position per member: money they paid out minus their share of expenses,
 * adjusted by payments already recorded between members. The balances of a
 * group always add up to exactly zero.
 */
export function calculateGroupBalances(
  members: MemberRef[],
  expenses: Expense[],
  settlements: Settlement[]
): Balance[] {
  const names = new Map<string, string>(members.map((m) => [m.id, m.name]));
  const net = new Map<string, number>(members.map((m) => [m.id, 0]));

  const add = (userId: string, delta: number) => {
    if (!net.has(userId)) {
      net.set(userId, 0); // defensive: id referenced but not (or no longer) a member
      names.set(userId, "Unknown member");
    }
    net.set(userId, (net.get(userId) as number) + delta);
  };

  for (const expense of expenses) {
    add(expense.paidBy, expense.amount);
    for (const split of expense.splitAmong) add(split.userId, -split.amount);
  }
  for (const s of settlements) {
    add(s.from, s.amount); // the payer has cleared part of their debt
    add(s.to, -s.amount); // the receiver is owed less
  }

  return [...net.entries()].map(([userId, amount]) => ({
    userId,
    name: names.get(userId) as string,
    amount,
  }));
}
