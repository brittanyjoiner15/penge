import { describe, expect, it } from 'vitest';
import { monthlyStreak } from './streak';

const p = (iso: string) => ({ paid_at: iso });
const asOf = new Date(2026, 11, 15); // Dec 15 2026, local time

describe('monthlyStreak', () => {
  it('is 0 with no payments', () => {
    expect(monthlyStreak([], asOf)).toBe(0);
  });

  it('counts consecutive months ending this month', () => {
    const pays = [
      p(new Date(2026, 11, 2).toISOString()),
      p(new Date(2026, 10, 3).toISOString()),
      p(new Date(2026, 9, 1).toISOString()),
    ];
    expect(monthlyStreak(pays, asOf)).toBe(3);
  });

  it('stays alive when this month has no payment yet', () => {
    const pays = [
      p(new Date(2026, 10, 3).toISOString()),
      p(new Date(2026, 9, 1).toISOString()),
    ];
    expect(monthlyStreak(pays, asOf)).toBe(2);
  });

  it('breaks after a fully missed month', () => {
    const pays = [p(new Date(2026, 9, 1).toISOString())];
    expect(monthlyStreak(pays, asOf)).toBe(0);
  });

  it('counts two payments in one month once', () => {
    const pays = [
      p(new Date(2026, 11, 2).toISOString()),
      p(new Date(2026, 11, 9).toISOString()),
    ];
    expect(monthlyStreak(pays, asOf)).toBe(1);
  });
});
