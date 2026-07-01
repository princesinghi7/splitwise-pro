import { ExpenseSplit, SplitType } from "./db";

/**
 * Computes per-member split amounts. All amounts are integers (minor
 * units — e.g. paise) to avoid floating point drift. Any leftover
 * remainder from integer division is distributed one unit at a time
 * to the first N members, so the split always sums EXACTLY to the
 * total expense amount.
 */
export function calculateSplit(
  splitType: SplitType,
  totalAmount: number,
  participantIds: string[],
  customAmounts?: Record<string, number>,
  percentages?: Record<string, number>
): ExpenseSplit[] {
  if (participantIds.length === 0) {
    throw new Error("calculateSplit: at least one participant is required");
  }

  if (splitType === "equal") {
    const base = Math.floor(totalAmount / participantIds.length);
    let remainder = totalAmount - base * participantIds.length;
    return participantIds.map((userId) => {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      return { userId, amount: base + extra };
    });
  }

  if (splitType === "custom") {
    if (!customAmounts) {
      throw new Error("calculateSplit: customAmounts required for custom split");
    }
    const splits = participantIds.map((userId) => ({
      userId,
      amount: customAmounts[userId] ?? 0,
    }));
    const sum = splits.reduce((a, s) => a + s.amount, 0);
    if (sum !== totalAmount) {
      throw new Error(
        `calculateSplit: custom amounts (${sum}) must sum exactly to total (${totalAmount})`
      );
    }
    return splits;
  }

  if (splitType === "percentage") {
    if (!percentages) {
      throw new Error("calculateSplit: percentages required for percentage split");
    }
    const totalPct = participantIds.reduce((a, id) => a + (percentages[id] ?? 0), 0);
    if (Math.abs(totalPct - 100) > 0.01) {
      throw new Error(`calculateSplit: percentages must sum to 100 (got ${totalPct})`);
    }
    // Compute raw amounts, floor them, then distribute remainder by
    // largest fractional remainder first (standard "largest remainder" method).
    const raw = participantIds.map((userId) => {
      const exact = (totalAmount * (percentages[userId] ?? 0)) / 100;
      return { userId, floor: Math.floor(exact), frac: exact - Math.floor(exact) };
    });
    let allocated = raw.reduce((a, r) => a + r.floor, 0);
    let remainder = totalAmount - allocated;
    const byFracDesc = [...raw].sort((a, b) => b.frac - a.frac);
    const bonus: Record<string, number> = {};
    for (let i = 0; i < byFracDesc.length && remainder > 0; i++, remainder--) {
      bonus[byFracDesc[i].userId] = 1;
    }
    return raw.map((r) => ({ userId: r.userId, amount: r.floor + (bonus[r.userId] || 0) }));
  }

  throw new Error(`calculateSplit: unknown splitType ${splitType}`);
}
