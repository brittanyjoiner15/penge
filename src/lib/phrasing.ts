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
  return `that's ${count} ${count === 1 ? 'monthly payment' : 'monthly payments'} already behind you`;
}
