import type { Payment } from '@/lib/supabase/types';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Days of interest to assume when there is no earlier payment to measure from. */
export const DEFAULT_INTEREST_DAYS = 30;

/**
 * Days of interest accrued since the most recent payment, or a month's worth
 * if this is the first payment logged.
 */
export function daysSinceLastPayment(
  payments: Payment[],
  asOf: Date = new Date(),
): number {
  if (payments.length === 0) return DEFAULT_INTEREST_DAYS;
  const latest = Math.max(
    ...payments.map((p) => new Date(p.paid_at).getTime()),
  );
  return Math.max(0, Math.floor((asOf.getTime() - latest) / DAY_MS));
}

/**
 * Estimate simple interest on a balance over a number of days at an APR
 * (as a percentage, e.g. 6.5). Rounded to cents. A rough guide only: lenders
 * compound and count days differently, so the statement is the source of truth.
 */
export function estimateInterest(
  balance: number,
  aprPercent: number,
  days: number,
): number {
  if (!(balance > 0) || !(aprPercent > 0) || !(days > 0)) return 0;
  return Math.round(balance * (aprPercent / 100 / 365) * days * 100) / 100;
}

/**
 * Estimated split of a payment: interest is paid first, the rest goes to
 * principal. Interest is capped at the payment so the balance never goes up.
 */
export function estimatePaymentSplit(
  balance: number,
  aprPercent: number,
  days: number,
  payment: number,
): { interest: number; principal: number; balanceAfter: number } {
  const interest = Math.min(
    payment,
    estimateInterest(balance, aprPercent, days),
  );
  const principal = Math.min(
    balance,
    Math.round((payment - interest) * 100) / 100,
  );
  const balanceAfter = Math.round((balance - principal) * 100) / 100;
  return { interest, principal, balanceAfter };
}
