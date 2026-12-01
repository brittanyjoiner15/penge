import { describe, expect, it } from 'vitest';
import { buildIdeas, ideaOfTheDay } from './ideas';

const asOf = new Date('2026-12-01T12:00:00Z');

describe('buildIdeas', () => {
  it('prices every idea against the loan', () => {
    const ideas = buildIdeas(
      { balance: 139000, rate: 6.5, monthly: 1500 },
      asOf,
    );
    expect(ideas.length).toBe(6);
    for (const i of ideas) expect(i.payoff).toMatch(/less interest/);
  });

  it('drops everything when the loan never pays off', () => {
    expect(
      buildIdeas({ balance: 139000, rate: 6.5, monthly: 100 }, asOf),
    ).toEqual([]);
  });
});

describe('ideaOfTheDay', () => {
  it('is stable within a day and in range', () => {
    const a = ideaOfTheDay([1, 2, 3], new Date('2026-12-01T01:00:00Z'));
    const b = ideaOfTheDay([1, 2, 3], new Date('2026-12-01T20:00:00Z'));
    expect(a).toBe(b);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(3);
  });
});
