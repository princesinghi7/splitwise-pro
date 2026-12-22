// All amounts travel as integers in minor units (paise) to avoid floating point drift.
// Parsing is done on the *text* the user typed, never through parseFloat * 100,
// so values like "1.005" or "0.1 + 0.2" cannot produce off-by-one-paisa bugs.

/** Mirrors the backend limit (1 crore rupees, in paise). */
export const MAX_AMOUNT_MINOR = 1_000_000_000;

const formatter = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatMoney(minorUnits: number, currencySymbol = "₹"): string {
  const sign = minorUnits < 0 ? "-" : "";
  return `${sign}${currencySymbol}${formatter.format(Math.abs(minorUnits) / 100)}`;
}

/** "1,234.5" -> 123450. Returns null for anything that is not a plain amount with at most 2 decimals. */
export function parseMoneyToMinor(input: string): number | null {
  const text = input.trim().replace(/,/g, "");
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(2, "0") || "0");
  return whole * 100 + fraction;
}

/** "33.33" -> 3333 (basis points). Returns null unless 0-100 with at most 2 decimals. */
export function parsePercentToBps(input: string): number | null {
  const match = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const bps = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0") || "0");
  return bps <= 10_000 ? bps : null;
}
