import { describe, expect, it } from 'vitest';
import type { Payment } from '@/lib/supabase/types';
import {
  daysSinceLastPayment,
  estimateInterest,
  estimatePaymentSplit,
} from './interest';

describe('estimateInterest', () => {
  it('computes daily simple interest', () => {
    // 60,000 at 7.3% for 30 days = 60000 * 0.0002 * 30
    expect(estimateInterest(60000, 7.3, 30)).toBe(360);
  });
  it('is zero with no rate, balance or days', () => {
    expect(estimateInterest(60000, 0, 30)).toBe(0);
    expect(estimateInterest(0, 7, 30)).toBe(0);
    expect(estimateInterest(60000, 7, 0)).toBe(0);
  });
});

describe('estimatePaymentSplit', () => {
  it('pays interest first, rest to principal', () => {
    expect(estimatePaymentSplit(60000, 7.3, 30, 1000)).toEqual({
      interest: 360,
      principal: 640,
      balanceAfter: 59360,
    });
  });
  it('caps interest at the payment so the balance never rises', () => {
    expect(estimatePaymentSplit(60000, 7.3, 30, 50)).toEqual({
      interest: 50,
      principal: 0,
      balanceAfter: 60000,
    });
  });
  it('does not take principal below zero', () => {
    expect(estimatePaymentSplit(100, 0, 30, 500).balanceAfter).toBe(0);
  });
});

describe('daysSinceLastPayment', () => {
  const asOf = new Date('2026-11-30T12:00:00Z');
  it('defaults to a month when there are no payments', () => {
    expect(daysSinceLastPayment([], asOf)).toBe(30);
  });
  it('measures from the latest payment', () => {
    const payments = [
      { paid_at: '2026-10-01T12:00:00Z' },
      { paid_at: '2026-11-20T12:00:00Z' },
    ] as Payment[];
    expect(daysSinceLastPayment(payments, asOf)).toBe(10);
  });
});
