/**
 * Cash Flow Minimization — greedy debt settlement algorithm.
 *
 * Given each member's net balance (positive = they're owed money,
 * negative = they owe money), produces the smallest-in-practice list
 * of transactions that zeroes everyone out.
 *
 * All amounts are integers (paise / cents) to avoid floating point
 * rounding bugs — never pass in rupees/dollars as floats.
 *
 * Approach: at every step, match the person owed the MOST against the
 * person who owes the MOST, settle the smaller of the two amounts, and
 * repeat. This is a well-known greedy heuristic. It is NOT guaranteed
 * to produce the mathematically absolute minimum number of transactions
 * (that variant of the problem is NP-hard in general — it reduces to
 * subset-sum-style partitioning), but it performs very close to optimal
 * in practice and runs in O(n log n) using a max-heap (O(n^2) with a
 * naive linear scan, which is what this implementation uses for
 * clarity — see NOTES.md for the heap-based follow-up).
 */

export interface Balance {
  userId: string;
  name: string;
  amount: number; // integer minor units. positive = creditor, negative = debtor
}

export interface Transaction {
  from: string; // userId of the person paying
  fromName: string;
  to: string; // userId of the person receiving
  toName: string;
  amount: number; // integer minor units
}

/**
 * Settle a set of net balances into a minimal-ish list of transactions.
 * Pure function: no I/O, no side effects. Input balances are not mutated.
 */
export function settleDebts(balances: Balance[]): Transaction[] {
  // Defensive copy — never mutate caller's data.
  const working = balances
    .map((b) => ({ ...b }))
    .filter((b) => b.amount !== 0);

  const transactions: Transaction[] = [];

  // Sanity check: balances should net to (approximately) zero.
  const sum = working.reduce((acc, b) => acc + b.amount, 0);
  if (Math.abs(sum) > working.length) {
    // allow up to 1 minor unit of rounding drift per member
    throw new Error(
      `settleDebts: balances do not net to zero (sum=${sum}). Check expense split math.`
    );
  }

  while (working.length > 0) {
    // Find max creditor (highest positive) and max debtor (lowest negative)
    let creditorIdx = -1;
    let debtorIdx = -1;
    for (let i = 0; i < working.length; i++) {
      if (creditorIdx === -1 || working[i].amount > working[creditorIdx].amount) {
        creditorIdx = i;
      }
      if (debtorIdx === -1 || working[i].amount < working[debtorIdx].amount) {
        debtorIdx = i;
      }
    }

    const creditor = working[creditorIdx];
    const debtor = working[debtorIdx];

    // If the largest magnitude balance left is ~0, we're done (rounding dust).
    if (creditor.amount <= 0 || debtor.amount >= 0) break;

    const settleAmount = Math.min(creditor.amount, -debtor.amount);

    if (settleAmount > 0) {
      transactions.push({
        from: debtor.userId,
        fromName: debtor.name,
        to: creditor.userId,
        toName: creditor.name,
        amount: settleAmount,
      });
    }

    creditor.amount -= settleAmount;
    debtor.amount += settleAmount;

    // Remove settled members (in descending index order so indices stay valid)
    const toRemove = [creditorIdx, debtorIdx]
      .filter((idx, _, arr) => {
        const person = working[idx];
        return Math.abs(person.amount) === 0;
      })
      .sort((a, b) => b - a);

    for (const idx of toRemove) {
      working.splice(idx, 1);
    }

    // Safety valve against infinite loops on bad input
    if (transactions.length > balances.length * balances.length + 10) {
      throw new Error("settleDebts: exceeded expected iteration bound — check input balances.");
    }
  }

  return transactions;
}

/**
 * Helper: turn a list of {userId, name, paid, owed} into net Balance[]
 * ready for settleDebts().
 */
export function computeNetBalances(
  members: { userId: string; name: string; paid: number; owed: number }[]
): Balance[] {
  return members.map((m) => ({
    userId: m.userId,
    name: m.name,
    amount: m.paid - m.owed,
  }));
}
