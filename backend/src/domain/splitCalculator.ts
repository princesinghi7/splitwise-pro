import { DomainError } from "../errors";
import type { ExpenseSplit, SplitType } from "../types";

export interface SplitInput {
  splitType: SplitType;
  /** Total expense in integer minor units (paise/cents). */
  totalAmount: number;
  participantIds: string[];
  /** custom: userId -> minor units */
  customAmounts?: Record<string, number>;
  /** percentage: userId -> percent (max 2 decimals), e.g. 33.33 */
  percentages?: Record<string, number>;
}

const BPS_TOTAL = 10_000; // 100.00 % expressed in basis points

/**
 * Splits `totalAmount` between participants. Pure, integer-only, and the
 * returned amounts always add up to exactly `totalAmount`.
 */
export function calculateSplit(input: SplitInput): ExpenseSplit[] {
  const { splitType, totalAmount, participantIds } = input;

  if (!Number.isSafeInteger(totalAmount) || totalAmount <= 0) {
    throw new DomainError("amount must be a positive whole number of minor units");
  }
  if (participantIds.length === 0) {
    throw new DomainError("at least one participant is required");
  }
  if (new Set(participantIds).size !== participantIds.length) {
    throw new DomainError("participants must be unique");
  }

  switch (splitType) {
    case "equal":
      return equalSplit(totalAmount, participantIds);
    case "custom":
      return customSplit(totalAmount, participantIds, input.customAmounts);
    case "percentage":
      return percentageSplit(totalAmount, participantIds, input.percentages);
    default:
      throw new DomainError(`unknown split type: ${String(splitType)}`);
  }
}

function equalSplit(total: number, ids: string[]): ExpenseSplit[] {
  const base = Math.floor(total / ids.length);
  const remainder = total - base * ids.length;
  // The first `remainder` participants each take one extra minor unit.
  return ids.map((userId, i) => ({ userId, amount: base + (i < remainder ? 1 : 0) }));
}

function customSplit(
  total: number,
  ids: string[],
  amounts: Record<string, number> | undefined
): ExpenseSplit[] {
  if (!amounts) throw new DomainError("customAmounts is required for a custom split");
  const allowed = new Set(ids);
  for (const key of Object.keys(amounts)) {
    if (!allowed.has(key)) throw new DomainError("customAmounts contains someone who is not a participant");
  }

  let sum = 0;
  const result = ids.map((userId) => {
    const amount = amounts[userId] ?? 0;
    if (!Number.isSafeInteger(amount) || amount < 0) {
      throw new DomainError("custom amounts must be whole, non-negative numbers");
    }
    sum += amount;
    return { userId, amount };
  });

  if (sum !== total) {
    throw new DomainError(`custom amounts add up to ${sum} but the expense total is ${total}`);
  }
  return result;
}

function percentageSplit(
  total: number,
  ids: string[],
  percentages: Record<string, number> | undefined
): ExpenseSplit[] {
  if (!percentages) throw new DomainError("percentages is required for a percentage split");
  const allowed = new Set(ids);
  for (const key of Object.keys(percentages)) {
    if (!allowed.has(key)) throw new DomainError("percentages contains someone who is not a participant");
  }

  // Work in basis points (1/100 of a percent) so every step is exact integer maths.
  let bpsSum = 0;
  const rows = ids.map((userId, index) => {
    const pct = percentages[userId] ?? 0;
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      throw new DomainError("percentages must be between 0 and 100");
    }
    const bps = Math.round(pct * 100);
    if (Math.abs(pct * 100 - bps) > 1e-6) {
      throw new DomainError("percentages can have at most 2 decimal places");
    }
    bpsSum += bps;
    const scaled = total * bps; // <= 1e9 * 1e4, safely below 2^53
    const frac = scaled % BPS_TOTAL;
    return { userId, index, floor: (scaled - frac) / BPS_TOTAL, frac };
  });

  if (bpsSum !== BPS_TOTAL) {
    throw new DomainError(`percentages add up to ${bpsSum / 100}% but must be exactly 100%`);
  }

  // Largest-remainder method: hand the leftover minor units to the largest fractions.
  let leftover = total - rows.reduce((acc, r) => acc + r.floor, 0); // always 0 <= leftover < ids.length
  const byFraction = [...rows].sort((a, b) => b.frac - a.frac || a.index - b.index);
  const bonus = new Map<string, number>();
  for (const row of byFraction) {
    if (leftover <= 0) break;
    bonus.set(row.userId, 1);
    leftover -= 1;
  }

  return rows.map((r) => ({ userId: r.userId, amount: r.floor + (bonus.get(r.userId) ?? 0) }));
}
