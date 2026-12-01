/**
 * Debt-free date and interest projections.
 *
 * All projections assume a fixed monthly payment amortizing at the debt's
 * interest rate — the standard loan math. The product shows two side by side
 * (docs/product-plan.md): the minimum-payment path as a faded baseline, and
 * the user's recent-pace path as the hero. The gap between them is the
 * motivation ("your extra effort bought you ~6 years").
 */

/** Convert an annual percentage rate (e.g. 6.5) to a monthly fractional rate. */
export function monthlyRate(annualRatePct: number): number {
  return annualRatePct / 100 / 12;
}

/**
 * Number of monthly payments to clear `balance` at a fixed `monthlyPayment`.
 * Returns a fractional count (the final payment is usually partial).
 *
 * Returns Infinity when the payment can't even cover the monthly interest, so
 * the balance never falls — the caller decides how to present "never".
 */
export function monthsToPayoff(
  balance: number,
  annualRatePct: number,
  monthlyPayment: number,
): number {
  if (balance <= 0) return 0;
  if (monthlyPayment <= 0) return Infinity;

  const r = monthlyRate(annualRatePct);
  if (r === 0) return balance / monthlyPayment;

  const monthlyInterest = r * balance;
  if (monthlyPayment <= monthlyInterest) return Infinity;

  return -Math.log(1 - (r * balance) / monthlyPayment) / Math.log(1 + r);
}

/**
 * Total interest paid over the life of the loan at a fixed monthly payment.
 * total paid = payment × months; principal = balance; so interest is the
 * difference. Infinity when the loan never pays off.
 */
export function totalInterest(
  balance: number,
  annualRatePct: number,
  monthlyPayment: number,
): number {
  const months = monthsToPayoff(balance, annualRatePct, monthlyPayment);
  if (!Number.isFinite(months)) return Infinity;
  return monthlyPayment * months - balance;
}

/** Add a (possibly fractional) number of months to a date, immutably. */
export function addMonths(from: Date, months: number): Date {
  const whole = Math.trunc(months);
  const frac = months - whole;
  const d = new Date(from);
  d.setMonth(d.getMonth() + whole);
  if (frac !== 0) {
    // Approximate the fractional month in days against that month's length.
    const daysInMonth = new Date(
      d.getFullYear(),
      d.getMonth() + 1,
      0,
    ).getDate();
    d.setDate(d.getDate() + Math.round(frac * daysInMonth));
  }
  return d;
}

/**
 * Projected payoff date, or null if the payment never clears the balance.
 * Rounds up to a whole number of monthly payments.
 */
export function projectPayoffDate(
  from: Date,
  balance: number,
  annualRatePct: number,
  monthlyPayment: number,
): Date | null {
  const months = monthsToPayoff(balance, annualRatePct, monthlyPayment);
  if (!Number.isFinite(months)) return null;
  return addMonths(from, Math.ceil(months));
}

interface DatedPayment {
  amount: number;
  paid_at: string;
}

/**
 * The user's recent payment pace: the average *monthly total* paid over the
 * trailing `windowMonths`. Payments in the same calendar month are summed
 * first, so a regular payment plus a small extra counts as one bigger month,
 * not two small payments. Only months with payments are averaged, so a new
 * user isn't diluted by months before they started logging.
 * Returns null when there are no payments in the window.
 */
export function averageRecentPace(
  payments: DatedPayment[],
  asOf: Date,
  windowMonths = 3,
): number | null {
  const cutoff = addMonths(asOf, -windowMonths);
  const byMonth = new Map<string, number>();
  for (const p of payments) {
    const t = new Date(p.paid_at);
    if (t < cutoff || t > asOf) continue;
    const key = `${t.getUTCFullYear()}-${t.getUTCMonth()}`;
    byMonth.set(key, (byMonth.get(key) ?? 0) + p.amount);
  }
  if (byMonth.size === 0) return null;
  const totals = [...byMonth.values()];
  return totals.reduce((a, b) => a + b, 0) / totals.length;
}

/**
 * The monthly payment to project with: recent pace, but never below the
 * minimum. Logged history can be incomplete (only an extra payment logged,
 * say), and the minimum is due regardless, so pace can't sensibly be lower.
 * Null until there's payment history.
 */
export function effectivePace(
  payments: DatedPayment[],
  minimumPayment: number,
  asOf: Date,
): number | null {
  const pace = averageRecentPace(payments, asOf);
  return pace == null ? null : Math.max(pace, minimumPayment);
}

export interface PayoffPath {
  monthlyPayment: number;
  months: number;
  date: Date | null;
}

export interface DebtFreeProjection {
  /** Baseline: paying only the minimum. */
  minimums: PayoffPath;
  /** Hero: paying at the user's recent pace. Null until there's history. */
  pace: PayoffPath | null;
  /** Whole months the pace path saves vs. minimums, or null if not comparable. */
  monthsSaved: number | null;
}

interface DebtInputs {
  current_balance: number;
  interest_rate: number;
  minimum_payment: number;
}

/**
 * Both payoff paths plus the months saved by paying at pace instead of the
 * minimum — the headline the home screen leads with.
 */
export function computeDebtFreeProjection(
  debt: DebtInputs,
  payments: DatedPayment[],
  asOf: Date = new Date(),
): DebtFreeProjection {
  const { current_balance, interest_rate, minimum_payment } = debt;

  const minMonths = monthsToPayoff(
    current_balance,
    interest_rate,
    minimum_payment,
  );
  const minimums: PayoffPath = {
    monthlyPayment: minimum_payment,
    months: minMonths,
    date: projectPayoffDate(
      asOf,
      current_balance,
      interest_rate,
      minimum_payment,
    ),
  };

  const pace = effectivePace(payments, minimum_payment, asOf);
  let pacePath: PayoffPath | null = null;
  let monthsSaved: number | null = null;

  if (pace != null) {
    const paceMonths = monthsToPayoff(current_balance, interest_rate, pace);
    pacePath = {
      monthlyPayment: pace,
      months: paceMonths,
      date: projectPayoffDate(asOf, current_balance, interest_rate, pace),
    };
    if (Number.isFinite(minMonths) && Number.isFinite(paceMonths)) {
      monthsSaved = Math.max(0, Math.round(minMonths - paceMonths));
    }
  }

  return { minimums, pace: pacePath, monthsSaved };
}

/**
 * "Interest you'll never pay": future interest avoided by paying at the
 * user's pace instead of only the minimum. Returns null until there's enough
 * history to know a pace; Infinity when the minimum would never pay the loan
 * off at all (so every dollar of the pace path's interest is "avoided").
 */
export function interestAvoided(
  debt: DebtInputs,
  payments: DatedPayment[],
  asOf: Date = new Date(),
): number | null {
  const pace = effectivePace(payments, debt.minimum_payment, asOf);
  if (pace == null) return null;

  const atMinimum = totalInterest(
    debt.current_balance,
    debt.interest_rate,
    debt.minimum_payment,
  );
  if (!Number.isFinite(atMinimum)) return Infinity;

  const atPace = totalInterest(debt.current_balance, debt.interest_rate, pace);
  return Math.max(0, atMinimum - atPace);
}
