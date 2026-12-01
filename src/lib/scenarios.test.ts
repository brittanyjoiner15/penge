import { describe, expect, it } from 'vitest';
import { compareScenario, NO_SCENARIO, simulatePayoff } from './scenarios';
import { monthsToPayoff, totalInterest } from '@/lib/gamification';

const asOf = new Date('2026-12-01T12:00:00Z');
// Roughly the camper loan in the screenshot.
const bal = 60143;
const rate = 8;
const monthly = 648;

describe('simulatePayoff', () => {
  it('matches the closed-form math with no extras', () => {
    const sim = simulatePayoff(bal, rate, monthly, NO_SCENARIO, asOf)!;
    expect(sim.months).toBe(Math.ceil(monthsToPayoff(bal, rate, monthly)));
    expect(sim.totalInterest).toBeCloseTo(
      totalInterest(bal, rate, monthly),
      -2,
    );
  });

  it('returns null when the payment never covers interest', () => {
    expect(simulatePayoff(100000, 10, 100, NO_SCENARIO, asOf)).toBeNull();
  });

  it('handles a zero-interest debt', () => {
    expect(simulatePayoff(1200, 0, 100, NO_SCENARIO, asOf)!.months).toBe(12);
  });
});

describe('compareScenario', () => {
  it('no scenario saves nothing', () => {
    const c = compareScenario(bal, rate, monthly, NO_SCENARIO, asOf);
    expect(c.monthsSooner).toBe(0);
    expect(c.interestSaved).toBeCloseTo(0, 5);
  });

  it('bumping the monthly payment saves time and interest', () => {
    const c = compareScenario(
      bal,
      rate,
      monthly,
      { ...NO_SCENARIO, bumpMonthly: 20 },
      asOf,
    );
    expect(c.monthsSooner).toBeGreaterThan(0);
    expect(c.interestSaved).toBeGreaterThan(0);
  });

  it('$50/week beats $50/month beats $50/year', () => {
    const run = (frequency: 'week' | 'month' | 'year') =>
      compareScenario(
        bal,
        rate,
        monthly,
        { ...NO_SCENARIO, recurring: { amount: 50, frequency } },
        asOf,
      ).interestSaved!;
    expect(run('week')).toBeGreaterThan(run('month'));
    expect(run('month')).toBeGreaterThan(run('year'));
    expect(run('year')).toBeGreaterThan(0);
  });

  it('scenarios stack', () => {
    const one = compareScenario(
      bal,
      rate,
      monthly,
      { ...NO_SCENARIO, bumpMonthly: 100 },
      asOf,
    );
    const both = compareScenario(
      bal,
      rate,
      monthly,
      { ...NO_SCENARIO, bumpMonthly: 100, lumpSum: 2000 },
      asOf,
    );
    expect(both.interestSaved!).toBeGreaterThan(one.interestSaved!);
  });

  it('a recurring extra can rescue a loan the minimum never pays off', () => {
    const c = compareScenario(
      100000,
      10,
      800,
      { ...NO_SCENARIO, bumpMonthly: 200 },
      asOf,
    );
    expect(c.baseline).toBeNull();
    expect(c.scenario).not.toBeNull();
    expect(c.monthsSooner).toBeNull();
  });
});

describe('paying more always pulls the date in', () => {
  it('each bump step is no later than the last', () => {
    let prev = Infinity;
    for (let bump = 0; bump <= 500; bump += 5) {
      const m = simulatePayoff(
        bal,
        rate,
        monthly,
        { ...NO_SCENARIO, bumpMonthly: bump },
        asOf,
      )!.months;
      expect(m).toBeLessThanOrEqual(prev);
      prev = m;
    }
  });
});
