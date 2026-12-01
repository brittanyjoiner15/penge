import { computeLevel, LEVEL_SIZE, monthsToPayoff } from '@/lib/gamification';
import { lumpSumImpact, type DebtSnapshot } from '@/lib/whatif';

/**
 * Pure math for Pause: what a purchase is worth in the user's own terms, so
 * they can weigh it before deciding. Never a verdict, just the trade-off.
 */

/** Standard full-time year: 40 hours × 52 weeks. */
export const WORK_HOURS_PER_YEAR = 2080;

export function hourlyFromAnnual(annual: number): number | null {
  if (!(annual > 0)) return null;
  return Math.round((annual / WORK_HOURS_PER_YEAR) * 100) / 100;
}

export interface Tradeoff {
  /** Days sooner debt-free if this money went to the loan instead. */
  daysSooner: number;
  /** Future interest avoided if it went to the loan. */
  interestSaved: number;
  /** Share of one level (LEVEL_SIZE) this amount represents, 0..∞. */
  levelShare: number;
  /** Next level number this amount helps toward. */
  nextLevel: number;
  /** Hours of work at the user's hourly pay, or null if not set. */
  hoursOfWork: number | null;
}

export function computeTradeoff(
  amount: number,
  snapshot: DebtSnapshot,
  paidTotal: number,
  hourlyPay: number | null,
  asOf: Date = new Date(),
): Tradeoff {
  const impact = lumpSumImpact(snapshot, amount, asOf);
  // Compare fractional months so small amounts still register in days.
  const before = monthsToPayoff(
    snapshot.balance,
    snapshot.rate,
    snapshot.monthly,
  );
  const after = monthsToPayoff(
    Math.max(0, snapshot.balance - amount),
    snapshot.rate,
    snapshot.monthly,
  );
  const daysSooner =
    Number.isFinite(before) && Number.isFinite(after)
      ? Math.max(0, Math.round((before - after) * 30.44))
      : 0;
  return {
    daysSooner,
    interestSaved: impact?.interestSaved ?? 0,
    levelShare: amount / LEVEL_SIZE,
    nextLevel: computeLevel(paidTotal).level + 1,
    hoursOfWork: hourlyPay && hourlyPay > 0 ? amount / hourlyPay : null,
  };
}

/** "about 3 weeks", "5 days", "about 2 months" */
export function formatDays(days: number): string {
  if (days <= 0) return 'a little';
  if (days < 14) return `${days} ${days === 1 ? 'day' : 'days'}`;
  if (days < 60) return `about ${Math.round(days / 7)} weeks`;
  return `about ${Math.round(days / 30.4)} months`;
}

/** "45 minutes", "1.5 hours", "12 hours" */
export function formatHours(hours: number): string {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} minutes`;
  if (hours < 10) {
    const h = Math.round(hours * 2) / 2;
    return `${h} ${h === 1 ? 'hour' : 'hours'}`;
  }
  return `${Math.round(hours)} hours`;
}

/** Whether a waiting item's 48 hours are up. */
export function readyToDecide(
  decideAfter: string,
  asOf: Date = new Date(),
): boolean {
  return new Date(decideAfter).getTime() <= asOf.getTime();
}

/** "1 day, 4 hours left" style countdown for a waiting item. */
export function timeLeft(decideAfter: string, asOf: Date = new Date()): string {
  const ms = new Date(decideAfter).getTime() - asOf.getTime();
  if (ms <= 0) return 'ready';
  const hours = Math.ceil(ms / 3_600_000);
  if (hours < 24) return `${hours}h left`;
  const d = Math.floor(hours / 24);
  const h = hours % 24;
  return h > 0 ? `${d}d ${h}h left` : `${d}d left`;
}
