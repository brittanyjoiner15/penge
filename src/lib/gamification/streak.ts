/**
 * Streaks reward effort, not amounts (docs/vision-and-research.md): how many
 * calendar months in a row the user has logged at least one payment.
 *
 * The streak stays alive through the current month: if this month has no
 * payment yet but last month did, the streak counts back from last month.
 * It only breaks once a whole calendar month passes with nothing logged.
 */

interface DatedPayment {
  paid_at: string;
}

function monthIndex(d: Date): number {
  return d.getFullYear() * 12 + d.getMonth();
}

export function monthlyStreak(
  payments: DatedPayment[],
  asOf: Date = new Date(),
): number {
  const months = new Set(payments.map((p) => monthIndex(new Date(p.paid_at))));
  const now = monthIndex(asOf);

  let cursor = months.has(now) ? now : now - 1;
  let streak = 0;
  while (months.has(cursor)) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}
