const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const usdCents = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Whole-dollar currency, e.g. $11,000 — the default for headline figures. */
export function formatMoney(amount: number): string {
  return usd.format(amount);
}

/** Cent-accurate currency, e.g. $1,200.50 — for precise amounts. */
export function formatMoneyCents(amount: number): string {
  return usdCents.format(amount);
}

const monthYear = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
});

/** Short month + year, e.g. "Mar 2039" — for projected dates. */
export function formatMonthYear(date: Date): string {
  return monthYear.format(date);
}
