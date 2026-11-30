import { describe, expect, it } from 'vitest';
import { formatMoney, formatMoneyCents } from './format';

describe('formatMoney', () => {
  it('renders whole-dollar USD', () => {
    expect(formatMoney(11000)).toBe('$11,000');
    expect(formatMoney(0)).toBe('$0');
  });
});

describe('formatMoneyCents', () => {
  it('always shows two decimal places', () => {
    expect(formatMoneyCents(1200.5)).toBe('$1,200.50');
    expect(formatMoneyCents(1200)).toBe('$1,200.00');
  });
});
