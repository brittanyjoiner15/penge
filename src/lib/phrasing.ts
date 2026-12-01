/**
 * Human phrasing for the motivational numbers. Days and relatable comparisons
 * are easier to feel than raw dollars (docs/vision-and-research.md).
 */

/**
 * Turn a count of months into a short human phrase. Small spans read as weeks
 * ("about 3 weeks"), larger ones as years and months ("4 years, 6 months").
 */
export function formatMonthsDuration(months: number): string {
  const m = Math.max(0, Math.round(months));
  if (m === 0) return 'no time';
  if (m < 2) return 'about a month';
  if (m < 6) {
    const weeks = Math.round(months * 4.345);
    return `about ${weeks} weeks`;
  }

  const years = Math.floor(m / 12);
  const rem = m % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
  if (rem > 0) parts.push(`${rem} ${rem === 1 ? 'month' : 'months'}`);
  return parts.join(', ');
}

/**
 * A concrete comparison grounded in the user's own numbers: how many monthly
 * payments the amount paid off represents. Avoids guessing external reference
 * costs and personalizes to this debt. Returns null when it wouldn't be
 * meaningful (no minimum, or less than one payment's worth).
 *
 * Fuller user-defined comparisons (the `comparisons` table) layer on later.
 */
export function describePaymentsWiped(
  amountPaid: number,
  minimumPayment: number,
): string | null {
  if (minimumPayment <= 0) return null;
  const count = Math.floor(amountPaid / minimumPayment);
  if (count < 1) return null;
  return `That's ${count} ${count === 1 ? 'monthly payment' : 'monthly payments'} already behind you`;
}

/**
 * Express an amount in terms of one of the user's own comparisons — the
 * things they'd otherwise be tempted to spend on ("a trip to Japan" = $4,000).
 *
 * Picks the biggest comparison the amount fully covers, so the phrase reads
 * "That's a trip to Japan, 2 times over" rather than "312 coffees". Returns
 * null when the amount doesn't cover any of them yet.
 */
export function describeInComparison(
  amount: number,
  comparisons: { label: string; amount: number }[],
): string | null {
  const fits = comparisons
    .filter((c) => c.amount > 0 && amount >= c.amount)
    .sort((a, b) => b.amount - a.amount);
  const best = fits[0];
  if (!best) return null;
  const times = Math.floor(amount / best.amount);
  return times === 1
    ? `That's ${best.label}`
    : `That's ${best.label}, ${times} times over`;
}
