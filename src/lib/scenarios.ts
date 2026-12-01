import { addMonths, monthlyRate } from '@/lib/gamification';

/**
 * Stackable payoff scenarios for the Debt-free date card.
 *
 * Unlike the closed-form helpers in gamification/payoff.ts, this simulates
 * month by month, because recurring extras that aren't monthly (weekly,
 * yearly) and one-time lump sums don't fit the fixed-payment formula.
 */

export type Frequency = 'week' | 'month' | 'year';

export interface ScenarioInputs {
  /** Added to every monthly payment. */
  bumpMonthly: number;
  /** A separate extra payment made on a schedule. */
  recurring: { amount: number; frequency: Frequency };
  /** A one-time payment made now. */
  lumpSum: number;
}

export const NO_SCENARIO: ScenarioInputs = {
  bumpMonthly: 0,
  recurring: { amount: 0, frequency: 'month' },
  lumpSum: 0,
};

export interface SimResult {
  /** Monthly payments until the balance hits zero. */
  months: number;
  totalInterest: number;
  date: Date;
}

/** Hard stop so a near-interest-only payment can't spin forever (100 years). */
const MAX_MONTHS = 1200;

/** Extra paid in month `i` (0-based, month 0 is the next payment) by the recurring scenario. */
function recurringExtraFor(i: number, r: ScenarioInputs['recurring']): number {
  const amount = Math.max(0, r.amount);
  if (amount === 0) return 0;
  switch (r.frequency) {
    case 'week':
      // 52 weekly payments spread across 12 months.
      return (amount * 52) / 12;
    case 'month':
      return amount;
    case 'year':
      // First one now, then every 12 months.
      return i % 12 === 0 ? amount : 0;
  }
}

/**
 * Simulate payoff of `balance` at `annualRatePct` with a base `monthly`
 * payment plus the given scenario. Returns null if the balance never clears.
 */
export function simulatePayoff(
  balance: number,
  annualRatePct: number,
  monthly: number,
  scenario: ScenarioInputs = NO_SCENARIO,
  asOf: Date = new Date(),
): SimResult | null {
  const r = monthlyRate(annualRatePct);
  let bal = Math.max(0, balance - Math.max(0, scenario.lumpSum));
  let interestTotal = 0;
  let months = 0;
  const payment = Math.max(0, monthly) + Math.max(0, scenario.bumpMonthly);

  while (bal > 0.005) {
    if (months >= MAX_MONTHS) return null;
    const interest = bal * r;
    const paid = payment + recurringExtraFor(months, scenario.recurring);
    interestTotal += interest;
    bal = bal + interest - paid;
    months += 1;
  }

  return {
    months,
    totalInterest: interestTotal,
    date: addMonths(asOf, months),
  };
}

export interface ScenarioComparison {
  baseline: SimResult | null;
  scenario: SimResult | null;
  /** Months sooner than the baseline, or null if the baseline never pays off. */
  monthsSooner: number | null;
  /** Interest saved vs the baseline, or null if the baseline never pays off. */
  interestSaved: number | null;
}

export function compareScenario(
  balance: number,
  annualRatePct: number,
  monthly: number,
  scenario: ScenarioInputs,
  asOf: Date = new Date(),
): ScenarioComparison {
  const baseline = simulatePayoff(
    balance,
    annualRatePct,
    monthly,
    NO_SCENARIO,
    asOf,
  );
  const result = simulatePayoff(
    balance,
    annualRatePct,
    monthly,
    scenario,
    asOf,
  );
  return {
    baseline,
    scenario: result,
    monthsSooner:
      baseline && result ? Math.max(0, baseline.months - result.months) : null,
    interestSaved:
      baseline && result
        ? Math.max(0, baseline.totalInterest - result.totalInterest)
        : null,
  };
}

export function isEmptyScenario(s: ScenarioInputs): boolean {
  return s.bumpMonthly <= 0 && s.recurring.amount <= 0 && s.lumpSum <= 0;
}
