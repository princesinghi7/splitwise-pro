import { Expense, Settlement, User } from "./db";
import { Balance, computeNetBalances } from "./settleDebts";

/**
 * Given a group's expenses, recorded settlements, and member user records,
 * compute each member's net balance (paid - owed, adjusted for any
 * settlements already marked paid).
 */
export function calculateGroupBalances(
  members: User[],
  expenses: Expense[],
  settlements: Settlement[]
): Balance[] {
  const paid: Record<string, number> = {};
  const owed: Record<string, number> = {};

  for (const m of members) {
    paid[m.id] = 0;
    owed[m.id] = 0;
  }

  for (const expense of expenses) {
    paid[expense.paidBy] = (paid[expense.paidBy] || 0) + expense.amount;
    for (const split of expense.splitAmong) {
      owed[split.userId] = (owed[split.userId] || 0) + split.amount;
    }
  }

  // Already-settled transactions reduce what the payer still owes
  // and reduce what the receiver is still owed.
  for (const s of settlements) {
    // "from" already paid "to" this amount outside the expense ledger,
    // so treat it like the "from" person effectively paid down their debt:
    // increase their "paid" bucket and decrease the receiver's "owed" claim.
    paid[s.from] = (paid[s.from] || 0) + s.amount;
    owed[s.to] = (owed[s.to] || 0) + s.amount;
  }

  return computeNetBalances(
    members.map((m) => ({
      userId: m.id,
      name: m.name,
      paid: paid[m.id] || 0,
      owed: owed[m.id] || 0,
    }))
  );
}
