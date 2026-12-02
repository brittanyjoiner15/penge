// Pure date logic for payment reminders. No Deno/Node imports so it can be
// unit-tested with Vitest (schedule.test.ts) and imported by the Edge Function.

/** Local hour the reminder goes out (9am in the user's timezone). */
export const SEND_HOUR = 9;

// Most Penge users are in the US; used only until the browser reports a zone.
export const DEFAULT_TIMEZONE = 'America/New_York';

interface LocalParts {
  year: number;
  month: number; // 1–12
  day: number;
  hour: number;
}

/** Wall-clock date/hour for `now` in `timeZone`. Bad zones fall back to the default. */
export function localParts(now: Date, timeZone: string | null): LocalParts {
  let fmt: Intl.DateTimeFormat;
  try {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || DEFAULT_TIMEZONE,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      hourCycle: 'h23',
    });
  } catch {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: DEFAULT_TIMEZONE,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      hourCycle: 'h23',
    });
  }
  const parts = Object.fromEntries(
    fmt.formatToParts(now).map((p) => [p.type, p.value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
  };
}

function daysInMonth(year: number, month: number): number {
  // Day 0 of next month = last day of this month.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** A due day of 29–31 lands on the last day of shorter months. */
export function effectiveDueDay(
  dueDay: number,
  year: number,
  month: number,
): number {
  return Math.min(dueDay, daysInMonth(year, month));
}

/**
 * If a reminder should go out now, return the local due date ('YYYY-MM-DD')
 * to dedupe on; otherwise null.
 *
 * Sends any time from SEND_HOUR until midnight on the due day, not only at
 * exactly 9am, so a missed or late cron run still delivers. The dedupe table
 * guarantees it only goes out once.
 */
export function reminderDueOn(
  now: Date,
  dueDay: number,
  timeZone: string | null,
): string | null {
  const { year, month, day, hour } = localParts(now, timeZone);
  if (day !== effectiveDueDay(dueDay, year, month)) return null;
  if (hour < SEND_HOUR) return null;
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}
