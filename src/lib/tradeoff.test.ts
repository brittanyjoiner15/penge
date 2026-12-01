import { describe, expect, it } from 'vitest';
import {
  computeTradeoff,
  formatDays,
  formatHours,
  hourlyFromAnnual,
  readyToDecide,
  timeLeft,
} from './tradeoff';

const snap = { balance: 139000, rate: 6.5, monthly: 1500 };
const asOf = new Date('2026-12-01T12:00:00Z');

describe('hourlyFromAnnual', () => {
  it('divides by a 2080-hour year', () => {
    expect(hourlyFromAnnual(62400)).toBe(30);
  });
  it('is null for empty or zero', () => {
    expect(hourlyFromAnnual(0)).toBeNull();
    expect(hourlyFromAnnual(NaN)).toBeNull();
  });
});

describe('computeTradeoff', () => {
  it('prices a purchase against the loan, the level, and work hours', () => {
    const t = computeTradeoff(300, snap, 9857, 30, asOf);
    expect(t.daysSooner).toBeGreaterThan(0);
    expect(t.interestSaved).toBeGreaterThan(0);
    expect(t.levelShare).toBeCloseTo(0.06);
    expect(t.nextLevel).toBe(3); // $9,857 paid = Level 2
    expect(t.hoursOfWork).toBe(10);
  });
  it('skips hours when pay is not set', () => {
    expect(computeTradeoff(300, snap, 0, null, asOf).hoursOfWork).toBeNull();
  });
});

describe('formatting', () => {
  it('formats days', () => {
    expect(formatDays(5)).toBe('5 days');
    expect(formatDays(21)).toBe('about 3 weeks');
    expect(formatDays(90)).toBe('about 3 months');
  });
  it('formats hours', () => {
    expect(formatHours(0.5)).toBe('30 minutes');
    expect(formatHours(1)).toBe('1 hour');
    expect(formatHours(2.4)).toBe('2.5 hours');
    expect(formatHours(12.2)).toBe('12 hours');
  });
});

describe('48-hour wait', () => {
  it('knows when an item is ready', () => {
    expect(readyToDecide('2026-12-01T11:00:00Z', asOf)).toBe(true);
    expect(readyToDecide('2026-12-02T11:00:00Z', asOf)).toBe(false);
  });
  it('counts down', () => {
    expect(timeLeft('2026-12-03T12:00:00Z', asOf)).toBe('2d left');
    expect(timeLeft('2026-12-01T17:00:00Z', asOf)).toBe('5h left');
    expect(timeLeft('2026-12-01T10:00:00Z', asOf)).toBe('ready');
  });
});
