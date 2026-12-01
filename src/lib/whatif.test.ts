import { describe, expect, it } from 'vitest';
import { extraMonthlyImpact, lumpSumImpact } from './whatif';

const base = { balance: 139000, rate: 6.5, monthly: 1500 };
const asOf = new Date('2026-12-01T12:00:00Z');

describe('what-if impact', () => {
  it('zero extra changes nothing', () => {
    const i = extraMonthlyImpact(base, 0, asOf)!;
    expect(i.monthsSaved).toBe(0);
    expect(i.interestSaved).toBeCloseTo(0, 5);
  });

  it('extra monthly saves months and interest', () => {
    const i = extraMonthlyImpact(base, 200, asOf)!;
    expect(i.monthsSaved).toBeGreaterThan(10);
    expect(i.interestSaved).toBeGreaterThan(5000);
  });

  it('a lump sum saves time and interest', () => {
    const i = lumpSumImpact(base, 1000, asOf)!;
    expect(i.monthsSaved).toBeGreaterThanOrEqual(1);
    expect(i.interestSaved).toBeGreaterThan(0);
  });

  it('returns null when the payment never covers interest', () => {
    expect(
      extraMonthlyImpact({ balance: 100000, rate: 10, monthly: 100 }, 50, asOf),
    ).toBeNull();
  });
});
