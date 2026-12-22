import { MaxHeap } from "./heap";

export interface Balance {
  userId: string;
  name: string;
  /** Net position in minor units: > 0 is owed money, < 0 owes money. */
  amount: number;
}

export interface Transaction {
  from: string;
  fromName: string;
  to: string;
  toName: string;
  amount: number;
}

export class SettlementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SettlementError";
  }
}

interface Entry {
  userId: string;
  name: string;
  amount: number; // always positive here
}

/** Larger amount first; ties broken by user id so the output is deterministic. */
const byPriority = (a: Entry, b: Entry): number =>
  a.amount - b.amount || (a.userId < b.userId ? 1 : a.userId > b.userId ? -1 : 0);

/**
 * Turns net balances into a short list of payments that settles everybody.
 *
 *  1. Pairs a debtor and creditor with exactly equal amounts (one payment clears both).
 *  2. Repeatedly matches the largest creditor with the largest debtor using two
 *     heaps, so every payment fully clears at least one person: O(n log n) and
 *     at most (n - 1) payments.
 *
 * Finding the true minimum is NP-hard; this is the standard fast heuristic and
 * is optimal whenever the group splits into independent exact pairs.
 */
export function settleDebts(balances: Balance[]): Transaction[] {
  let sum = 0;
  for (const b of balances) {
    if (!Number.isSafeInteger(b.amount)) {
      throw new SettlementError(`balance for ${b.userId} is not an integer`);
    }
    sum += b.amount;
  }
  if (sum !== 0) throw new SettlementError(`balances do not net to zero (off by ${sum})`);

  const creditors: Entry[] = [];
  const debtors: Entry[] = [];
  for (const b of balances) {
    if (b.amount > 0) creditors.push({ userId: b.userId, name: b.name, amount: b.amount });
    else if (b.amount < 0) debtors.push({ userId: b.userId, name: b.name, amount: -b.amount });
  }

  const transactions: Transaction[] = [];
  const pay = (from: Entry, to: Entry, amount: number) =>
    transactions.push({ from: from.userId, fromName: from.name, to: to.userId, toName: to.name, amount });

  // Pass 1: exact matches.
  const debtorsByAmount = new Map<number, Entry[]>();
  for (const d of debtors) {
    const list = debtorsByAmount.get(d.amount);
    if (list) list.push(d);
    else debtorsByAmount.set(d.amount, [d]);
  }
  const unmatchedCreditors: Entry[] = [];
  for (const c of creditors) {
    const match = debtorsByAmount.get(c.amount)?.shift();
    if (match) pay(match, c, c.amount);
    else unmatchedCreditors.push(c);
  }
  const unmatchedDebtors = [...debtorsByAmount.values()].flat();

  // Pass 2: greedy largest-vs-largest.
  const creditorHeap = new MaxHeap<Entry>(byPriority);
  const debtorHeap = new MaxHeap<Entry>(byPriority);
  unmatchedCreditors.forEach((c) => creditorHeap.push(c));
  unmatchedDebtors.forEach((d) => debtorHeap.push(d));

  while (creditorHeap.size > 0 && debtorHeap.size > 0) {
    const creditor = creditorHeap.pop() as Entry;
    const debtor = debtorHeap.pop() as Entry;
    const amount = Math.min(creditor.amount, debtor.amount);
    pay(debtor, creditor, amount);
    creditor.amount -= amount;
    debtor.amount -= amount;
    if (creditor.amount > 0) creditorHeap.push(creditor);
    if (debtor.amount > 0) debtorHeap.push(debtor);
  }

  return transactions;
}
