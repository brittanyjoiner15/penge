import { describe, expect, it } from 'vitest';
import { lifetimeSkipped, skipJar } from './skipJar';

const skips = [
  { amount: 40, skipped_at: '2026-11-20T10:00:00Z' },
  { amount: 150, skipped_at: '2026-11-28T10:00:00Z' },
  { amount: 15, skipped_at: '2026-12-01T10:00:00Z' },
];

describe('skipJar', () => {
  it('counts only skips after the last payment', () => {
    const payments = [
      { paid_at: '2026-11-25T00:00:00Z' },
      { paid_at: '2026-10-25T00:00:00Z' },
    ];
    expect(skipJar(skips, payments)).toEqual({ total: 165, count: 2 });
  });

  it('counts everything before the first payment', () => {
    expect(skipJar(skips, [])).toEqual({ total: 205, count: 3 });
  });

  it('is empty right after a payment', () => {
    expect(skipJar(skips, [{ paid_at: '2026-12-01T12:00:00Z' }])).toEqual({
      total: 0,
      count: 0,
    });
  });
});

describe('lifetimeSkipped', () => {
  it('sums all skips', () => {
    expect(lifetimeSkipped(skips)).toBe(205);
  });
});
