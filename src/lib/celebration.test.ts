import { describe, expect, it } from 'vitest';
import { buildCelebration } from './celebration';
import type { Debt, Payment } from '@/lib/supabase/types';

function debt(overrides: Partial<Debt>): Debt {
  return {
    id: 'd1',
    user_id: 'u1',
    name: 'Student loans',
    original_balance: 150000,
    current_balance: 139000,
    interest_rate: 6.5,
    minimum_payment: 1200,
    strategy: 'standard',
    started_at: '2026-01-01',
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  } as Debt;
}

function payment(overrides: Partial<Payment>): Payment {
  return {
    id: 'p1',
    debt_id: 'd1',
    amount: 1500,
    balance_after: 137800,
    principal_portion: 1200,
    interest_portion: 300,
    note: null,
    paid_at: '2026-11-30T00:00:00Z',
    created_at: '2026-11-30T00:00:00Z',
    ...overrides,
  } as Payment;
}

const asOf = new Date('2026-11-30T12:00:00Z');

describe('buildCelebration', () => {
  it('reports this payment’s split and running total', () => {
    const before = debt({ current_balance: 139000 });
    const after = debt({ current_balance: 137800 });
    const p = payment({});

    const c = buildCelebration(before, after, [], [p], p, asOf);
    expect(c.principal).toBe(1200);
    expect(c.interest).toBe(300);
    expect(c.paidTotal).toBe(12200); // 150000 - 137800
    expect(c.newLevel).toBe(3); // 12200 => level 3
  });

  it('attributes only this payment’s effect to the date movement', () => {
    // A single $1,200-principal payment should move the date a few months, not
    // years — it must NOT conflate "we now know your pace" with one payment.
    const before = debt({ current_balance: 139000 });
    const after = debt({ current_balance: 137800 });
    const p = payment({});

    const c = buildCelebration(before, after, [], [p], p, asOf);
    expect(c.monthsCloser).toBeGreaterThan(0);
    expect(c.monthsCloser).toBeLessThan(6);
  });

  it('detects a level-up across a $5k boundary', () => {
    const before = debt({ current_balance: 141000 }); // 9k paid, level 2
    const after = debt({ current_balance: 138000 }); // 12k paid, level 3
    const p = payment({
      balance_after: 138000,
      amount: 3000,
      principal_portion: 3000,
      interest_portion: 0,
    });

    const c = buildCelebration(before, after, [], [p], p, asOf);
    expect(c.leveledUp).toBe(true);
    expect(c.newLevel).toBe(3);
  });
});
