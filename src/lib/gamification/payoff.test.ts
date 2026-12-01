import { describe, expect, it } from 'vitest';
import {
  addMonths,
  averageRecentPace,
  computeDebtFreeProjection,
  interestAvoided,
  monthsToPayoff,
  monthlyRate,
  projectPayoffDate,
  totalInterest,
} from './payoff';

describe('monthlyRate', () => {
  it('converts an APR percentage to a monthly fraction', () => {
    expect(monthlyRate(6)).toBeCloseTo(0.005, 6);
    expect(monthlyRate(0)).toBe(0);
  });
});

describe('monthsToPayoff', () => {
  it('divides evenly when there is no interest', () => {
    expect(monthsToPayoff(10000, 0, 500)).toBe(20);
  });

  it('matches the loan formula for the anchor case', () => {
    // $139k at 6.5% paying $1,200/mo ≈ 15.2 years.
    const n = monthsToPayoff(139000, 6.5, 1200);
    expect(n).toBeGreaterThan(182);
    expect(n).toBeLessThan(184);
  });

  it('is already paid off at a zero balance', () => {
    expect(monthsToPayoff(0, 6.5, 1200)).toBe(0);
  });

  it('never pays off when the payment cannot cover the interest', () => {
    // $10k at 12% APR accrues $100/mo in interest.
    expect(monthsToPayoff(10000, 12, 100)).toBe(Infinity);
    expect(monthsToPayoff(10000, 12, 80)).toBe(Infinity);
    expect(monthsToPayoff(10000, 12, 0)).toBe(Infinity);
  });
});

describe('totalInterest', () => {
  it('is zero with no interest rate', () => {
    expect(totalInterest(10000, 0, 500)).toBeCloseTo(0, 6);
  });

  it('is the lifetime interest for the anchor case', () => {
    const interest = totalInterest(139000, 6.5, 1200);
    expect(interest).toBeGreaterThan(80000);
    expect(interest).toBeLessThan(81000);
  });

  it('is Infinity when the loan never pays off', () => {
    expect(totalInterest(10000, 12, 100)).toBe(Infinity);
  });
});

describe('addMonths', () => {
  it('adds whole months immutably', () => {
    const from = new Date('2026-01-15T00:00:00Z');
    const out = addMonths(from, 3);
    expect(out.getMonth()).toBe(from.getMonth() + 3);
    expect(from.getMonth()).toBe(0); // unchanged
  });

  it('can go backwards', () => {
    const out = addMonths(new Date('2026-11-30T00:00:00Z'), -3);
    expect(out.getFullYear()).toBe(2026);
    expect(out.getMonth()).toBe(7); // August
  });
});

describe('projectPayoffDate', () => {
  it('returns a future date for a payable loan', () => {
    const from = new Date('2026-01-01T00:00:00Z');
    const date = projectPayoffDate(from, 10000, 0, 1000);
    expect(date).not.toBeNull();
    expect(date!.getTime()).toBeGreaterThan(from.getTime());
  });

  it('returns null when the loan never pays off', () => {
    expect(projectPayoffDate(new Date(), 10000, 12, 100)).toBeNull();
  });
});

const asOf = new Date('2026-11-30T00:00:00Z');
const recentPayments = [
  { amount: 1500, paid_at: '2026-11-01T00:00:00Z' },
  { amount: 1500, paid_at: '2026-10-01T00:00:00Z' },
  { amount: 1500, paid_at: '2026-09-01T00:00:00Z' },
  { amount: 5000, paid_at: '2026-01-01T00:00:00Z' }, // outside the 3-month window
];

describe('averageRecentPace', () => {
  it('averages only payments inside the trailing window', () => {
    expect(averageRecentPace(recentPayments, asOf, 3)).toBe(1500);
  });

  it('is null with no payments in the window', () => {
    expect(averageRecentPace([], asOf, 3)).toBeNull();
    expect(
      averageRecentPace(
        [{ amount: 5000, paid_at: '2026-01-01T00:00:00Z' }],
        asOf,
        3,
      ),
    ).toBeNull();
  });
});

describe('computeDebtFreeProjection', () => {
  const debt = {
    current_balance: 139000,
    interest_rate: 6.5,
    minimum_payment: 1200,
  };

  it('shows the pace path beating the minimums path, with months saved', () => {
    const proj = computeDebtFreeProjection(debt, recentPayments, asOf);

    expect(proj.pace).not.toBeNull();
    expect(proj.pace!.monthlyPayment).toBe(1500);
    expect(proj.pace!.months).toBeLessThan(proj.minimums.months);
    expect(proj.pace!.date!.getTime()).toBeLessThan(
      proj.minimums.date!.getTime(),
    );

    // ~54 months (4.5 years) sooner.
    expect(proj.monthsSaved).toBeGreaterThan(50);
    expect(proj.monthsSaved).toBeLessThan(58);
  });

  it('has no pace path until there is payment history', () => {
    const proj = computeDebtFreeProjection(debt, [], asOf);
    expect(proj.pace).toBeNull();
    expect(proj.monthsSaved).toBeNull();
    expect(proj.minimums.date).not.toBeNull();
  });
});

describe('interestAvoided', () => {
  const debt = {
    current_balance: 139000,
    interest_rate: 6.5,
    minimum_payment: 1200,
  };

  it('is the interest saved by paying at pace vs the minimum', () => {
    const avoided = interestAvoided(debt, recentPayments, asOf);
    expect(avoided).toBeGreaterThan(20000);
    expect(avoided).toBeLessThan(30000);
  });

  it('is null until there is a pace to compare', () => {
    expect(interestAvoided(debt, [], asOf)).toBeNull();
  });

  it('is Infinity when the minimum would never pay the loan off', () => {
    const stuck = {
      current_balance: 10000,
      interest_rate: 12,
      minimum_payment: 100,
    };
    const payments = [{ amount: 500, paid_at: '2026-11-01T00:00:00Z' }];
    expect(interestAvoided(stuck, payments, asOf)).toBe(Infinity);
  });
});

describe('pace with partial logging (regression)', () => {
  const now = new Date('2026-12-01T12:00:00Z');
  const debt = {
    current_balance: 60143,
    interest_rate: 8,
    minimum_payment: 648,
  };

  it('sums payments in the same month instead of averaging them', () => {
    const pays = [
      { amount: 648, paid_at: '2026-11-05T00:00:00Z' },
      { amount: 40, paid_at: '2026-11-20T00:00:00Z' },
    ];
    expect(averageRecentPace(pays, now)).toBe(688);
  });

  it('never projects below the minimum when only a small extra is logged', () => {
    const proj = computeDebtFreeProjection(
      debt,
      [{ amount: 40, paid_at: '2026-11-20T00:00:00Z' }],
      now,
    );
    expect(proj.pace!.monthlyPayment).toBe(648);
    expect(proj.pace!.date).not.toBeNull();
  });
});
