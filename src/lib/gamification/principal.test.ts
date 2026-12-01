import { describe, expect, it } from 'vitest';
import { principalShare, principalShareByMonth } from './principal';

describe('principalShare', () => {
  it('is the principal portion over the total payment', () => {
    expect(
      principalShare({ amount: 1200, principal_portion: 480 }),
    ).toBeCloseTo(0.4);
  });

  it('is zero for a non-positive payment', () => {
    expect(principalShare({ amount: 0, principal_portion: 0 })).toBe(0);
  });
});

describe('principalShareByMonth', () => {
  it('aggregates by calendar month, oldest first, weighted by dollars', () => {
    const series = principalShareByMonth([
      { amount: 1200, principal_portion: 480, paid_at: '2026-01-10T00:00:00Z' },
      // Two payments in March: shares weighted by dollars, not averaged naively.
      { amount: 1000, principal_portion: 500, paid_at: '2026-03-05T00:00:00Z' },
      {
        amount: 2000,
        principal_portion: 1200,
        paid_at: '2026-03-25T00:00:00Z',
      },
    ]);

    expect(series.map((s) => s.month)).toEqual(['2026-01', '2026-03']);
    expect(series[0].share).toBeCloseTo(0.4);
    // (500 + 1200) / (1000 + 2000) = 0.5667
    expect(series[1].share).toBeCloseTo(0.5667, 3);
  });

  it('is empty for no payments', () => {
    expect(principalShareByMonth([])).toEqual([]);
  });
});
