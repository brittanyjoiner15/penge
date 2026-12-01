import { describe, expect, it } from 'vitest';
import {
  describeInComparison,
  describePaymentsWiped,
  formatMonthsDuration,
} from './phrasing';

describe('formatMonthsDuration', () => {
  it('uses weeks for short spans', () => {
    expect(formatMonthsDuration(3)).toMatch(/weeks/);
  });

  it('uses years and months for longer spans', () => {
    expect(formatMonthsDuration(54)).toBe('4 years, 6 months');
    expect(formatMonthsDuration(12)).toBe('1 year');
    expect(formatMonthsDuration(13)).toBe('1 year, 1 month');
  });

  it('handles zero', () => {
    expect(formatMonthsDuration(0)).toBe('no time');
  });
});

describe('describePaymentsWiped', () => {
  it('counts whole monthly payments represented by the amount paid', () => {
    expect(describePaymentsWiped(11000, 1200)).toBe(
      "That's 9 monthly payments already behind you",
    );
  });

  it('singularizes a single payment', () => {
    expect(describePaymentsWiped(1300, 1200)).toBe(
      "That's 1 monthly payment already behind you",
    );
  });

  it('is null when less than one payment or no minimum', () => {
    expect(describePaymentsWiped(500, 1200)).toBeNull();
    expect(describePaymentsWiped(11000, 0)).toBeNull();
  });
});

describe('describeInComparison', () => {
  const cs = [
    { label: 'a trip to Japan', amount: 4000 },
    { label: 'a new couch', amount: 1500 },
    { label: 'a takeout night', amount: 40 },
  ];

  it('picks the biggest comparison that fits', () => {
    expect(describeInComparison(9857, cs)).toBe(
      "That's a trip to Japan, 2 times over",
    );
  });

  it('says it once without a multiplier', () => {
    expect(describeInComparison(1600, cs)).toBe("That's a new couch");
  });

  it('is null when nothing fits', () => {
    expect(describeInComparison(20, cs)).toBeNull();
    expect(describeInComparison(500, [])).toBeNull();
  });
});
