import { describe, expect, it } from 'vitest';
import { describePaymentsWiped, formatMonthsDuration } from './phrasing';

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
      "that's 9 monthly payments already behind you",
    );
  });

  it('singularizes a single payment', () => {
    expect(describePaymentsWiped(1300, 1200)).toBe(
      "that's 1 monthly payment already behind you",
    );
  });

  it('is null when less than one payment or no minimum', () => {
    expect(describePaymentsWiped(500, 1200)).toBeNull();
    expect(describePaymentsWiped(11000, 0)).toBeNull();
  });
});
