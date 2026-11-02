// Money helpers. Prices are stored in rupees.
export function formatRupees(amount: number) {
  return "₹" + amount.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export function applyPercent(amount: number, percent: number) {
  return amount - (amount * percent) / 100;
}
