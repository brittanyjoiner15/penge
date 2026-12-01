import {
  monthsToPayoff,
  projectPayoffDate,
  totalInterest,
} from '@/lib/gamification';

/**
 * "What if" math for the home screen: how an extra monthly amount or a
 * one-time lump sum moves the debt-free date and total interest, measured
 * against the user's current monthly payment (recent pace, else minimum).
 */
export interface Impact {
  /** Whole months sooner than the baseline (>= 0). */
  monthsSaved: number;
  /** Future interest avoided vs. the baseline (>= 0). */
  interestSaved: number;
  /** New projected payoff date, or null if it still never pays off. */
  date: Date | null;
}

export interface DebtSnapshot {
  balance: number;
  rate: number;
  /** The monthly payment the user is making now. */
  monthly: number;
}

function compare(
  base: DebtSnapshot,
  balance: number,
  monthly: number,
  asOf: Date,
): Impact | null {
  const baseMonths = monthsToPayoff(base.balance, base.rate, base.monthly);
  const newMonths = monthsToPayoff(balance, base.rate, monthly);
  if (!Number.isFinite(newMonths)) return null;

  const baseInterest = totalInterest(base.balance, base.rate, base.monthly);
  const newInterest = totalInterest(balance, base.rate, monthly);

  return {
    // If the baseline never pays off, any finite path is a huge win; report
    // only what we can state honestly (interest/months from a finite base).
    monthsSaved: Number.isFinite(baseMonths)
      ? Math.max(0, Math.round(baseMonths - newMonths))
      : 0,
    interestSaved: Number.isFinite(baseInterest)
      ? Math.max(0, baseInterest - newInterest)
      : 0,
    date: projectPayoffDate(asOf, balance, base.rate, monthly),
  };
}

/** Effect of paying `extra` more every month. */
export function extraMonthlyImpact(
  base: DebtSnapshot,
  extra: number,
  asOf: Date = new Date(),
): Impact | null {
  return compare(base, base.balance, base.monthly + Math.max(0, extra), asOf);
}

/** Effect of a one-time `lump` payment today, then the usual monthly. */
export function lumpSumImpact(
  base: DebtSnapshot,
  lump: number,
  asOf: Date = new Date(),
): Impact | null {
  return compare(
    base,
    Math.max(0, base.balance - Math.max(0, lump)),
    base.monthly,
    asOf,
  );
}
