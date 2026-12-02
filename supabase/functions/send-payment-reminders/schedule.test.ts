import { describe, expect, it } from 'vitest';
import { effectiveDueDay, reminderDueOn } from './schedule';

describe('effectiveDueDay', () => {
  it('keeps normal days', () => {
    expect(effectiveDueDay(15, 2026, 2)).toBe(15);
  });

  it('clamps 31 to the end of short months', () => {
    expect(effectiveDueDay(31, 2026, 2)).toBe(28);
    expect(effectiveDueDay(31, 2028, 2)).toBe(29); // leap year
    expect(effectiveDueDay(31, 2026, 4)).toBe(30);
  });
});

describe('reminderDueOn', () => {
  const NY = 'America/New_York';

  it('sends at 9am local on the due day', () => {
    // 14:00 UTC = 9:00 EST
    expect(reminderDueOn(new Date('2026-12-15T14:00:00Z'), 15, NY)).toBe(
      '2026-12-15',
    );
  });

  it('waits until 9am local', () => {
    // 13:00 UTC = 8:00 EST
    expect(reminderDueOn(new Date('2026-12-15T13:00:00Z'), 15, NY)).toBeNull();
  });

  it('still sends later that day if a cron run was missed', () => {
    // 22:00 UTC = 17:00 EST
    expect(reminderDueOn(new Date('2026-12-15T22:00:00Z'), 15, NY)).toBe(
      '2026-12-15',
    );
  });

  it('uses the local date, not UTC', () => {
    // 03:00 UTC on the 16th is still the 15th at 22:00 EST
    expect(reminderDueOn(new Date('2026-12-16T03:00:00Z'), 15, NY)).toBe(
      '2026-12-15',
    );
  });

  it('skips other days', () => {
    expect(reminderDueOn(new Date('2026-12-14T15:00:00Z'), 15, NY)).toBeNull();
  });

  it('reminds a 31st payer on Feb 28', () => {
    expect(reminderDueOn(new Date('2026-02-28T15:00:00Z'), 31, NY)).toBe(
      '2026-02-28',
    );
  });

  it('falls back to the default zone for a bad timezone', () => {
    expect(
      reminderDueOn(new Date('2026-12-15T14:00:00Z'), 15, 'Not/AZone'),
    ).toBe('2026-12-15');
  });
});
