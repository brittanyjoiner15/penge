/**
 * Principal share: how much of a payment went to principal rather than
 * interest. This fraction climbs over the life of a loan even when the
 * balance feels flat — a quiet win the product surfaces as a trend
 * (docs/vision-and-research.md).
 */

interface PaymentSplit {
  amount: number;
  principal_portion: number;
  paid_at: string;
}

/** Fraction (0..1) of a single payment that hit principal. */
export function principalShare(payment: {
  amount: number;
  principal_portion: number;
}): number {
  if (payment.amount <= 0) return 0;
  return payment.principal_portion / payment.amount;
}

export interface MonthlyPrincipalShare {
  /** Calendar month as YYYY-MM. */
  month: string;
  /** Aggregate principal share for that month, 0..1. */
  share: number;
}

/**
 * Principal share aggregated by calendar month, oldest first — the series
 * behind "in January 40% of your payment hit principal; now it's 46%."
 * Aggregating by month (summing dollars, not averaging ratios) keeps a big
 * and a small payment in the same month correctly weighted.
 */
export function principalShareByMonth(
  payments: PaymentSplit[],
): MonthlyPrincipalShare[] {
  const byMonth = new Map<string, { amount: number; principal: number }>();

  for (const p of payments) {
    const month = p.paid_at.slice(0, 7); // YYYY-MM from an ISO timestamp
    const entry = byMonth.get(month) ?? { amount: 0, principal: 0 };
    entry.amount += p.amount;
    entry.principal += p.principal_portion;
    byMonth.set(month, entry);
  }

  return [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, { amount, principal }]) => ({
      month,
      share: amount > 0 ? principal / amount : 0,
    }));
}
