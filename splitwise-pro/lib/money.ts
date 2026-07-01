// All amounts are stored as integers in minor units (e.g. paise, cents)
// to avoid floating point rounding bugs in money math.

export function toMinorUnits(rupees: number): number {
  return Math.round(rupees * 100);
}

export function formatMoney(minorUnits: number, currencySymbol = "₹"): string {
  const rupees = minorUnits / 100;
  const sign = rupees < 0 ? "-" : "";
  return `${sign}${currencySymbol}${Math.abs(rupees).toFixed(2)}`;
}
